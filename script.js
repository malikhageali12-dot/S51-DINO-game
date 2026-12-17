const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const highscoreElement = document.getElementById("highscore");
const overlay = document.getElementById("message");
const messageTitle = document.getElementById("message-title");
const messageText = document.getElementById("message-text");
const startButton = document.getElementById("start-button");
const jumpButton = document.getElementById("jump-button");
const duckButton = document.getElementById("duck-button");

const WIDTH = 900;
const HEIGHT = 260;
const groundY = 210;

let running = false;
let gameOver = false;
let score = 0;
let highscore = Number(localStorage.getItem("simsonS51Highscore")) || 0;
let speed = 6;
let frame = 0;
let lastTime = 0;
let spawnTimer = 0;
let roadOffset = 0;
let obstacles = [];
let clouds = [];

const bike = {
  x: 72,
  y: groundY - 65,
  width: 124,
  height: 65,
  velocityY: 0,
  jumping: false,
  ducking: false
};

highscoreElement.textContent = String(highscore).padStart(5, "0");

function startGame() {
  score = 0;
  speed = 6;
  frame = 0;
  spawnTimer = 30;
  roadOffset = 0;
  obstacles = [];
  clouds = [];

  bike.y = groundY - bike.height;
  bike.velocityY = 0;
  bike.jumping = false;
  bike.ducking = false;

  gameOver = false;
  running = true;
  overlay.classList.add("hidden");
  scoreElement.textContent = "00000";
  lastTime = 0;
}

function jump() {
  if (!running) {
    if (gameOver) startGame();
    return;
  }

  if (!bike.jumping && !bike.ducking) {
    bike.velocityY = -14.5;
    bike.jumping = true;
  }
}

function setDucking(value) {
  bike.ducking = value && running && !bike.jumping;
}

function endGame() {
  running = false;
  gameOver = true;
  bike.ducking = false;

  if (score > highscore) {
    highscore = Math.floor(score);
    localStorage.setItem("simsonS51Highscore", String(highscore));
    highscoreElement.textContent = String(highscore).padStart(5, "0");
  }

  messageTitle.textContent = "Ausfahrt beendet";
  messageText.textContent = "Du bist " + Math.floor(score) + " Meter gefahren.";
  startButton.textContent = "NOCH EINE RUNDE";
  overlay.classList.remove("hidden");
}

function roundedRect(x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawClouds() {
  ctx.fillStyle = "rgba(255, 255, 247, 0.72)";
  for (const cloud of clouds) {
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 27 * cloud.size, 7 * cloud.size, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x - 12 * cloud.size, cloud.y + 1, 13 * cloud.size, 7 * cloud.size, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 12 * cloud.size, cloud.y + 1, 16 * cloud.size, 8 * cloud.size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, "#d8e7d3");
  sky.addColorStop(1, "#eef0d5");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, groundY);

  // Runde Sonne und ferne Hügel geben der Straße eine ländliche Kulisse.
  ctx.fillStyle = "rgba(236, 193, 91, 0.72)";
  ctx.beginPath();
  ctx.arc(760, 54, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#bfd4af";
  ctx.beginPath();
  ctx.moveTo(0, 155);
  ctx.quadraticCurveTo(120, 85, 250, 145);
  ctx.quadraticCurveTo(385, 82, 530, 145);
  ctx.quadraticCurveTo(675, 91, 900, 143);
  ctx.lineTo(900, groundY);
  ctx.lineTo(0, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#a9c696";
  ctx.beginPath();
  ctx.moveTo(0, 173);
  ctx.quadraticCurveTo(140, 132, 275, 169);
  ctx.quadraticCurveTo(420, 120, 570, 170);
  ctx.quadraticCurveTo(720, 128, 900, 166);
  ctx.lineTo(900, groundY);
  ctx.lineTo(0, groundY);
  ctx.closePath();
  ctx.fill();

  drawClouds();

  // Kleine Baumgruppen am Horizont.
  for (let i = 0; i < 13; i++) {
    const tx = (i * 83 + 25) % WIDTH;
    const ty = 165 + (i % 3) * 5;
    ctx.fillStyle = i % 2 ? "#688b5a" : "#789562";
    ctx.beginPath();
    ctx.arc(tx, ty, 9 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#78654b";
    ctx.fillRect(tx - 2, ty + 5, 4, 10);
  }

  // Feldstreifen und Grassaum.
  ctx.fillStyle = "#8dad6d";
  ctx.fillRect(0, 190, WIDTH, 20);
  ctx.fillStyle = "rgba(229, 213, 139, 0.38)";
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(i * 57, 193 + (i % 3) * 4, 28, 2);
  }
}

function drawGround() {
  ctx.fillStyle = "#d2c9a9";
  ctx.fillRect(0, groundY - 2, WIDTH, 5);
  ctx.fillStyle = "#535751";
  ctx.fillRect(0, groundY + 3, WIDTH, HEIGHT - groundY - 3);

  ctx.fillStyle = "#e4d7a2";
  for (let i = 0; i < 9; i++) {
    const x = ((i * 145 - roadOffset) % (WIDTH + 145) + (WIDTH + 145)) % (WIDTH + 145) - 70;
    ctx.fillRect(x, groundY + 27, 62, 3);
  }

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, groundY + 5, WIDTH, 1);
}

function drawWheel(cx, cy, radius) {
  ctx.save();
  ctx.lineCap = "round";

  // Zierlicher Reifenschulterring und Seitenwand.
  ctx.strokeStyle = "#202522";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#555d58";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
  ctx.stroke();

  // Alufelge, Speichen und Nabe.
  ctx.strokeStyle = "#d4d8cf";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 5, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 3, cy + Math.sin(angle) * 3);
    ctx.lineTo(cx + Math.cos(angle) * (radius - 5), cy + Math.sin(angle) * (radius - 5));
    ctx.stroke();
  }

  ctx.fillStyle = "#cbd0c8";
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#777f78";
  ctx.beginPath();
  ctx.arc(cx, cy, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSimson(x, y, ducking) {
  const wheelY = y + 49;
  const rearX = x + 24;
  const frontX = x + 98;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Ground shadow.
  ctx.fillStyle = "rgba(24, 35, 25, 0.2)";
  ctx.beginPath();
  ctx.ellipse(x + 62, groundY - 1, 61, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawWheel(rearX, wheelY, 16);
  drawWheel(frontX, wheelY, 16);

  // Rear swingarm and chain.
  ctx.strokeStyle = "#929b91";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rearX, wheelY);
  ctx.lineTo(x + 57, y + 40);
  ctx.lineTo(x + 77, y + 45);
  ctx.lineTo(rearX, wheelY);
  ctx.stroke();
  ctx.strokeStyle = "#4e554f";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rearX + 5, wheelY + 5);
  ctx.lineTo(x + 69, y + 46);
  ctx.lineTo(rearX + 4, wheelY + 7);
  ctx.stroke();

  // Auspuff, hinterer Stoßdämpfer und Fußrasten.
  ctx.strokeStyle = "#c6cbc4";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 31, y + 38);
  ctx.lineTo(x + 45, y + 42);
  ctx.lineTo(x + 66, y + 44);
  ctx.stroke();
  ctx.strokeStyle = "#f0f0e9";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 37);
  ctx.lineTo(x + 66, y + 43);
  ctx.stroke();
  ctx.strokeStyle = "#b6bdb5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 32, y + 25);
  ctx.lineTo(x + 41, y + 44);
  ctx.stroke();
  ctx.strokeStyle = "#555e57";
  ctx.beginPath();
  ctx.moveTo(x + 43, y + 43);
  ctx.lineTo(x + 50, y + 43);
  ctx.moveTo(x + 73, y + 43);
  ctx.lineTo(x + 81, y + 43);
  ctx.stroke();

  // Hauptrahmen aus verchromten Rohren.
  ctx.strokeStyle = "#bbc1b8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 33, y + 25);
  ctx.lineTo(x + 58, y + 29);
  ctx.lineTo(x + 76, y + 40);
  ctx.lineTo(x + 56, y + 41);
  ctx.lineTo(x + 33, y + 25);
  ctx.moveTo(x + 58, y + 29);
  ctx.lineTo(x + 46, y + 41);
  ctx.moveTo(x + 76, y + 40);
  ctx.lineTo(frontX - 2, wheelY - 2);
  ctx.stroke();
  ctx.strokeStyle = "#f2f3ed";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 24);
  ctx.lineTo(x + 58, y + 28);
  ctx.lineTo(x + 75, y + 39);
  ctx.stroke();

  // Motorblock mit Kühlrippen, Zylinder und Seitendeckel.
  const metal = ctx.createLinearGradient(x + 44, y + 28, x + 75, y + 44);
  metal.addColorStop(0, "#d7dad2");
  metal.addColorStop(0.52, "#89928a");
  metal.addColorStop(1, "#e0e1d9");
  ctx.fillStyle = metal;
  roundedRect(x + 49, y + 31, 24, 15, 3);
  ctx.fill();
  ctx.strokeStyle = "#525951";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#6e776e";
  roundedRect(x + 54, y + 27, 12, 10, 2);
  ctx.fill();
  ctx.strokeStyle = "#e4e6df";
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 53, y + 29 + i * 2);
    ctx.lineTo(x + 67, y + 29 + i * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#c5cbc3";
  ctx.beginPath();
  ctx.arc(x + 60, y + 40, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#747d74";
  ctx.stroke();
  ctx.fillStyle = "#747d74";
  ctx.beginPath();
  ctx.arc(x + 60, y + 40, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Hinteres Schutzblech und Gepäckträger.
  ctx.strokeStyle = "#12683a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(rearX, wheelY + 1, 20, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = "#dfe5da";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 17);
  ctx.lineTo(x + 34, y + 17);
  ctx.lineTo(x + 38, y + 20);
  ctx.stroke();
  ctx.fillStyle = "#bc4031";
  roundedRect(x + 7, y + 19, 5, 5, 1);
  ctx.fill();

  // Sitzbank.
  ctx.fillStyle = "#282b29";
  ctx.beginPath();
  ctx.moveTo(x + 31, y + 17);
  ctx.quadraticCurveTo(x + 37, y + 12, x + 47, y + 15);
  ctx.lineTo(x + 61, y + 19);
  ctx.lineTo(x + 59, y + 23);
  ctx.lineTo(x + 34, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#555b55";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Billiardgrüner Tank, mit Lackglanz, Tankdeckel und S51-Schriftzug.
  const paint = ctx.createLinearGradient(x + 48, y + 17, x + 70, y + 34);
  paint.addColorStop(0, "#37a25d");
  paint.addColorStop(0.28, "#13844a");
  paint.addColorStop(0.7, "#08703b");
  paint.addColorStop(1, "#064f2c");
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.moveTo(x + 47, y + 21);
  ctx.quadraticCurveTo(x + 51, y + 16, x + 58, y + 18);
  ctx.lineTo(x + 76, y + 23);
  ctx.quadraticCurveTo(x + 81, y + 25, x + 79, y + 30);
  ctx.lineTo(x + 73, y + 35);
  ctx.lineTo(x + 56, y + 33);
  ctx.quadraticCurveTo(x + 49, y + 31, x + 47, y + 21);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#064d2a";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = "rgba(223,255,225,0.58)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x + 52, y + 20);
  ctx.quadraticCurveTo(x + 60, y + 18, x + 73, y + 24);
  ctx.stroke();
  ctx.fillStyle = "#d9ddd5";
  ctx.beginPath();
  ctx.arc(x + 58, y + 18, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4f3e7";
  ctx.font = "bold 5px Arial, sans-serif";
  ctx.fillText("S51", x + 63, y + 29);
  ctx.strokeStyle = "#d7ded4";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + 61, y + 31);
  ctx.lineTo(x + 74, y + 32);
  ctx.stroke();

  // Vorderradgabel, Scheinwerfer und Lenker.
  ctx.strokeStyle = "#c7ccc5";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 85, y + 21);
  ctx.lineTo(frontX - 3, wheelY - 4);
  ctx.moveTo(x + 90, y + 23);
  ctx.lineTo(frontX + 1, wheelY - 3);
  ctx.stroke();
  ctx.strokeStyle = "#f2f3ec";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + 86, y + 22);
  ctx.lineTo(frontX - 2, wheelY - 5);
  ctx.stroke();

  ctx.strokeStyle = "#2d3430";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 88, y + 12);
  ctx.lineTo(x + 91, y + 7);
  ctx.lineTo(x + 103, y + 8);
  ctx.moveTo(x + 91, y + 7);
  ctx.lineTo(x + 87, y + 7);
  ctx.stroke();
  ctx.fillStyle = "#e7d589";
  ctx.beginPath();
  ctx.arc(x + 89, y + 17, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#adb5a9";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,238,0.75)";
  ctx.beginPath();
  ctx.ellipse(x + 87, y + 15, 2, 3.3, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Tankemblem und kleine Seitenverkleidung.
  ctx.fillStyle = "#e2bd5e";
  ctx.beginPath();
  ctx.arc(x + 49, y + 30, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#177c45";
  roundedRect(x + 36, y + 24, 8, 8, 2);
  ctx.fill();
  ctx.strokeStyle = "#d5dfd3";
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Fahrer mit Helm, Jacke, Arm und beweglicher Duckhaltung.
  const lean = ducking ? 7 : 0;
  ctx.fillStyle = "#29362e";
  ctx.beginPath();
  ctx.moveTo(x + 48, y + 15 + lean * 0.25);
  ctx.quadraticCurveTo(x + 52, y + 8 + lean * 0.25, x + 61, y + 10 + lean * 0.25);
  ctx.lineTo(x + 67, y + 23);
  ctx.lineTo(x + 59, y + 29);
  ctx.lineTo(x + 49, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#536055";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Helm sitzt klar über der Silhouette; Visier zeigt nach vorn.
  ctx.fillStyle = "#d8ddcf";
  ctx.beginPath();
  ctx.arc(x + 58, y + 6 + lean, 7, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(x + 67, y + 8 + lean, x + 66, y + 11 + lean);
  ctx.lineTo(x + 57, y + 12 + lean);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#4d584e";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#778579";
  roundedRect(x + 60, y + 8 + lean, 7, 2, 1);
  ctx.fill();

  // Arm zum Lenker und angewinkeltes Bein.
  ctx.strokeStyle = "#303b32";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 62, y + 16 + lean * 0.35);
  ctx.lineTo(x + 73, y + 19);
  ctx.lineTo(x + 87, y + 11);
  ctx.moveTo(x + 55, y + 25);
  ctx.lineTo(x + 65, y + 33);
  ctx.lineTo(x + 76, y + 39);
  ctx.stroke();
  ctx.strokeStyle = "#bac2b6";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 82, y + 14);
  ctx.lineTo(x + 88, y + 11);
  ctx.stroke();

  // Vorderrad-Schutzblech liegt als Lackteil über dem Rad.
  ctx.strokeStyle = "#178049";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(frontX, wheelY + 1, 20, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = "rgba(210,255,218,0.7)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(frontX, wheelY + 1, 18, Math.PI * 1.12, Math.PI * 1.4);
  ctx.stroke();

  // Pedale, Fußraste und kleine goldene Schraubenköpfe.
  ctx.fillStyle = "#d4d8cf";
  ctx.fillRect(x + 55, y + 43, 9, 2);
  ctx.fillStyle = "#d9b24f";
  ctx.beginPath();
  ctx.arc(x + 47, y + 41, 1.4, 0, Math.PI * 2);
  ctx.arc(x + 77, y + 40, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function createObstacle() {
  if (score > 180 && Math.random() < 0.22) {
    obstacles.push({
      type: "bird",
      x: WIDTH + 20,
      y: groundY - 55 - Math.random() * 12,
      width: 34,
      height: 20
    });
    return;
  }

  const type = Math.random() < 0.55 ? "cone" : "bale";
  obstacles.push({
    type,
    x: WIDTH + 20,
    y: groundY - (type === "cone" ? 30 : 27),
    width: type === "cone" ? 23 : 34,
    height: type === "cone" ? 30 : 27
  });
}

function drawObstacles() {
  for (const obstacle of obstacles) {
    if (obstacle.type === "cone") {
      ctx.fillStyle = "rgba(25, 32, 23, 0.18)";
      ctx.beginPath();
      ctx.ellipse(obstacle.x + 12, groundY + 1, 16, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e0e2d7";
      roundedRect(obstacle.x, groundY - 5, 24, 5, 2);
      ctx.fill();
      ctx.fillStyle = "#d57936";
      ctx.beginPath();
      ctx.moveTo(obstacle.x + 12, obstacle.y);
      ctx.lineTo(obstacle.x + 21, groundY - 5);
      ctx.lineTo(obstacle.x + 3, groundY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f3ead1";
      ctx.beginPath();
      ctx.moveTo(obstacle.x + 9, groundY - 16);
      ctx.lineTo(obstacle.x + 16, groundY - 16);
      ctx.lineTo(obstacle.x + 18, groundY - 11);
      ctx.lineTo(obstacle.x + 7, groundY - 11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#a85c2c";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (obstacle.type === "bale") {
      ctx.fillStyle = "rgba(25, 32, 23, 0.18)";
      ctx.beginPath();
      ctx.ellipse(obstacle.x + 17, groundY + 1, 21, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      const straw = ctx.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, groundY);
      straw.addColorStop(0, "#dfc57d");
      straw.addColorStop(1, "#ac8648");
      ctx.fillStyle = straw;
      roundedRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height, 4);
      ctx.fill();
      ctx.strokeStyle = "#8f7141";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,245,197,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(obstacle.x + 10, obstacle.y + 2);
      ctx.lineTo(obstacle.x + 10, groundY - 2);
      ctx.moveTo(obstacle.x + 25, obstacle.y + 2);
      ctx.lineTo(obstacle.x + 25, groundY - 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(128,96,44,0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(obstacle.x + 3, obstacle.y + 9);
      ctx.lineTo(obstacle.x + obstacle.width - 3, obstacle.y + 9);
      ctx.moveTo(obstacle.x + 3, obstacle.y + 19);
      ctx.lineTo(obstacle.x + obstacle.width - 3, obstacle.y + 19);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#59604f";
      ctx.fillRect(obstacle.x + 4, obstacle.y + 7, 23, 8);
      ctx.fillRect(obstacle.x + 20, obstacle.y + 4, 10, 8);
      ctx.fillStyle = "#e4d7a2";
      ctx.fillRect(obstacle.x + 26, obstacle.y + 7, 3, 2);
      const wing = Math.floor(frame / 7) % 2;
      ctx.fillStyle = "#59604f";
      if (wing === 0) {
        ctx.fillRect(obstacle.x + 9, obstacle.y + 1, 12, 7);
      } else {
        ctx.fillRect(obstacle.x + 9, obstacle.y + 13, 12, 6);
      }
    }
  }
}

function checkCollision() {
  const player = {
    x: bike.x + 10,
    y: bike.ducking ? groundY - 33 : bike.y + 12,
    width: 105,
    height: bike.ducking ? 30 : 47
  };

  for (const obstacle of obstacles) {
    const hitbox = obstacle.type === "bird"
      ? { x: obstacle.x + 4, y: obstacle.y + 2, width: 25, height: 15 }
      : { x: obstacle.x + 2, y: obstacle.y + 2, width: obstacle.width - 4, height: obstacle.height - 2 };

    const hit = player.x < hitbox.x + hitbox.width &&
      player.x + player.width > hitbox.x &&
      player.y < hitbox.y + hitbox.height &&
      player.y + player.height > hitbox.y;

    if (hit) {
      endGame();
      return;
    }
  }
}

function update(delta) {
  if (!running) return;

  frame++;
  const step = Math.min(delta / 16.67, 2);
  score += step * 0.12;
  speed = 6 + Math.min(score / 180, 7);
  roadOffset = (roadOffset + speed * step * 1.1) % 145;
  scoreElement.textContent = String(Math.floor(score)).padStart(5, "0");

  if (bike.jumping) {
    bike.y += bike.velocityY * step;
    bike.velocityY += 0.78 * step;
    if (bike.y >= groundY - bike.height) {
      bike.y = groundY - bike.height;
      bike.velocityY = 0;
      bike.jumping = false;
    }
  }

  if (frame % 110 === 0) {
    clouds.push({ x: WIDTH + 25, y: 35 + Math.random() * 58, size: 0.65 + Math.random() * 0.45 });
  }
  for (const cloud of clouds) cloud.x -= speed * 0.22 * step;
  clouds = clouds.filter(cloud => cloud.x > -70);

  spawnTimer -= step;
  if (spawnTimer <= 0) {
    createObstacle();
    spawnTimer = 75 + Math.random() * 42;
  }

  for (const obstacle of obstacles) obstacle.x -= speed * step;
  obstacles = obstacles.filter(obstacle => obstacle.x + obstacle.width > 0);
  checkCollision();
}

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawBackground();
  drawGround();
  drawObstacles();
  drawSimson(bike.x, bike.y, bike.ducking);
}

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = timestamp - lastTime;
  lastTime = timestamp;
  update(delta);
  draw();
  requestAnimationFrame(gameLoop);
}

startButton.addEventListener("click", startGame);

document.addEventListener("keydown", event => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    if (!event.repeat) jump();
  }
  if (event.code === "ArrowDown") {
    event.preventDefault();
    setDucking(true);
  }
});

document.addEventListener("keyup", event => {
  if (event.code === "ArrowDown") setDucking(false);
});

jumpButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  jumpButton.classList.add("pressed");
  jump();
});

["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
  jumpButton.addEventListener(type, () => jumpButton.classList.remove("pressed"));
});

duckButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  duckButton.setPointerCapture(event.pointerId);
  duckButton.classList.add("pressed");
  setDucking(true);
});

function releaseDuck() {
  setDucking(false);
  duckButton.classList.remove("pressed");
}

["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
  duckButton.addEventListener(type, releaseDuck);
});

[jumpButton, duckButton].forEach(button => {
  button.addEventListener("contextmenu", event => event.preventDefault());
});

draw();
requestAnimationFrame(gameLoop);
