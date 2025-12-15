const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const keys = new Set();
let wantsJump = false;

const world = {
  width: 2600,
  height: canvas.height
};

const player = {
  x: 80,
  y: 0,
  width: 32,
  height: 48,
  vx: 0,
  vy: 0,
  onGround: false,
  coins: 0
};

const gravity = 1800;
const moveSpeed = 800;
const maxSpeed = 420;
const friction = 0.85;
const jumpStrength = 780;

const platforms = [
  { x: 0, y: world.height - 50, w: world.width, h: 50 },
  { x: 200, y: world.height - 170, w: 160, h: 20 },
  { x: 480, y: world.height - 260, w: 160, h: 20 },
  { x: 760, y: world.height - 200, w: 140, h: 20 },
  { x: 1040, y: world.height - 320, w: 220, h: 20 },
  { x: 1400, y: world.height - 240, w: 200, h: 20 },
  { x: 1750, y: world.height - 180, w: 160, h: 20 },
  { x: 2040, y: world.height - 280, w: 220, h: 20 }
];

const coins = [
  { x: 240, y: world.height - 210, collected: false },
  { x: 520, y: world.height - 310, collected: false },
  { x: 820, y: world.height - 250, collected: false },
  { x: 1120, y: world.height - 370, collected: false },
  { x: 1460, y: world.height - 290, collected: false },
  { x: 1800, y: world.height - 230, collected: false },
  { x: 2100, y: world.height - 330, collected: false },
  { x: 2400, y: world.height - 100, collected: false }
];

function handleKeyDown(e) {
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === 'Space') {
    e.preventDefault();
    wantsJump = true;
  }
  keys.add(e.code);
}

function handleKeyUp(e) {
  keys.delete(e.code);
}

window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', handleKeyUp);

let lastTime = 0;
let cameraX = 0;

function update(dt) {
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');

  if (left && !right) {
    player.vx -= moveSpeed * dt;
  } else if (right && !left) {
    player.vx += moveSpeed * dt;
  } else {
    player.vx *= friction;
  }

  player.vx = Math.max(-maxSpeed, Math.min(maxSpeed, player.vx));

  if (wantsJump && player.onGround) {
    player.vy = -jumpStrength;
    player.onGround = false;
  }
  wantsJump = false;

  player.vy += gravity * dt;

  // Horizontal movement & collisions
  player.x += player.vx * dt;
  player.x = Math.max(0, Math.min(world.width - player.width, player.x));

  for (const plat of platforms) {
    if (rectsOverlap(player, plat)) {
      if (player.vx > 0) {
        player.x = plat.x - player.width;
      } else if (player.vx < 0) {
        player.x = plat.x + plat.w;
      }
      player.vx = 0;
    }
  }

  // Vertical movement & collisions
  player.y += player.vy * dt;
  player.onGround = false;

  for (const plat of platforms) {
    if (rectsOverlap(player, plat)) {
      if (player.vy > 0) {
        player.y = plat.y - player.height;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = plat.y + plat.h;
      }
      player.vy = 0;
    }
  }

  // Coin collection
  for (const coin of coins) {
    if (coin.collected) continue;
    const dx = player.x + player.width / 2 - coin.x;
    const dy = player.y + player.height / 2 - coin.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < 26) {
      coin.collected = true;
      player.coins += 1;
    }
  }

  // Camera follow
  const viewMid = cameraX + canvas.width * 0.4;
  cameraX += (player.x - viewMid) * 0.08;
  cameraX = Math.max(0, Math.min(world.width - canvas.width, cameraX));
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.width > b.x &&
    a.y < b.y + b.h &&
    a.y + a.height > b.y
  );
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#0f172a');
  gradient.addColorStop(1, '#0b1021');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
  for (let i = 0; i < 80; i++) {
    const x = ((i * 230) % world.width) - cameraX * 0.4;
    const y = (i * 47) % canvas.height;
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawPlatforms() {
  ctx.fillStyle = '#2d3348';
  for (const plat of platforms) {
    ctx.fillRect(plat.x - cameraX, plat.y, plat.w, plat.h);
  }
  ctx.strokeStyle = '#3f475f';
  ctx.lineWidth = 2;
  for (const plat of platforms) {
    ctx.strokeRect(plat.x - cameraX, plat.y, plat.w, plat.h);
  }
}

function drawCoins() {
  for (const coin of coins) {
    if (coin.collected) continue;
    const screenX = coin.x - cameraX;
    const y = coin.y + Math.sin(performance.now() / 300 + coin.x) * 4;
    ctx.beginPath();
    ctx.arc(screenX, y, 12, 0, Math.PI * 2);
    const shine = ctx.createRadialGradient(screenX - 4, y - 4, 4, screenX, y, 14);
    shine.addColorStop(0, '#ffe086');
    shine.addColorStop(1, '#f1b62e');
    ctx.fillStyle = shine;
    ctx.fill();
    ctx.strokeStyle = '#f9c74f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawPlayer() {
  const screenX = player.x - cameraX;
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(screenX, player.y, player.width, player.height);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(screenX + 8, player.y + 12, 8, 8);
  ctx.fillRect(screenX + 16, player.y + 12, 8, 8);
}

function drawHUD() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(12, 12, 160, 44);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '18px "Segoe UI", sans-serif';
  ctx.fillText(`Münzen: ${player.coins}/${coins.length}`, 22, 40);
  if (player.coins === coins.length) {
    ctx.fillStyle = '#34d399';
    ctx.fillText('Alle Münzen gesammelt! 🎉', canvas.width - 320, 40);
  }
}

function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  update(dt);

  ctx.save();
  drawBackground();
  drawPlatforms();
  drawCoins();
  drawPlayer();
  ctx.restore();
  drawHUD();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
