(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.querySelector('.id-stage');
  const badge = document.querySelector('.id-badge');
  const cord = stage?.querySelector('.id-cord');
  if (stage && badge && cord) {
    const paths = [...cord.querySelectorAll('.strap-shape')];
    let x = 0, y = 0, vx = 0, vy = 0, rotation = 0, frame = 0, last = 0;
    let hoverX = 0, hoverY = 0;
    let dragging = false, pointer = null, grabX = 0, grabY = 0, prevX = 0, prevY = 0, prevTime = 0;
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    function draw() {
      const w = stage.clientWidth, h = stage.clientHeight;
      const length = badge.offsetTop, cx = w / 2;
      rotation += (clamp(-x * .10 - vx * .012, -18, 18) - rotation) * .22;
      badge.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg)`;
      cord.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const endX = cx + x, endY = length + y - 14;
      paths.forEach(p => {
        const side = p.dataset.side === 'left' ? -1 : 1;
        const top = cx + side * 14, bottom = endX + side * 4;
        const mid = (top + bottom) / 2 + x * .12;
        p.setAttribute('d', `M ${top - 7} -8 Q ${mid - 7} ${endY * .5} ${bottom - 5} ${endY} L ${bottom + 5} ${endY} Q ${mid + 7} ${endY * .5} ${top + 7} -8 Z`);
      });
    }
    function tick(t) {
      frame = 0;
      const dt = last ? Math.min((t - last) / 1000, .032) : 1 / 60;
      last = t;
      if (dragging) { draw(); return; }
      if (!dragging) {
        vx += (-190 * (x - hoverX) - 13 * vx) * dt;
        vy += (-190 * (y - hoverY) - 13 * vy) * dt;
        x += vx * dt; y += vy * dt;
        if (Math.abs(x - hoverX) + Math.abs(y - hoverY) + Math.abs(vx) + Math.abs(vy) < .25) {
          x = hoverX; y = hoverY; vx = vy = last = 0;
          draw(); return;
        }
      }
      draw(); frame = requestAnimationFrame(tick);
    }
    function run() { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } }
    function resetHover() {
      if (hoverX || hoverY) { hoverX = hoverY = 0; if (!reduced) run(); }
    }
    window.addEventListener('pointermove', e => {
      if (reduced || dragging || e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + badge.offsetTop + badge.offsetHeight / 2;
      const dx = cx - e.clientX, dy = cy - e.clientY;
      const distance = Math.hypot(dx, dy);
      const strength = Math.max(0, 1 - distance / (badge.offsetWidth * .85));
      const scale = strength * strength;
      const nx = distance ? dx / distance * 24 * scale : 0;
      const ny = distance ? dy / distance * 12 * scale : 0;
      if (Math.abs(nx - hoverX) + Math.abs(ny - hoverY) > .1) {
        hoverX = nx; hoverY = ny; run();
      }
    }, { passive: true });
    window.addEventListener('blur', resetHover);
    window.addEventListener('scroll', resetHover, { passive: true });
    document.documentElement.addEventListener('pointerleave', resetHover);
    badge.addEventListener('pointerdown', e => {
      if (e.button !== 0 || pointer !== null) return;
      hoverX = hoverY = 0; pointer = e.pointerId; dragging = true;
      grabX = prevX = e.clientX; grabY = prevY = e.clientY; prevTime = e.timeStamp;
      badge.dataset.grabX = x; badge.dataset.grabY = y;
      vx = vy = 0; badge.setPointerCapture(pointer); badge.classList.add('is-grabbed');
      if (!reduced) run();
    });
    badge.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId !== pointer || reduced) return;
      const maxX = Math.min(190, Math.max(42, stage.clientWidth * .43));
      const maxY = Math.min(230, Math.max(95, innerHeight * .29));
      const rubber = (n, max) => max * Math.tanh(n / max);
      const nx = rubber(Number(badge.dataset.grabX) + e.clientX - grabX, maxX);
      const ny = clamp(rubber(Number(badge.dataset.grabY) + e.clientY - grabY, maxY), -Math.min(65, badge.offsetTop * .5), maxY);
      const dt = Math.max(.008, (e.timeStamp - prevTime) / 1000);
      vx = clamp((nx - x) / dt, -650, 650); vy = clamp((ny - y) / dt, -650, 650);
      x = nx; y = ny; prevX = e.clientX; prevY = e.clientY; prevTime = e.timeStamp; draw();
    });
    function release(e) {
      if (!dragging || e.pointerId !== pointer) return;
      dragging = false; pointer = null; badge.classList.remove('is-grabbed');
      if (e.timeStamp - prevTime > 90) vx = vy = 0;
      if (reduced) { x = y = vx = vy = rotation = 0; draw(); } else run();
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => badge.addEventListener(type, release));
    badge.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || reduced) return;
      e.preventDefault(); x += e.key === 'ArrowLeft' ? -28 : e.key === 'ArrowRight' ? 28 : 0;
      y += e.key === 'ArrowUp' ? -18 : e.key === 'ArrowDown' ? 28 : 0; run();
    });
    new ResizeObserver(draw).observe(stage); draw();
  }
  document.querySelectorAll('.app-preview').forEach(preview => {
    const image = preview.querySelector('.preview-screen img');
    const caption = preview.querySelector('.preview-caption');
    const buttons = [...preview.querySelectorAll('.preview-controls button')];
    buttons.forEach(button => button.addEventListener('click', () => {
      if (!image || button.getAttribute('aria-pressed') === 'true') return;
      const secondary = preview.querySelector('.secondary-screen img');
      const next = buttons[(buttons.indexOf(button) + 1) % buttons.length];
      if (secondary && next) { secondary.src = next.dataset.image; secondary.alt = next.dataset.alt; }
      image.src = button.dataset.image;
      image.alt = button.dataset.alt;
      if (caption) caption.textContent = button.textContent;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      if (!reduced) {
        image.classList.remove('is-entering');
        void image.offsetWidth;
        image.classList.add('is-entering');
      }
    }));
  });
})();
