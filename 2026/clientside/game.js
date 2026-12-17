"use strict";

// Satu karakter mewakili satu petak: # dinding, . telur, P pemain, J Bang Jago.
const layout = [
  "##########",
  "#P.......#",
  "#.##.###.#",
  "#......#.#",
  "###.##.#.#",
  "#........#",
  "#.######J#",
  "#........#",
  "#.######.#",
  "##########",
];

const directions = {
  ArrowLeft: { x: -1, y: 0, angle: 180 },
  ArrowRight: { x: 1, y: 0, angle: 0 },
  ArrowUp: { x: 0, y: -1, angle: -90 },
  ArrowDown: { x: 0, y: 1, angle: 90 },
};
const steps = Object.values(directions);
const pointsPerEgg = 10;
const storageKey = "kunang-kunang.leaderboard";

const welcome = document.querySelector("#welcome");
const form = document.querySelector("#welcome-form");
const usernameInput = document.querySelector("#username");
const countdown = document.querySelector("#countdown");
const countdownValue = document.querySelector("#countdown-value");
const game = document.querySelector("#game");
const maze = document.querySelector("#maze");
const nameLabel = document.querySelector("#player-name");
const scoreLabel = document.querySelector("#score");
const leaderboard = document.querySelector("#leaderboard");
const emptyLeaderboard = document.querySelector("#empty-leaderboard");
const touchControls = document.querySelector("#touch-controls");

let playerName = "";
let score = 0;
let scores = readScores();
let eggs = new Map();
let firefly;
let jago;
let currentDirection;
let requestedDirection;
let previousJagoPosition;
let playerTimer;
let jagoTimer;
let playing = false;

function showScreen(screen) {
  for (const panel of [welcome, countdown, game]) {
    panel.hidden = panel !== screen;
  }
  touchControls.hidden = screen !== game;
}

function paintCanvas() {
  const canvas = document.querySelector("#game-canvas");
  const context = canvas.getContext("2d");
  const background = context.createRadialGradient(165, 35, 0, 165, 35, 760);
  background.addColorStop(0, "#233d4b");
  background.addColorStop(0.6, "#192e39");
  background.addColorStop(1, "#14242d");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

function readScores() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(saved) ? saved.filter((entry) =>
      typeof entry?.name === "string" && Number.isFinite(entry.score)) : [];
  } catch {
    return [];
  }
}

function saveScore() {
  const previous = scores.find((entry) => entry.name === playerName);
  if (previous) {
    previous.score = Math.max(previous.score, score);
  } else {
    scores.push({ name: playerName, score });
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(scores));
  } catch {
    // Skor masih bisa dipakai selama tab terbuka jika penyimpanan lokal diblokir.
  }
}

function renderLeaderboard() {
  const topScores = [...scores].sort((a, b) => b.score - a.score).slice(0, 5);
  const items = topScores.map((entry, index) => {
    const item = document.createElement("li");
    item.textContent = `${index + 1}. ${entry.name}: ${entry.score}`;
    item.title = item.textContent;
    return item;
  });
  leaderboard.replaceChildren(...items);
  emptyLeaderboard.hidden = items.length > 0;
}

function positionKey({ x, y }) {
  return `${x},${y}`;
}

function samePosition(first, second) {
  return first?.x === second.x && first?.y === second.y;
}

function renderPosition(character) {
  character.element.style.setProperty("--x", `${character.x * 100}%`);
  character.element.style.setProperty("--y", `${character.y * 100}%`);
}

function makeCharacter(kind, x, y, parts) {
  const element = document.createElement("div");
  element.className = `sprite ${kind}`;
  const shape = document.createElement("div");
  shape.className = `${kind}-shape`;
  for (const classes of parts) {
    const part = document.createElement("span");
    part.className = classes;
    shape.append(part);
  }
  element.append(shape);

  const character = { x, y, element };
  renderPosition(character);
  return character;
}

function buildMaze() {
  const tiles = document.createDocumentFragment();
  eggs = new Map();

  layout.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      const tile = document.createElement("div");
      tile.className = "tile";

      if (symbol === "#") {
        tile.classList.add("wall");
      } else if (symbol === ".") {
        tile.classList.add("egg");
        eggs.set(positionKey({ x, y }), tile);
      } else if (symbol === "P") {
        firefly = makeCharacter("firefly", x, y, ["wing wing-top", "wing wing-bottom"]);
      } else if (symbol === "J") {
        jago = makeCharacter("jago", x, y, ["eye", "eye"]);
      }

      tiles.append(tile);
    });
  });

  maze.replaceChildren(tiles, firefly.element, jago.element);
}

function nextPosition(position, direction) {
  const x = position.x + direction.x;
  const y = position.y + direction.y;
  const tile = layout[y]?.[x];
  return tile && tile !== "#" ? { x, y } : null;
}

function moveFirefly() {
  // Simpan arah yang ditekan agar pemain bisa berbelok saat mencapai persimpangan.
  const turn = requestedDirection && nextPosition(firefly, requestedDirection);
  if (turn) {
    currentDirection = requestedDirection;
    requestedDirection = null;
  }
  if (!currentDirection) return;

  const next = turn || nextPosition(firefly, currentDirection);
  if (!next) return;

  Object.assign(firefly, next);
  firefly.element.style.setProperty("--angle", `${currentDirection.angle}deg`);
  renderPosition(firefly);

  const key = positionKey(firefly);
  const egg = eggs.get(key);
  if (egg) {
    egg.classList.remove("egg");
    eggs.delete(key);
    score += pointsPerEgg;
    scoreLabel.textContent = score;
  }

  if (samePosition(firefly, jago)) {
    finishGame("GAME OVER!");
  } else if (eggs.size === 0) {
    finishGame("YOU WIN!");
  }
}

function findDistancesFromFirefly() {
  // Pencarian melebar menghitung jarak lewat lorong yang bisa dilewati.
  const queue = [{ x: firefly.x, y: firefly.y }];
  const distances = new Map([[positionKey(firefly), 0]]);
  for (let index = 0; index < queue.length; index++) {
    const position = queue[index];
    const distance = distances.get(positionKey(position));
    for (const direction of steps) {
      const next = nextPosition(position, direction);
      if (!next || distances.has(positionKey(next))) continue;
      distances.set(positionKey(next), distance + 1);
      queue.push(next);
    }
  }
  return distances;
}

function moveJago() {
  const neighbors = steps.map((direction) => nextPosition(jago, direction)).filter(Boolean);
  const onward = neighbors.filter((next) => !samePosition(previousJagoPosition, next));
  const choices = onward.length ? onward : neighbors;
  let next = choices[Math.floor(Math.random() * choices.length)];

  if (choices.length > 1 && Math.random() < 0.7) {
    const distances = findDistancesFromFirefly();
    for (const choice of choices) {
      if (distances.get(positionKey(choice)) < distances.get(positionKey(next))) {
        next = choice;
      }
    }
  }

  previousJagoPosition = { x: jago.x, y: jago.y };
  jago.element.style.setProperty("--look-x", `${(next.x - jago.x) * 1.5}px`);
  jago.element.style.setProperty("--look-y", `${(next.y - jago.y) * 1.5}px`);
  Object.assign(jago, next);
  renderPosition(jago);

  if (samePosition(firefly, jago)) finishGame("GAME OVER!");
}

function finishGame(message) {
  if (!playing) return;
  playing = false;
  clearInterval(playerTimer);
  clearInterval(jagoTimer);
  saveScore();
  renderLeaderboard();

  // Tampilkan langkah terakhir sebelum alert menghentikan tampilan browser.
  setTimeout(() => {
    alert(`${message} Score: ${score}`);
    form.reset();
    showScreen(welcome);
    usernameInput.focus();
  }, 220);
}

function startGame() {
  score = 0;
  currentDirection = null;
  requestedDirection = null;
  previousJagoPosition = null;
  nameLabel.textContent = playerName;
  scoreLabel.textContent = score;
  buildMaze();
  renderLeaderboard();
  showScreen(game);

  playing = true;
  playerTimer = setInterval(moveFirefly, 155);
  jagoTimer = setInterval(moveJago, 420);
}

function countDown(number) {
  countdownValue.textContent = number > 0 ? number : "GO!";
  if (number > 0) {
    setTimeout(() => countDown(number - 1), 1000);
  } else {
    setTimeout(startGame, 650);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  playerName = usernameInput.value.trim();
  if (!playerName) {
    usernameInput.setCustomValidity("Masukkan username terlebih dahulu.");
    usernameInput.reportValidity();
    return;
  }
  showScreen(countdown);
  countDown(3);
});

usernameInput.addEventListener("input", () => usernameInput.setCustomValidity(""));

document.addEventListener("keydown", (event) => {
  if (!playing || !Object.hasOwn(directions, event.key)) return;
  event.preventDefault();
  requestedDirection = directions[event.key];
});

touchControls.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (playing && button) requestedDirection = directions[button.dataset.direction];
});

paintCanvas();
