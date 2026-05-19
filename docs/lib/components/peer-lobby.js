import { LitElement, html, css } from 'lit';
import Peer from 'peerjs';

class PeerLobby extends LitElement {
  static properties = {
    roomCode: { type: String, attribute: 'room-code' },
    isHost: { type: Boolean, attribute: 'is-host' },
    status: { type: String },
    peerCount: { type: Number },
  };

  static styles = css`
    :host {
      display: inline-block;
    }

    .status {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.85rem;
      color: #ccc;
      font-family: inherit;
    }

    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }

    .dot.connecting {
      background: #888;
    }

    .dot.connected {
      background: #4caf50;
    }

    .dot.error {
      background: #f44336;
    }
  `;

  constructor() {
    super();
    this.roomCode = '';
    this.isHost = false;
    this.status = 'connecting';
    this.peerCount = 0;
    /** @type {Peer|null} */
    this._peer = null;
    /** @type {Map<string, import('peerjs').DataConnection>} */
    this._connections = new Map();
  }

  connectedCallback() {
    super.connectedCallback();
    this._initPeer();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._destroy();
  }

  _emit(name, detail) {
    this.dispatchEvent(
      new CustomEvent(name, { detail, bubbles: true, composed: true })
    );
  }

  _initPeer() {
    const peerId = this.isHost ? `gamesss-${this.roomCode}` : undefined;
    this._peer = new Peer(peerId);

    this._peer.on('open', (id) => {
      this.status = 'connected';
      this._emit('peer-open', { peerId: id });

      if (!this.isHost) {
        // Joiner: connect to the host
        const hostId = `gamesss-${this.roomCode}`;
        const conn = this._peer.connect(hostId);
        this._setupConnection(conn);
      }
    });

    if (this.isHost) {
      this._peer.on('connection', (conn) => {
        this._setupConnection(conn);
      });
    }

    this._peer.on('error', (err) => {
      this.status = 'error';
      this._emit('peer-error', { error: err });
    });
  }

  _setupConnection(conn) {
    conn.on('open', () => {
      this._connections.set(conn.peer, conn);
      this.peerCount = this._connections.size;
      this._emit('peer-connected', { peerId: conn.peer });
    });

    conn.on('data', (data) => {
      this._emit('peer-data', {
        senderId: data.senderId,
        type: data.type,
        payload: data.payload,
      });

      // Host relay: forward to all other connected peers
      if (this.isHost) {
        for (const [peerId, other] of this._connections) {
          if (peerId !== conn.peer) {
            other.send(data);
          }
        }
      }
    });

    conn.on('close', () => {
      this._connections.delete(conn.peer);
      this.peerCount = this._connections.size;
      this._emit('peer-disconnected', { peerId: conn.peer });
    });

    conn.on('error', (err) => {
      this._emit('peer-error', { error: err });
    });
  }

  /**
   * Send a message to all connected peers.
   * Host sends directly to all; joiner sends to host (who relays).
   */
  broadcast(type, payload) {
    const message = {
      type,
      senderId: this._peer?.id,
      payload,
    };
    for (const conn of this._connections.values()) {
      conn.send(message);
    }
  }

  /**
   * Send a message to a specific peer (host only).
   */
  send(peerId, type, payload) {
    const conn = this._connections.get(peerId);
    if (conn) {
      conn.send({
        type,
        senderId: this._peer?.id,
        payload,
      });
    }
  }

  _destroy() {
    for (const conn of this._connections.values()) {
      conn.close();
    }
    this._connections.clear();
    this.peerCount = 0;
    if (this._peer) {
      this._peer.destroy();
      this._peer = null;
    }
  }

  render() {
    const label =
      this.status === 'connecting'
        ? 'Connecting...'
        : this.status === 'error'
          ? 'Connection error'
          : `${this.peerCount} peer${this.peerCount !== 1 ? 's' : ''}`;

    return html`
      <div class="status">
        <span class="dot ${this.status}"></span>
        <span>${label}</span>
      </div>
    `;
  }
}

customElements.define('peer-lobby', PeerLobby);
