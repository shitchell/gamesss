import { LitElement, html, css } from 'lit';
import './color-picker.js';
import './size-slider.js';

class Toolbar extends LitElement {
  static properties = {
    tool: { type: String },
  };

  static styles = css`
    :host {
      display: block;
      position: fixed;
      top: 16px;
      left: 16px;
      z-index: 1000;
    }

    .toolbar {
      background: rgba(26, 26, 26, 0.92);
      border-radius: 12px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(8px);
      min-width: 180px;
    }

    .tool-buttons {
      display: flex;
      gap: 6px;
    }

    .tool-btn {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 8px 12px;
      border: 1px solid #333;
      border-radius: 8px;
      background: #2a2a2a;
      color: #aaa;
      font-size: 14px;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease,
        border-color 0.15s ease;
      user-select: none;
    }

    .tool-btn:hover {
      background: #3a3a3a;
      color: #ccc;
    }

    .tool-btn.active {
      background: #4a4a4a;
      color: #fff;
      border-color: #666;
    }

    .tool-btn .icon {
      font-size: 16px;
      line-height: 1;
    }

    .tool-btn .label {
      font-size: 12px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }

    .section-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #666;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      margin-bottom: -4px;
    }
  `;

  constructor() {
    super();
    this.tool = 'pen';
  }

  render() {
    return html`
      <div class="toolbar">
        <div class="tool-buttons">
          <button
            class="tool-btn ${this.tool === 'pen' ? 'active' : ''}"
            @click=${() => this._selectTool('pen')}
          >
            <span class="icon">\u270F\uFE0F</span>
            <span class="label">Pen</span>
          </button>
          <button
            class="tool-btn ${this.tool === 'eraser' ? 'active' : ''}"
            @click=${() => this._selectTool('eraser')}
          >
            <span class="icon">\uD83E\uDDF9</span>
            <span class="label">Eraser</span>
          </button>
        </div>

        <div class="section-label">Color</div>
        <color-picker @color-changed=${this._onColorChanged}></color-picker>

        <div class="section-label">Size</div>
        <size-slider @size-changed=${this._onSizeChanged}></size-slider>
      </div>
    `;
  }

  _selectTool(tool) {
    this.tool = tool;
    this.dispatchEvent(
      new CustomEvent('tool-changed', {
        bubbles: true,
        composed: true,
        detail: { tool },
      })
    );
  }

  _onColorChanged(e) {
    // Re-dispatch so parent can listen on the toolbar element
    this.dispatchEvent(
      new CustomEvent('color-changed', {
        bubbles: true,
        composed: true,
        detail: e.detail,
      })
    );
  }

  _onSizeChanged(e) {
    // Re-dispatch so parent can listen on the toolbar element
    this.dispatchEvent(
      new CustomEvent('size-changed', {
        bubbles: true,
        composed: true,
        detail: e.detail,
      })
    );
  }
}

customElements.define('wb-toolbar', Toolbar);

export { Toolbar };
