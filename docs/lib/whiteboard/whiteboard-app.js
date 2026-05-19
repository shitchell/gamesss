import { LitElement, html, css } from 'lit';
import '../components/peer-lobby.js';
import '../components/settings-panel.js';
import './drawing-canvas.js';
import './toolbar.js';

class WhiteboardApp extends LitElement {
  static properties = {
    roomCode: { type: String },
    isHost: { type: Boolean },
    copyLabel: { type: String },
  };

  static styles = css`
    :host {
      display: block;
      position: relative;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      background: #111;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }

    drawing-canvas {
      position: absolute;
      inset: 0;
    }

    .room-bar {
      position: fixed;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1000;
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(26, 26, 26, 0.85);
      backdrop-filter: blur(8px);
      border-radius: 10px;
      padding: 8px 16px;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
    }

    .room-code {
      font-size: 0.95rem;
      font-weight: 600;
      color: #fff;
      letter-spacing: 1px;
    }

    .copy-btn {
      padding: 4px 10px;
      border: 1px solid #444;
      border-radius: 6px;
      background: #2a2a2a;
      color: #ccc;
      font-size: 0.8rem;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
      white-space: nowrap;
    }

    .copy-btn:hover {
      background: #3a3a3a;
      color: #fff;
    }

    .settings-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .settings-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #888;
    }

    .settings-value {
      font-size: 1rem;
      color: #fff;
      font-weight: 600;
      letter-spacing: 1px;
    }

    .clear-btn {
      padding: 8px 16px;
      border: 1px solid #c0392b;
      border-radius: 8px;
      background: transparent;
      color: #e74c3c;
      font-size: 0.9rem;
      cursor: pointer;
      transition: background 0.15s ease;
    }

    .clear-btn:hover {
      background: rgba(231, 76, 60, 0.15);
    }
  `;

  constructor() {
    super();
    this.roomCode = '';
    this.isHost = false;
    this.copyLabel = 'Copy Link';

    // Parse the URL hash
    const hash = location.hash.slice(1); // remove '#'
    const createMatch = hash.match(/^create=(.+)$/);
    const joinMatch = hash.match(/^join=(.+)$/);

    if (createMatch) {
      this.roomCode = decodeURIComponent(createMatch[1]);
      this.isHost = true;
    } else if (joinMatch) {
      this.roomCode = decodeURIComponent(joinMatch[1]);
      this.isHost = false;
    } else {
      // No valid hash — redirect to landing page
      location.href = '../';
      return;
    }
  }

  firstUpdated() {
    const canvas = this.shadowRoot.querySelector('drawing-canvas');
    const lobby = this.shadowRoot.querySelector('peer-lobby');

    if (!canvas || !lobby) return;

    // --- Toolbar -> Canvas ---
    this.addEventListener('tool-changed', (e) => {
      canvas.tool = e.detail.tool;
    });
    this.addEventListener('color-changed', (e) => {
      canvas.color = e.detail.color;
    });
    this.addEventListener('size-changed', (e) => {
      canvas.size = e.detail.size;
    });

    // --- Canvas -> Network (local drawing broadcast) ---
    this.addEventListener('stroke-start', (e) => {
      lobby.broadcast('stroke-start', e.detail);
    });
    this.addEventListener('stroke-move', (e) => {
      lobby.broadcast('stroke-move', e.detail);
    });
    this.addEventListener('stroke-end', (e) => {
      lobby.broadcast('stroke-end', e.detail);
    });

    // --- Network -> Canvas (remote drawing) ---
    this.addEventListener('peer-data', (e) => {
      const { type, payload } = e.detail;

      const senderId = e.detail.senderId;
      switch (type) {
        case 'stroke-start':
          canvas.addRemoteStroke({ ...payload, peerId: senderId });
          break;
        case 'stroke-move':
          canvas.updateRemoteStroke(payload.id, payload.points);
          break;
        case 'stroke-end':
          canvas.endRemoteStroke(payload.id);
          break;
        case 'sync-response':
          canvas.loadStrokes(payload.strokes);
          break;
        case 'clear-canvas':
          canvas.strokes = [];
          canvas.activeStrokes.clear();
          break;
      }
    });

    // --- Sync on join (host sends state to new peers) ---
    this.addEventListener('peer-connected', (e) => {
      if (this.isHost) {
        lobby.send(e.detail.peerId, 'sync-response', {
          strokes: canvas.strokes,
        });
      }
    });
  }

  _copyLink() {
    const url = `${location.origin}${location.pathname}#join=${encodeURIComponent(this.roomCode)}`;
    navigator.clipboard.writeText(url).then(() => {
      this.copyLabel = 'Copied!';
      setTimeout(() => {
        this.copyLabel = 'Copy Link';
      }, 2000);
    });
  }

  _clearCanvas() {
    const canvas = this.shadowRoot.querySelector('drawing-canvas');
    const lobby = this.shadowRoot.querySelector('peer-lobby');

    if (canvas) {
      canvas.strokes = [];
      canvas.activeStrokes.clear();
    }
    if (lobby) {
      lobby.broadcast('clear-canvas', {});
    }
  }

  render() {
    return html`
      <drawing-canvas></drawing-canvas>

      <wb-toolbar></wb-toolbar>

      <div class="room-bar">
        <span class="room-code">${this.roomCode}</span>
        <button class="copy-btn" @click=${this._copyLink}>
          ${this.copyLabel}
        </button>
        <peer-lobby
          room-code=${this.roomCode}
          ?is-host=${this.isHost}
        ></peer-lobby>
      </div>

      <settings-panel>
        <div class="settings-section">
          <div>
            <div class="settings-label">Room Code</div>
            <div class="settings-value">${this.roomCode}</div>
          </div>
          <button class="copy-btn" @click=${this._copyLink}>
            ${this.copyLabel}
          </button>
          <button class="clear-btn" @click=${this._clearCanvas}>
            Clear Canvas
          </button>
        </div>
      </settings-panel>
    `;
  }
}

customElements.define('whiteboard-app', WhiteboardApp);

export { WhiteboardApp };
