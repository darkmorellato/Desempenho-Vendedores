const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

let width, height;
let shapes = [];
const shapeCount = 18;
let animationId = null;
let isAnimating = true;

const pastelColors = [
  '255, 181, 232',
  '178, 141, 255',
  '175, 248, 216',
  '255, 201, 222',
  '145, 172, 203'
];

class NeubrutalistShape {
  constructor() {
    this.init();
  }

  init() {
    this.size = 25 + Math.random() * 35;
    this.x = Math.random() * width;
    this.y = height + this.size;
    this.speed = 0.4 + Math.random() * 0.8;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 0.015;
    this.opacity = 0.12 + Math.random() * 0.22;
    this.type = Math.floor(Math.random() * 3);
    this.color = pastelColors[Math.floor(Math.random() * pastelColors.length)];
  }

  update() {
    this.y -= this.speed;
    this.rotation += this.rotationSpeed;
    if (this.y < -this.size) {
      this.init();
    }
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    ctx.fillStyle = `rgba(${this.color}, ${this.opacity})`;
    ctx.strokeStyle = `rgba(30, 41, 59, ${this.opacity + 0.15})`;
    ctx.lineWidth = 2.5;

    if (this.type === 0) {
      ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
      ctx.strokeRect(-this.size / 2, -this.size / 2, this.size, this.size);
    } else if (this.type === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (this.type === 2) {
      ctx.beginPath();
      const rOuter = this.size / 2;
      const rInner = this.size / 4.5;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const r = (i % 2 === 0) ? rOuter : rInner;
        const currX = Math.cos(angle) * r;
        const currY = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(currX, currY);
        else ctx.lineTo(currX, currY);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.025)';
  ctx.lineWidth = 1;
  const gridSize = 50;

  for (let x = 0; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  shapes = [];
  for (let i = 0; i < shapeCount; i++) {
    shapes.push(new NeubrutalistShape());
  }
}

let resizeTimeout;
function debouncedResize() {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(resize, 150);
}

function animate() {
  if (!isAnimating) return;

  ctx.fillStyle = 'rgba(250, 245, 235, 0.6)';
  ctx.fillRect(0, 0, width, height);

  drawGrid();

  shapes.forEach(shape => {
    shape.update();
    shape.draw();
  });

  animationId = requestAnimationFrame(animate);
}

function startAnimation() {
  if (!isAnimating) {
    isAnimating = true;
    animate();
  }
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
animate();
