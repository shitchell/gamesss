import { LitElement, html, css } from 'lit';

class SettingsPanel extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
  };

  static styles = css`
    :host {
      position: fixed;
      bottom: 16px;
      right: 16px;
      z-index: 9999;
    }

    .gear-button {
      background: none;
      border: none;
      cursor: pointer;
      padding: 8px;
      opacity: 0.3;
      transition: opacity 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .gear-button:hover {
      opacity: 1;
    }

    .gear-button svg {
      width: 24px;
      height: 24px;
      fill: #ccc;
    }

    .backdrop {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.5);
      z-index: 10000;
    }

    :host([open]) .backdrop {
      display: block;
    }

    .drawer {
      position: fixed;
      top: 0;
      right: 0;
      width: 300px;
      height: 100vh;
      background: #1a1a1a;
      color: #fff;
      z-index: 10001;
      transform: translateX(100%);
      transition: transform 0.3s ease;
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
    }

    :host([open]) .drawer {
      transform: translateX(0);
    }

    .drawer-title {
      font-size: 1.25rem;
      font-weight: bold;
      padding: 16px;
      margin: 0;
      border-bottom: 1px solid #333;
    }

    .drawer-content {
      padding: 16px;
      overflow-y: auto;
      flex: 1;
    }
  `;

  constructor() {
    super();
    this.open = false;
  }

  _toggle() {
    this.open = !this.open;
  }

  _closeOnBackdrop() {
    this.open = false;
  }

  render() {
    return html`
      <button class="gear-button" @click=${this._toggle} aria-label="Settings">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 00-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1112 8.4a3.6 3.6 0 010 7.2z"/>
        </svg>
      </button>
      <div class="backdrop" @click=${this._closeOnBackdrop}></div>
      <div class="drawer">
        <div class="drawer-title">Settings</div>
        <div class="drawer-content">
          <slot></slot>
        </div>
      </div>
    `;
  }
}

customElements.define('settings-panel', SettingsPanel);
