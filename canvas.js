const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let width = 0;
let height = 0;
let dpr = 1;
let particles = [];
const particleCount = 24;
let animationId = null;
let isAnimating = true;
let gridCache = null;

class AmbientParticle {
  constructor(initial = false) {
    this.init(initial);
  }

  init(initial = false) {
    this.size = 1.5 + Math.random() * 2.5;
    this.x = Math.random() * (width || window.innerWidth);
    this.y = initial ? Math.random() * (height || window.innerHeight) : (height || window.innerHeight) + 10;
    this.speed = 0.15 + Math.random() * 0.35;
    this.opacity = 0.08 + Math.random() * 0.15;
    this.baseX = this.x;
    this.driftFactor = (Math.random() - 0.5) * 0.4;
    this.angle = Math.random() * Math.PI * 2;
  }

  update() {
    this.y -= this.speed;
    this.angle += 0.01;
    this.x = this.baseX + Math.sin(this.angle) * 15 * this.driftFactor;

    if (this.y < -10) {
      this.init(false);
    }
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(100, 116, 139, ${this.opacity})`;
    ctx.fill();
  }
}

function buildGridCache() {
  const grid = document.createElement('canvas');
  grid.width = canvas.width;
  grid.height = canvas.height;

  const g = grid.getContext('2d');
  g.scale(dpr, dpr);
  g.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  g.lineWidth = 1;

  const gridSize = 40;
  g.beginPath();
  for (let x = 0; x < width; x += gridSize) {
    g.moveTo(x, 0);
    g.lineTo(x, height);
  }
  for (let y = 0; y < height; y += gridSize) {
    g.moveTo(0, y);
    g.lineTo(width, y);
  }
  g.stroke();

  gridCache = grid;
}

function drawGrid() {
  if (!gridCache) return;
  ctx.drawImage(gridCache, 0, 0, width, height);
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);

  buildGridCache();

  if (particles.length === 0) {
    for (let i = 0; i < particleCount; i++) {
      particles.push(new AmbientParticle(true));
    }
  } else {
    particles.forEach(p => {
      if (p.baseX > width) {
        p.baseX = Math.random() * width;
        p.x = p.baseX;
      }
    });
  }

  if (reduceMotion) {
    drawStaticFrame();
  }
}

function drawStaticFrame() {
  ctx.clearRect(0, 0, width, height);
  drawGrid();
}

let resizeTimeout;
function debouncedResize() {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(resize, 150);
}

function animate() {
  if (!isAnimating) return;

  ctx.clearRect(0, 0, width, height);
  drawGrid();

  particles.forEach(p => {
    p.update();
    p.draw();
  });

  animationId = requestAnimationFrame(animate);
}

function startAnimation() {
  if (reduceMotion || isAnimating) return;
  isAnimating = true;
  animate();
}

function stopAnimation() {
  isAnimating = false;
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAnimation();
  } else {
    startAnimation();
  }
});

window.addEventListener('resize', debouncedResize);

resize();
if (reduceMotion) {
  isAnimating = false;
  drawStaticFrame();
} else {
  animate();
}
