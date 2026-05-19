import { LitElement, html, css } from 'lit';

class DrawingCanvas extends LitElement {
  static properties = {
    tool: { type: String },
    color: { type: String },
    size: { type: Number },
  };

  static styles = css`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    canvas {
      display: block;
      width: 100%;
      height: 100%;
      cursor: none;
      touch-action: none;
    }
  `;

  constructor() {
    super();

    // Reactive properties (set by parent)
    this.tool = 'pen';
    this.color = '#ffffff';
    this.size = 3;

    // Camera state (not reactive — we render imperatively)
    this.camera = { x: 0, y: 0, zoom: 1 };

    // Stroke storage
    this.strokes = [];
    this.activeStrokes = new Map();

    // Drawing state
    this._isDrawing = false;
    this._isPanning = false;
    this._spaceHeld = false;
    this._currentStrokeId = null;
    this._lastPanPos = null;
    this._cursorScreen = null; // { x, y } in screen coords for cursor overlay

    // Render loop
    this._rafId = null;

    // Batching stroke-move events
    this._pendingPoints = [];
    this._moveTimer = null;
    this._MOVE_BATCH_INTERVAL = 50; // ms
    this._MOVE_BATCH_SIZE = 5; // points

    // Bound handlers (for cleanup)
    this._onWheel = this._onWheel.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onContextMenu = this._onContextMenu.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._renderLoop = this._renderLoop.bind(this);
  }

  connectedCallback() {
    super.connectedCallback();
    // Start listening for keyboard events on the window
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    // Start render loop
    this._rafId = requestAnimationFrame(this._renderLoop);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    if (this._rafId != null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._moveTimer != null) {
      clearTimeout(this._moveTimer);
      this._moveTimer = null;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
  }

  firstUpdated() {
    this._canvas = this.shadowRoot.querySelector('canvas');
    this._ctx = this._canvas.getContext('2d');

    // Attach mouse/wheel listeners to the canvas
    this._canvas.addEventListener('wheel', this._onWheel, { passive: false });
    this._canvas.addEventListener('pointerdown', this._onPointerDown);
    this._canvas.addEventListener('pointermove', this._onPointerMove);
    this._canvas.addEventListener('pointerup', this._onPointerUp);
    this._canvas.addEventListener('pointerleave', this._onPointerUp);
    this._canvas.addEventListener('contextmenu', this._onContextMenu);

    // Resize observer for proper canvas sizing
    this._resizeObserver = new ResizeObserver(() => this._updateCanvasSize());
    this._resizeObserver.observe(this._canvas);
    this._updateCanvasSize();
  }

  render() {
    return html`<canvas></canvas>`;
  }

  // ---------------------------------------------------------------------------
  // Canvas sizing
  // ---------------------------------------------------------------------------

  _updateCanvasSize() {
    if (!this._canvas) return;
    const rect = this._canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this._canvas.width = rect.width * dpr;
    this._canvas.height = rect.height * dpr;
    this._dpr = dpr;
  }

  // ---------------------------------------------------------------------------
  // Coordinate transforms
  // ---------------------------------------------------------------------------

  _screenToWorld(screenX, screenY) {
    return {
      x: screenX / this.camera.zoom + this.camera.x,
      y: screenY / this.camera.zoom + this.camera.y,
    };
  }

  // ---------------------------------------------------------------------------
  // Input handlers
  // ---------------------------------------------------------------------------

  _onWheel(e) {
    e.preventDefault();

    const zoomFactor = 1.1;
    const direction = e.deltaY < 0 ? 1 : -1;
    const newZoom = this.camera.zoom * Math.pow(zoomFactor, direction);

    // Clamp zoom
    const clampedZoom = Math.max(0.1, Math.min(10, newZoom));
    if (clampedZoom === this.camera.zoom) return;

    // Get cursor position relative to the canvas
    const rect = this._canvas.getBoundingClientRect();
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;

    // World position under cursor before zoom
    const worldBefore = this._screenToWorld(cursorX, cursorY);

    // Apply new zoom
    this.camera.zoom = clampedZoom;

    // World position under cursor after zoom (with new zoom)
    const worldAfter = this._screenToWorld(cursorX, cursorY);

    // Adjust camera so the world point under the cursor stays the same
    this.camera.x += worldBefore.x - worldAfter.x;
    this.camera.y += worldBefore.y - worldAfter.y;
  }

  _onPointerDown(e) {
    // Middle mouse button = pan
    if (e.button === 1) {
      e.preventDefault();
      this._isPanning = true;
      this._lastPanPos = { x: e.clientX, y: e.clientY };
      this._canvas.style.cursor = 'grabbing';
      return;
    }

    // Left mouse button
    if (e.button === 0) {
      // Space held = pan
      if (this._spaceHeld) {
        this._isPanning = true;
        this._lastPanPos = { x: e.clientX, y: e.clientY };
        this._canvas.style.cursor = 'grabbing';
        return;
      }

      // Otherwise, start drawing
      this._isDrawing = true;
      const rect = this._canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const world = this._screenToWorld(screenX, screenY);

      const id = crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      this._currentStrokeId = id;

      const stroke = {
        id,
        peerId: 'local',
        tool: this.tool,
        color: this.color,
        size: this.size,
        points: [{ x: world.x, y: world.y }],
      };

      this.activeStrokes.set('local', stroke);
      this._pendingPoints = [];

      this.dispatchEvent(
        new CustomEvent('stroke-start', {
          bubbles: true,
          composed: true,
          detail: {
            id,
            tool: this.tool,
            color: this.color,
            size: this.size,
            points: [{ x: world.x, y: world.y }],
          },
        })
      );
    }
  }

  _onPointerMove(e) {
    // Track cursor for overlay circle
    const rect = this._canvas.getBoundingClientRect();
    this._cursorScreen = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (this._isPanning) {
      const dx = e.clientX - this._lastPanPos.x;
      const dy = e.clientY - this._lastPanPos.y;
      this.camera.x -= dx / this.camera.zoom;
      this.camera.y -= dy / this.camera.zoom;
      this._lastPanPos = { x: e.clientX, y: e.clientY };
      return;
    }

    if (this._isDrawing) {
      const stroke = this.activeStrokes.get('local');
      if (!stroke) return;

      const rect = this._canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const world = this._screenToWorld(screenX, screenY);

      stroke.points.push({ x: world.x, y: world.y });
      this._pendingPoints.push({ x: world.x, y: world.y });

      // Batch stroke-move events
      if (this._pendingPoints.length >= this._MOVE_BATCH_SIZE) {
        this._flushMoveEvent();
      } else if (this._moveTimer == null) {
        this._moveTimer = setTimeout(() => {
          this._flushMoveEvent();
        }, this._MOVE_BATCH_INTERVAL);
      }
    }
  }

  _onPointerUp(e) {
    if (this._isPanning) {
      this._isPanning = false;
      this._lastPanPos = null;
      this._canvas.style.cursor = this._spaceHeld ? 'grab' : 'none';
      return;
    }

    if (this._isDrawing) {
      this._isDrawing = false;

      // Flush any remaining pending points
      this._flushMoveEvent();

      const stroke = this.activeStrokes.get('local');
      if (stroke) {
        this.activeStrokes.delete('local');
        this.strokes.push(stroke);

        this.dispatchEvent(
          new CustomEvent('stroke-end', {
            bubbles: true,
            composed: true,
            detail: { id: stroke.id },
          })
        );
      }

      this._currentStrokeId = null;
    }
  }

  _onContextMenu(e) {
    e.preventDefault();
  }

  _onKeyDown(e) {
    if (e.code === 'Space' && !this._spaceHeld) {
      this._spaceHeld = true;
      if (this._canvas && !this._isDrawing) {
        this._canvas.style.cursor = 'grab';
      }
      // Prevent page scroll when space is pressed
      if (e.target === document.body) {
        e.preventDefault();
      }
    }
  }

  _onKeyUp(e) {
    if (e.code === 'Space') {
      this._spaceHeld = false;
      if (this._canvas && !this._isPanning) {
        this._canvas.style.cursor = 'none';
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Stroke-move batching
  // ---------------------------------------------------------------------------

  _flushMoveEvent() {
    if (this._moveTimer != null) {
      clearTimeout(this._moveTimer);
      this._moveTimer = null;
    }

    if (this._pendingPoints.length === 0) return;
    if (!this._currentStrokeId) return;

    const points = this._pendingPoints.slice();
    this._pendingPoints = [];

    this.dispatchEvent(
      new CustomEvent('stroke-move', {
        bubbles: true,
        composed: true,
        detail: {
          id: this._currentStrokeId,
          points,
        },
      })
    );
  }

  // ---------------------------------------------------------------------------
  // Render loop
  // ---------------------------------------------------------------------------

  _renderLoop() {
    this._drawFrame();
    this._rafId = requestAnimationFrame(this._renderLoop);
  }

  _drawFrame() {
    const ctx = this._ctx;
    const canvas = this._canvas;
    if (!ctx || !canvas) return;

    const dpr = this._dpr || 1;

    // Clear entire canvas
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply camera transform (with devicePixelRatio scaling)
    ctx.setTransform(
      this.camera.zoom * dpr,
      0,
      0,
      this.camera.zoom * dpr,
      -this.camera.x * this.camera.zoom * dpr,
      -this.camera.y * this.camera.zoom * dpr
    );

    // Draw all completed strokes
    for (const stroke of this.strokes) {
      this._drawStroke(ctx, stroke);
    }

    // Draw all active strokes
    for (const stroke of this.activeStrokes.values()) {
      this._drawStroke(ctx, stroke);
    }

    // Reset composite operation and draw cursor overlay
    ctx.globalCompositeOperation = 'source-over';

    // Draw cursor circle (in screen space)
    if (this._cursorScreen && !this._isPanning) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const radius = (this.size * this.camera.zoom) / 2;
      ctx.beginPath();
      ctx.arc(this._cursorScreen.x, this._cursorScreen.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = this.tool === 'eraser' ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  _drawStroke(ctx, stroke) {
    if (!stroke.points || stroke.points.length === 0) return;

    ctx.save();

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = stroke.size;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }

    // For single-point strokes, draw a dot
    if (stroke.points.length === 1) {
      const p = stroke.points[0];
      ctx.lineTo(p.x + 0.1, p.y + 0.1);
    }

    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Public methods (for receiving remote strokes)
  // ---------------------------------------------------------------------------

  addRemoteStroke(stroke) {
    const key = stroke.peerId || stroke.id;
    this.activeStrokes.set(key, { ...stroke, points: [...stroke.points] });
  }

  updateRemoteStroke(id, points) {
    // Find by id in activeStrokes
    for (const [key, stroke] of this.activeStrokes) {
      if (stroke.id === id) {
        stroke.points.push(...points);
        return;
      }
    }
  }

  endRemoteStroke(id) {
    for (const [key, stroke] of this.activeStrokes) {
      if (stroke.id === id) {
        this.activeStrokes.delete(key);
        this.strokes.push(stroke);
        return;
      }
    }
  }

  loadStrokes(strokes) {
    this.strokes = strokes.map((s) => ({ ...s, points: [...s.points] }));
    this.activeStrokes.clear();
  }
}

customElements.define('drawing-canvas', DrawingCanvas);

export { DrawingCanvas };
