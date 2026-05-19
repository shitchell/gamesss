import { LitElement, html, css } from 'lit';

class SizeSlider extends LitElement {
  static properties = {
    value: { type: Number },
  };

  static styles = css`
    :host {
      display: block;
    }

    .container {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 0;
    }

    input[type='range'] {
      -webkit-appearance: none;
      appearance: none;
      flex: 1;
      height: 4px;
      background: #444;
      border-radius: 2px;
      outline: none;
      cursor: pointer;
      min-width: 80px;
    }

    input[type='range']::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ccc;
      cursor: pointer;
      border: none;
      transition: background 0.15s ease;
    }

    input[type='range']::-webkit-slider-thumb:hover {
      background: #fff;
    }

    input[type='range']::-moz-range-thumb {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ccc;
      cursor: pointer;
      border: none;
    }

    input[type='range']::-moz-range-thumb:hover {
      background: #fff;
    }

    input[type='range']::-moz-range-track {
      height: 4px;
      background: #444;
      border-radius: 2px;
      border: none;
    }

    .preview {
      display: flex;
      align-items: center;
      gap: 4px;
      min-width: 48px;
    }

    .preview-dot {
      border-radius: 50%;
      background: #ffffff;
      flex-shrink: 0;
    }

    .preview-label {
      font-size: 11px;
      color: #aaa;
      font-family: monospace;
      min-width: 20px;
      text-align: right;
    }
  `;

  constructor() {
    super();
    this.value = 3;
  }

  render() {
    // Cap the preview circle display at 30px
    const displaySize = Math.min(this.value, 30);

    return html`
      <div class="container">
        <input
          type="range"
          min="1"
          max="50"
          .value=${String(this.value)}
          @input=${this._onInput}
        />
        <div class="preview">
          <div
            class="preview-dot"
            style="width: ${displaySize}px; height: ${displaySize}px;"
          ></div>
          <span class="preview-label">${this.value}</span>
        </div>
      </div>
    `;
  }

  _onInput(e) {
    const size = Number(e.target.value);
    this.value = size;
    this.dispatchEvent(
      new CustomEvent('size-changed', {
        bubbles: true,
        composed: true,
        detail: { size },
      })
    );
  }
}

customElements.define('size-slider', SizeSlider);

export { SizeSlider };
