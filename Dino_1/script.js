const board = document.getElementById("board");
const ctx = board.getContext("2d");

const CANVAS_H = 300;

/* ================= IMAGES ================= */
const images = {};
const imageNames = [
  "Dinobackground", 
  "track", "reset", "game-over",
  "dino-run1", "dino-run2", "dino-jump", "dino-duck1", "dino-duck2", "dino-dead",
  "big-cactus1", "big-cactus2", "big-cactus3", "bird1", "bird2", "cloud"
];

let loadedCount = 0;
imageNames.forEach(name => {
  const img = new Image();
  img.src = `./Image/${name}.png`;
  img.onload = () => loadedCount++;
  img.onerror = () => loadedCount++;
  images[name] = img;
});

/* ================= SETTINGS & STATE ================= */
let groundY = 205, cactusY = 190, trackY = 240;
let score = 0, hiScore = 0, gameOver = false;
let speed = 6; // Dito magsisimula ang bilis
let trackOffset = 0, bgOffset = 0;

let dino = { x: 70, y: groundY, w: 88, h: 94, vy: 0 };
let isDucking = false, dinoFrame = 0;
let obstacles = [];
let spawnTimer = 0;

function resize() {
  board.width = window.innerWidth;
  board.height = CANVAS_H;
}
window.addEventListener("resize", resize);
resize();

/* ================= CONTROLS ================= */
window.addEventListener("keydown", e => {
  if (e.code === "KeyR") restart();
  if (gameOver) return;
  
  if (e.code === "Space" || e.code === "ArrowUp") {
    if (dino.y === groundY) dino.vy = -13.5;
  }
  if (e.code === "ArrowDown") isDucking = true;
});

window.addEventListener("keyup", e => {
  if (e.code === "ArrowDown") isDucking = false;
});

board.addEventListener("click", () => { if (gameOver) restart(); });

function restart() {
  score = 0; 
  gameOver = false; 
  speed = 6; 
  obstacles = [];
  dino.y = groundY; 
  dino.vy = 0; 
  spawnTimer = 0;
}

/* ================= MAIN LOOP ================= */
function loop() {
  ctx.clearRect(0, 0, board.width, board.height);

  // 1. DRAW BACKGROUND
  const bg = images["Dinobackground"];
  if (bg && bg.complete) {
    if (!gameOver) bgOffset -= (speed * 0.3);
    if (bgOffset <= -board.width) bgOffset = 0;
    ctx.drawImage(bg, bgOffset, 0, board.width, board.height);
    ctx.drawImage(bg, bgOffset + board.width, 0, board.width, board.height);
  }

  // 2. DRAW TRACK
  const t = images["track"];
  if (t && t.complete) {
    if (!gameOver) trackOffset = (trackOffset + speed) % t.width;
    ctx.drawImage(t, -trackOffset, trackY, t.width, 60);
    ctx.drawImage(t, t.width - trackOffset, trackY, t.width, 60);
  }

  // 3. UPDATE LOGIC (SPEED BASED ON SCORE)
  if (!gameOver) {
    dino.vy += 0.6;
    dino.y += dino.vy;
    if (dino.y > groundY) { dino.y = groundY; dino.vy = 0; }
    
    // Ang speed ay tataas habang tumataas ang score
    speed = Math.min(14, 6 + (score / 800)); 
    score += 0.15;

    if (--spawnTimer <= 0) {
      if (Math.random() < 0.7) {
        const p = Math.floor(Math.random() * 3) + 1;
        obstacles.push({ type: 'cactus', x: board.width, y: cactusY, w: 75, h: 80, img: images[`big-cactus${p}`] });
      } else {
        obstacles.push({ type: 'bird', x: board.width, y: groundY - (40 + Math.random() * 40), w: 60, h: 45 });
      }
      // Mas mabilis ang spawn habang bumibilis ang laro
      spawnTimer = Math.max(40, 75 - (speed * 2)); 
    }
  }

  // 4. DRAW & COLLISION
  obstacles.forEach((obs, i) => {
    if (!gameOver) obs.x -= speed;
    
    if (obs.type === 'cactus') {
      ctx.drawImage(obs.img, obs.x, obs.y, obs.w, obs.h);
    } else {
      const bImg = (dinoFrame % 20 < 10) ? images["bird1"] : images["bird2"];
      ctx.drawImage(bImg, obs.x, obs.y, obs.w, obs.h);
    }

    // Hitbox detection
    let hb = { 
        x: dino.x + 15, 
        y: isDucking ? dino.y + 40 : dino.y + 10, 
        w: dino.w - 30, 
        h: isDucking ? 45 : 75 
    };
    if (hb.x < obs.x + obs.w - 15 && hb.x + hb.w > obs.x + 15 && 
        hb.y < obs.y + obs.h - 15 && hb.y + hb.h > obs.y + 15) {
      gameOver = true;
      hiScore = Math.max(hiScore, Math.floor(score));
    }
  });

  // 5. DRAW DINO
  let imgName = "dino-run1";
  if (gameOver) imgName = "dino-dead";
  else if (dino.y < groundY) imgName = "dino-jump";
  else if (isDucking) imgName = (dinoFrame % 10 < 5) ? "dino-duck1" : "dino-duck2";
  else imgName = (dinoFrame % 10 < 5) ? "dino-run1" : "dino-run2";

  ctx.drawImage(images[imgName], dino.x, isDucking ? dino.y + 24 : dino.y, dino.w, isDucking ? 70 : dino.h);
  if (!gameOver) dinoFrame++;

  // 6. HUD
  ctx.fillStyle = "#535353";
  ctx.font = "bold 20px Courier New";
  ctx.fillText(`HI ${String(hiScore).padStart(5, '0')} ${String(Math.floor(score)).padStart(5, '0')}`, board.width - 280, 40);

  if (gameOver) {
    ctx.drawImage(images["game-over"], board.width/2 - 160, 95, 320, 80);
    ctx.drawImage(images["reset"], board.width/2 - 25, 185, 50, 50);
  }

  requestAnimationFrame(loop);
}

loop();