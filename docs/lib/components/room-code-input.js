import { LitElement, html, css } from 'lit';
import { generateRoomName } from './room-names.js';

class RoomCodeInput extends LitElement {
  static properties = {
    value: { type: String },
  };

  static styles = css`
    :host {
      display: inline-block;
    }

    .container {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;
    }

    input {
      background: #1a1a1a;
      color: #e0e0e0;
      border: 1px solid #444;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 1rem;
      font-family: inherit;
      outline: none;
      transition: border-color 0.2s;
    }

    input:focus {
      border-color: #888;
    }

    button {
      background: #1a1a1a;
      color: #e0e0e0;
      border: 1px solid #444;
      border-radius: 6px;
      padding: 6px 10px;
      font-size: 1.1rem;
      cursor: pointer;
      line-height: 1;
      transition: border-color 0.2s, background-color 0.2s;
    }

    button:hover {
      background: #2a2a2a;
      border-color: #888;
    }

    button:active {
      background: #333;
    }
  `;

  constructor() {
    super();
    this.value = generateRoomName();
  }

  _onInput(e) {
    this.value = e.target.value;
    this.dispatchEvent(
      new CustomEvent('room-selected', {
        detail: { code: this.value },
        bubbles: true,
        composed: true,
      })
    );
  }

  _onKeydown(e) {
    if (e.key === 'Enter') {
      this.dispatchEvent(
        new CustomEvent('room-selected', {
          detail: { code: this.value },
          bubbles: true,
          composed: true,
        })
      );
    }
  }

  _regenerate() {
    this.value = generateRoomName();
    this.dispatchEvent(
      new CustomEvent('room-selected', {
        detail: { code: this.value },
        bubbles: true,
        composed: true,
      })
    );
  }

  render() {
    return html`
      <div class="container">
        <input
          type="text"
          .value=${this.value}
          @input=${this._onInput}
          @keydown=${this._onKeydown}
          placeholder="room-code"
        />
        <button @click=${this._regenerate} title="Generate new room name">
          🎲
        </button>
      </div>
    `;
  }
}

customElements.define('room-code-input', RoomCodeInput);
