export class InputManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.touchStart = null;
    this.touchMoved = false;
    this.lastTapTime = 0;
    this.lastSpaceTime = 0;
    this.lastTapPos = null;
    this.pointerStart = null;
    this.gamepadRaf = null;
    this.prevPadButtons = [];
    this.prevStickDir = { x: 0, y: 0 };
    this.bound = false;
  }

  attach(surfaceEl) {
    if (this.bound) return;
    this.bound = true;
    this.surface = surfaceEl;

    this.onKeyDown = (e) => {
      const code = e.keyCode || e.which;
      const key = e.key || '';

      // Smart TV back keys: LG webOS (461), Samsung Tizen (10009), Browser Back (166), Escape (27), Backspace (8)
      if (key === 'Escape' || code === 27 || code === 461 || code === 10009 || code === 166) {
        e.preventDefault();
        this.cb.onBack?.();
        return;
      }

      if (key === 'p' || key === 'P') {
        e.preventDefault();
        this.cb.onPauseToggle?.();
        return;
      }

      if (key === 'm' || key === 'M') {
        e.preventDefault();
        this.cb.onMuteToggle?.();
        return;
      }

      if (this.cb.isPlaying?.()) {
        if (key === 'ArrowLeft' || key === 'a' || key === 'A' || code === 37) {
          e.preventDefault();
          this.cb.onMoveLeft?.();
        } else if (key === 'ArrowRight' || key === 'd' || key === 'D' || code === 39) {
          e.preventDefault();
          this.cb.onMoveRight?.();
        } else if (key === 'ArrowUp' || key === 'w' || key === 'W' || key === ' ' || code === 38) {
          e.preventDefault();
          if (key === ' ') {
            const now = performance.now();
            if (now - this.lastSpaceTime < 280) {
              this.cb.onHoverboard?.();
              this.lastSpaceTime = 0;
              return;
            }
            this.lastSpaceTime = now;
          }
          this.cb.onJump?.();
        } else if (key === 'ArrowDown' || key === 's' || key === 'S' || code === 40) {
          e.preventDefault();
          this.cb.onRoll?.();
        } else if (key === 'h' || key === 'H' || key === 'e' || key === 'E' || key === 'Shift' || key === 'Enter' || code === 13) {
          e.preventDefault();
          this.cb.onHoverboard?.();
        }
      } else {
        // Menu / TV D-pad spatial navigation
        if (key === 'ArrowLeft' || code === 37) {
          e.preventDefault();
          this.cb.onMenuNav?.('left');
        } else if (key === 'ArrowRight' || code === 39) {
          e.preventDefault();
          this.cb.onMenuNav?.('right');
        } else if (key === 'ArrowUp' || code === 38) {
          e.preventDefault();
          this.cb.onMenuNav?.('up');
        } else if (key === 'ArrowDown' || code === 40) {
          e.preventDefault();
          this.cb.onMenuNav?.('down');
        } else if (key === 'Enter' || code === 13) {
          const active = document.activeElement;
          if (!active || active === document.body) {
            e.preventDefault();
            this.cb.onMenuConfirm?.();
          }
        }
      }
    };

    const SWIPE_THRESHOLD = 24;

    this.onTouchStart = (e) => {
      if (!this.cb.isPlaying?.()) return;
      if (e.target.closest('button')) return;
      const t = e.changedTouches[0];
      this.touchStart = { x: t.clientX, y: t.clientY, time: performance.now() };
      this.touchMoved = false;
      this.cb.onUserGesture?.();
    };

    this.onTouchMove = (e) => {
      if (!this.cb.isPlaying?.() || !this.touchStart || this.touchMoved) return;
      if (e.target.closest('button')) return;
      e.preventDefault();
      const t = e.changedTouches[0];
      const dx = t.clientX - this.touchStart.x;
      const dy = t.clientY - this.touchStart.y;
      if (Math.hypot(dx, dy) >= SWIPE_THRESHOLD) {
        this.touchMoved = true;
        this.dispatchSwipe(dx, dy);
      }
    };

    this.onTouchEnd = (e) => {
      if (!this.cb.isPlaying?.()) {
        this.touchStart = null;
        return;
      }
      if (e.target.closest('button')) {
        this.touchStart = null;
        return;
      }
      const t = e.changedTouches[0];
      if (this.touchStart && !this.touchMoved) {
        const dx = t.clientX - this.touchStart.x;
        const dy = t.clientY - this.touchStart.y;
        if (Math.hypot(dx, dy) >= 18) {
          this.dispatchSwipe(dx, dy);
        } else {
          // Double-tap activates hoverboard
          const now = performance.now();
          if (
            this.lastTapPos &&
            now - this.lastTapTime < 310 &&
            Math.hypot(t.clientX - this.lastTapPos.x, t.clientY - this.lastTapPos.y) < 70
          ) {
            this.cb.onHoverboard?.();
            this.lastTapTime = 0;
            this.lastTapPos = null;
          } else {
            this.lastTapTime = now;
            this.lastTapPos = { x: t.clientX, y: t.clientY };
          }
        }
      }
      this.touchStart = null;
      this.touchMoved = false;
    };

    this.onPointerDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (!this.cb.isPlaying?.()) return;
      if (e.target.closest('button')) return;
      this.pointerStart = { x: e.clientX, y: e.clientY };
      this.cb.onUserGesture?.();
    };

    this.onPointerUp = (e) => {
      if (e.pointerType !== 'mouse' || !this.pointerStart) return;
      const dx = e.clientX - this.pointerStart.x;
      const dy = e.clientY - this.pointerStart.y;
      if (Math.hypot(dx, dy) >= 28) {
        this.dispatchSwipe(dx, dy);
      }
      this.pointerStart = null;
    };

    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    surfaceEl.addEventListener('touchstart', this.onTouchStart, { passive: true });
    surfaceEl.addEventListener('touchmove', this.onTouchMove, { passive: false });
    surfaceEl.addEventListener('touchend', this.onTouchEnd, { passive: true });
    surfaceEl.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);

    this.startGamepadLoop();
  }

  dispatchSwipe(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) this.cb.onMoveLeft?.();
      else this.cb.onMoveRight?.();
    } else {
      if (dy < 0) this.cb.onJump?.();
      else this.cb.onRoll?.();
    }
  }

  startGamepadLoop() {
    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const pressed = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
        const justPressed = (i) => pressed(i) && !this.prevPadButtons[i];

        const playing = this.cb.isPlaying?.();
        const stickX = pad.axes[0] || 0;
        const stickY = pad.axes[1] || 0;
        const dirX = stickX < -0.55 ? -1 : stickX > 0.55 ? 1 : 0;
        const dirY = stickY < -0.55 ? -1 : stickY > 0.55 ? 1 : 0;

        if (playing) {
          if (justPressed(14) || (dirX === -1 && this.prevStickDir.x !== -1)) this.cb.onMoveLeft?.();
          if (justPressed(15) || (dirX === 1 && this.prevStickDir.x !== 1)) this.cb.onMoveRight?.();
          if (justPressed(12) || justPressed(0) || (dirY === -1 && this.prevStickDir.y !== -1)) this.cb.onJump?.();
          if (justPressed(13) || (dirY === 1 && this.prevStickDir.y !== 1)) this.cb.onRoll?.();
          if (justPressed(1) || justPressed(2) || justPressed(3)) this.cb.onHoverboard?.();
          if (justPressed(9)) this.cb.onPauseToggle?.();
        } else {
          if (justPressed(14) || (dirX === -1 && this.prevStickDir.x !== -1)) this.cb.onMenuNav?.('left');
          if (justPressed(15) || (dirX === 1 && this.prevStickDir.x !== 1)) this.cb.onMenuNav?.('right');
          if (justPressed(12) || (dirY === -1 && this.prevStickDir.y !== -1)) this.cb.onMenuNav?.('up');
          if (justPressed(13) || (dirY === 1 && this.prevStickDir.y !== 1)) this.cb.onMenuNav?.('down');
          if (justPressed(0) || justPressed(9)) this.cb.onMenuConfirm?.();
          if (justPressed(1)) this.cb.onBack?.();
        }

        this.prevPadButtons = pad.buttons.map((b) => !!b.pressed);
        this.prevStickDir = { x: dirX, y: dirY };
      }
      this.gamepadRaf = requestAnimationFrame(poll);
    };
    this.gamepadRaf = requestAnimationFrame(poll);
  }

  detach() {
    if (!this.bound) return;
    this.bound = false;
    window.removeEventListener('keydown', this.onKeyDown);
    if (this.surface) {
      this.surface.removeEventListener('touchstart', this.onTouchStart);
      this.surface.removeEventListener('touchmove', this.onTouchMove);
      this.surface.removeEventListener('touchend', this.onTouchEnd);
      this.surface.removeEventListener('pointerdown', this.onPointerDown);
    }
    window.removeEventListener('pointerup', this.onPointerUp);
    if (this.gamepadRaf) cancelAnimationFrame(this.gamepadRaf);
  }
}
