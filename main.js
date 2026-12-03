const hero = document.getElementById("hero");

hero.addEventListener("mousemove", (e) => {
  const ripple = document.createElement("div");
  ripple.classList.add("ripple");

  const rect = hero.getBoundingClientRect();
  ripple.style.left = (e.clientX - rect.left) + "px";
  ripple.style.top = (e.clientY - rect.top) + "px";

  hero.appendChild(ripple);

  setTimeout(() => {
    ripple.remove();
  }, 800);
});

window.addEventListener("load", () => {
  document.querySelectorAll(".fill").forEach(bar => {
    bar.style.width = bar.classList.contains("html") ? "80%" :
                      bar.classList.contains("css") ? "80%" :
                      bar.classList.contains("js") ? "60%" :
                      "30%";
  });
});

(function initAsciiGate() {
  const gate = document.getElementById("ascii-gate");
  const canvas = document.getElementById("ascii-canvas");
  const progressFill = document.getElementById("gate-progress-fill");
  const progressText = document.getElementById("gate-percent");

  if (!gate || !canvas || !window.ASCII_ART_DATA) {
    document.body.classList.remove("gate-locked");
    if (gate) gate.remove();
    return;
  }

  const ctx = canvas.getContext("2d");
  const { cols, rows, particles: rawParticles } = window.ASCII_ART_DATA;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let fontSize = 8;
  let particles = [];
  let touchedCount = 0;
  const targetCount = Math.max(1, Math.floor(rawParticles.length * 0.6));
  let unlocked = false;
  let animId = null;

  const mouse = { x: -9999, y: -9999 };

  function buildParticles() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isMobile = width <= 768;
    const charAspect = 0.6;
    const maxH = isMobile ? height * 0.72 : height * 0.88;
    const cellH = Math.min((width * 0.94) / (cols * charAspect), maxH / rows);
    const cellW = cellH * charAspect;

    const totalW = cols * cellW;
    const totalH = rows * cellH;
    const startX = (width - totalW) / 2 + cellW * 0.5;
    const startY = (isMobile ? (height - totalH) / 2 - 36 : (height - totalH) / 2 - 12) + cellH * 0.5;
    fontSize = Math.max(2.5, cellH * 1.05);

    const prevTouched = new Map();
    for (let i = 0; i < particles.length; i++) {
      if (particles[i].touched) prevTouched.set(i, true);
    }

    particles = rawParticles.map(([c, r, ch, color], idx) => {
      const ox = startX + c * cellW;
      const oy = startY + r * cellH;
      return {
        ox,
        oy,
        x: ox,
        y: oy,
        vx: 0,
        vy: 0,
        ch,
        color,
        touched: prevTouched.has(idx)
      };
    });
  }

  function unlockGate() {
    if (unlocked) return;
    unlocked = true;
    progressFill.style.width = "100%";
    progressText.textContent = "100%";

    gate.classList.add("unlocked");
    document.body.classList.remove("gate-locked");

    setTimeout(() => {
      if (animId) cancelAnimationFrame(animId);
      gate.remove();
    }, 800);
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);
    ctx.font = `${fontSize}px monospace`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    const repelRadius = Math.max(55, Math.min(145, Math.min(width, height) * 0.16));
    const repelRadiusSq = repelRadius * repelRadius;
    const repelStrength = 14;
    const spring = 0.085;
    const friction = 0.82;

    let lastColor = "";
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      const dx = p.x - mouse.x;
      const dy = p.y - mouse.y;
      const distSq = dx * dx + dy * dy;

      if (distSq < repelRadiusSq && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const force = (1 - dist / repelRadius) * repelStrength;
        p.vx += (dx / dist) * force;
        p.vy += (dy / dist) * force;

        if (!p.touched) {
          const dispX = p.x + p.vx - p.ox;
          const dispY = p.y + p.vy - p.oy;
          if (dispX * dispX + dispY * dispY > 100) {
            p.touched = true;
            touchedCount++;
          }
        }
      }

      p.vx += (p.ox - p.x) * spring;
      p.vy += (p.oy - p.y) * spring;
      p.vx *= friction;
      p.vy *= friction;
      p.x += p.vx;
      p.y += p.vy;

      if (p.color !== lastColor) {
        ctx.fillStyle = p.color;
        lastColor = p.color;
      }
      ctx.fillText(p.ch, p.x, p.y);
    }

    if (!unlocked) {
      const pct = Math.min(100, Math.round((touchedCount / targetCount) * 100));
      progressFill.style.width = `${pct}%`;
      progressText.textContent = `${pct}%`;

      if (touchedCount >= targetCount) {
        unlockGate();
      }
    }

    if (!unlocked || gate.parentNode) {
      animId = requestAnimationFrame(animate);
    }
  }

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  canvas.addEventListener("mouseleave", () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length > 0) {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.touches[0].clientX - rect.left;
      mouse.y = e.touches[0].clientY - rect.top;
    }
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length > 0) {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.touches[0].clientX - rect.left;
      mouse.y = e.touches[0].clientY - rect.top;
    }
  }, { passive: true });

  canvas.addEventListener("touchend", () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  window.addEventListener("resize", buildParticles);

  buildParticles();
  animate();
})();
