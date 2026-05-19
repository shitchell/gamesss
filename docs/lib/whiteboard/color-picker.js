import { LitElement, html, css } from 'lit';

const PRESET_COLORS = [
  { name: 'white', hex: '#ffffff' },
  { name: 'red', hex: '#ff4444' },
  { name: 'orange', hex: '#ff8c00' },
  { name: 'yellow', hex: '#ffdd00' },
  { name: 'green', hex: '#44cc44' },
  { name: 'cyan', hex: '#00cccc' },
  { name: 'blue', hex: '#4488ff' },
  { name: 'purple', hex: '#aa44ff' },
  { name: 'pink', hex: '#ff66aa' },
  { name: 'black', hex: '#000000' },
];

class ColorPicker extends LitElement {
  static properties = {
    value: { type: String },
  };

  static styles = css`
    :host {
      display: block;
    }

    .swatches {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      padding: 2px 0;
    }

    .swatch {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
      box-sizing: border-box;
      transition: border-color 0.15s ease, transform 0.1s ease;
    }

    .swatch:hover {
      transform: scale(1.15);
    }

    .swatch.selected {
      border-color: #ffffff;
      box-shadow: 0 0 4px rgba(255, 255, 255, 0.5);
    }

    /* Give the black swatch a subtle outline so it's visible on dark bg */
    .swatch[data-color='#000000'] {
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
    }

    .swatch[data-color='#000000'].selected {
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25),
        0 0 4px rgba(255, 255, 255, 0.5);
    }
  `;

  constructor() {
    super();
    this.value = '#ffffff';
  }

  render() {
    return html`
      <div class="swatches">
        ${PRESET_COLORS.map(
          (c) => html`
            <div
              class="swatch ${this.value === c.hex ? 'selected' : ''}"
              data-color="${c.hex}"
              style="background-color: ${c.hex}"
              title="${c.name}"
              @click=${() => this._selectColor(c.hex)}
            ></div>
          `
        )}
      </div>
    `;
  }

  _selectColor(hex) {
    this.value = hex;
    this.dispatchEvent(
      new CustomEvent('color-changed', {
        bubbles: true,
        composed: true,
        detail: { color: hex },
      })
    );
  }
}

customElements.define('color-picker', ColorPicker);

export { ColorPicker };
