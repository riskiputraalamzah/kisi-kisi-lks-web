const BOARD_SIZE = 20;
const POINTS_PER_CHERRY = 10;
const ROUND_STORAGE_KEY = "garden-snake.active-round";
const DIRECTIONS = {
    KeyW: { x: 0, y: -1, angle: Math.PI },
    KeyA: { x: -1, y: 0, angle: Math.PI / 2 },
    KeyS: { x: 0, y: 1, angle: 0 },
    KeyD: { x: 1, y: 0, angle: -Math.PI / 2 },
};
const ARROW_KEYS = { ArrowUp: "KeyW", ArrowLeft: "KeyA", ArrowDown: "KeyS", ArrowRight: "KeyD" };

const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const cellSize = canvas.width / BOARD_SIZE;
const bodyGrid = document.getElementById("snake-body");
const gameChrome = document.getElementById("game-chrome");
const pauseOverlay = document.getElementById("pause-screen");
const pauseButton = document.getElementById("pause-btn");
bodyGrid.style.setProperty("--board-size", BOARD_SIZE);

const headSprite = loadSprite("snakeRun.png");
const eatingSprite = loadSprite("snakeEat.png");
const foodSprite = loadSprite("food.png");
const eatSound = new Audio("assets/sound/eat.mp3");
const gameoverSound = new Audio("assets/sound/gameover.mp3");
eatSound.preload = "auto";
gameoverSound.preload = "auto";

function loadSprite(filename) {
    const image = new Image();
    image.addEventListener("load", function () {
        if (game.screen === "gameplay") drawBoard();
    });
    image.src = `assets/icon/${filename}`;
    return image;
}

function resetRound() {
    const center = Math.floor(BOARD_SIZE / 2);

    // Indeks 0 selalu kepala. Koordinat berupa indeks kotak, mulai dari 0.
    game.round = {
        snake: [{ x: center, y: center }, { x: center - 1, y: center }, { x: center - 2, y: center }],
        direction: DIRECTIONS.KeyD,
        nextDirection: null,
        food: null,
        score: 0,
        eating: false,
        timer: null,
        startedAt: 0,
        activeMs: 0,
    };
    game.round.food = findEmptyCell(game.round.snake);
    pauseOverlay.hidden = true;
    pauseButton.disabled = true;
    gameChrome.inert = true;

    drawRound();
}

function drawRound() {
    setText("player-name", game.username);
    setText("gameplay-level", game.level);
    updateScores();
    drawBoard();
}

function setText(id, value) {
    document.getElementById(id).textContent = value;
}

function updateScores() {
    setText("current-score", game.round.score);
    setText("gameplay-best", Math.max(getBestScore(), game.round.score));
}

function sameCell(first, second) {
    return first.x === second.x && first.y === second.y;
}

function findEmptyCell(snake) {
    // Pilih dari daftar kotak kosong agar pencarian selalu selesai, termasuk saat arena penuh.
    const occupied = new Set(snake.map(({ x, y }) => y * BOARD_SIZE + x));
    const empty = [];

    for (let y = 0; y < BOARD_SIZE; y += 1) {
        for (let x = 0; x < BOARD_SIZE; x += 1) {
            if (!occupied.has(y * BOARD_SIZE + x)) empty.push({ x, y });
        }
    }

    return empty[Math.floor(Math.random() * empty.length)] ?? null;
}

function drawBoard() {
    const { snake, food, direction, eating } = game.round;

    // CSS Grid dan Canvas berbagi koordinat. Grid mulai dari 1, Canvas dari 0.
    const body = document.createDocumentFragment();
    for (const { x, y } of snake.slice(1)) {
        const segment = document.createElement("span");
        segment.className = "segment";
        segment.style.gridColumn = x + 1;
        segment.style.gridRow = y + 1;
        body.append(segment);
    }
    bodyGrid.replaceChildren(body);

    // Canvas dibersihkan setiap langkah sebelum menggambar posisi kepala dan ceri.
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (food && foodSprite.naturalWidth) {
        context.drawImage(foodSprite, food.x * cellSize + 1, food.y * cellSize + 1, cellSize - 2, cellSize - 2);
    }

    const headImage = eating ? eatingSprite : headSprite;
    if (!headImage.naturalWidth) return;

    const head = snake[0];
    context.save();
    context.translate((head.x + .5) * cellSize, (head.y + .5) * cellSize);
    context.rotate(direction.angle);
    // Potong ruang transparan pada sprite supaya kepala terlihat jelas di satu kotak.
    context.drawImage(headImage, 106, 30, 300, 444, -cellSize * .4, -cellSize / 2, cellSize * .8, cellSize);
    context.restore();
}

function startMovement() {
    const round = game.round;
    game.phase = "running";
    round.startedAt = performance.now();
    // Satu interval menghasilkan satu langkah. Level menentukan jeda antarlangkah.
    round.timer = window.setInterval(moveSnake, LEVELS[game.level]);
    pauseButton.disabled = false;
    gameChrome.inert = false;
}

function stopMovement() {
    const round = game.round;
    window.clearInterval(round.timer);
    round.timer = null;
    round.activeMs += performance.now() - round.startedAt;
}

function queueDirection(direction) {
    if (game.phase !== "running" || !direction) return;
    const round = game.round;

    // Terima paling banyak satu belokan sebelum ular benar-benar melangkah.
    // Jika sumbu geraknya sama, arah itu lurus atau berbalik 180 derajat.
    const movingHorizontally = round.direction.x !== 0;
    const wantsHorizontal = direction.x !== 0;
    if (round.nextDirection || movingHorizontally === wantsHorizontal) return;
    round.nextDirection = direction;
}

function wrap(coordinate) {
    // Tambahkan ukuran arena agar sisa bagi juga benar saat bergerak ke kiri atau atas.
    return (coordinate + BOARD_SIZE) % BOARD_SIZE;
}

function moveSnake() {
    const round = game.round;
    round.direction = round.nextDirection ?? round.direction;
    round.nextDirection = null;

    const head = round.snake[0];
    const nextHead = {
        x: wrap(head.x + round.direction.x),
        y: wrap(head.y + round.direction.y),
    };
    const eats = round.food !== null && sameCell(nextHead, round.food);

    // Saat tidak makan, ekor akan pindah pada langkah yang sama sehingga kotaknya bebas.
    const occupied = eats ? round.snake : round.snake.slice(0, -1);
    if (occupied.some((segment) => sameCell(segment, nextHead))) {
        finishRound();
        return;
    }

    round.snake.unshift(nextHead);
    round.eating = eats;
    if (eats) {
        playSound(eatSound);
        round.score += POINTS_PER_CHERRY;
        round.food = findEmptyCell(round.snake);
        updateScores();
    } else {
        round.snake.pop();
    }

    drawBoard();
}

function playSound(sound) {
    // Putar dari awal saat efek yang sama dipicu berulang.
    if (sound.currentTime > 0) sound.currentTime = 0;
    sound.play().catch(function () {
        // Browser bisa membatasi audio. Aturan permainan tetap berjalan.
    });
}

function showPausedRound() {
    if (game.phase === "running") stopMovement();
    game.phase = "paused";
    pauseOverlay.hidden = false;
    pauseButton.disabled = true;
    gameChrome.inert = true;
    saveActiveRound();
    document.getElementById("resume-btn").focus({ preventScroll: true });
}

function togglePause() {
    if (game.phase === "running") {
        showPausedRound();
    } else if (game.phase === "paused") {
        pauseOverlay.hidden = true;
        startMovement();
        document.getElementById("player-name").focus({ preventScroll: true });
    }
}

function protectRound() {
    saveActiveRound();
    // Dialog bawaan browser hanya dipasang selama satu ronde berlangsung.
    window.addEventListener("beforeunload", confirmLeavingRound);
}

function confirmLeavingRound(event) {
    if (game.phase === "running") showPausedRound();
    event.preventDefault();
    event.returnValue = true;
}

function saveActiveRound() {
    const round = game.round;
    if (!round || !["countdown", "running", "paused"].includes(game.phase)) return;

    // Simpan data permainan saja. Timer dan referensi DOM dibuat ulang setelah refresh.
    const activeMs = round.activeMs + (game.phase === "running" ? performance.now() - round.startedAt : 0);
    const snapshot = {
        username: game.username,
        level: game.level,
        snake: round.snake,
        direction: Object.keys(DIRECTIONS).find((key) => DIRECTIONS[key] === round.direction),
        food: round.food,
        score: round.score,
        eating: round.eating,
        activeMs,
    };

    try {
        sessionStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
        // Konfirmasi browser tetap bisa bekerja jika penyimpanan sesi diblokir.
    }
}

function clearActiveRound() {
    window.removeEventListener("beforeunload", confirmLeavingRound);
    try {
        sessionStorage.removeItem(ROUND_STORAGE_KEY);
    } catch {
        // Penyimpanan sesi dapat dinonaktifkan di pengaturan browser.
    }
}

function isBoardCell(cell) {
    return Number.isInteger(cell?.x) && Number.isInteger(cell?.y) &&
        cell.x >= 0 && cell.x < BOARD_SIZE && cell.y >= 0 && cell.y < BOARD_SIZE;
}

function readActiveRound() {
    try {
        const round = JSON.parse(sessionStorage.getItem(ROUND_STORAGE_KEY));
        if (typeof round?.username !== "string" || !round.username.trim() ||
            !Object.hasOwn(LEVELS, round.level) || !Object.hasOwn(DIRECTIONS, round.direction) ||
            !Array.isArray(round.snake) || round.snake.length < 3 || !round.snake.every(isBoardCell) ||
            (round.food !== null && !isBoardCell(round.food)) ||
            !Number.isInteger(round.score) || round.score < 0 ||
            !Number.isFinite(round.activeMs) || round.activeMs < 0) return null;
        return round;
    } catch {
        return null;
    }
}

function restoreActiveRound() {
    const saved = readActiveRound();
    if (!saved) return;

    game.username = saved.username;
    game.level = saved.level;
    nameInput.value = saved.username;
    levelForm.elements.level.value = saved.level;
    game.round = {
        snake: saved.snake,
        direction: DIRECTIONS[saved.direction],
        nextDirection: null,
        food: saved.food,
        score: saved.score,
        eating: Boolean(saved.eating),
        timer: null,
        startedAt: 0,
        activeMs: saved.activeMs,
    };

    // Pemain menentukan kapan ular kembali bergerak setelah halaman dimuat ulang.
    showScreen("gameplay");
    drawRound();
    showPausedRound();
    protectRound();
}

function formatDuration(seconds) {
    const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
    const remainder = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${remainder}`;
}

function saveResult(result) {
    game.history.push(result);
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(game.history));
        return true;
    } catch {
        return false;
    }
}

function finishRound() {
    // Ubah status sebelum menyimpan agar ronde yang sama hanya tercatat sekali.
    if (game.phase !== "running") return;
    stopMovement();
    game.phase = "finished";
    clearActiveRound();
    playSound(gameoverSound);

    const round = game.round;
    const result = {
        username: game.username,
        score: round.score,
        level: game.level,
        snakeLength: round.snake.length,
        duration: Math.floor(round.activeMs / 1000),
        date: new Date().toLocaleDateString("sv-SE"),
    };

    const saved = saveResult(result);
    setText("result-name", result.username);
    setText("result-level", result.level);
    setText("result-score", result.score);
    setText("result-best", getBestScore());
    setText("result-duration", formatDuration(result.duration));
    setText("result-length", result.snakeLength);
    setText("save-message", saved ? "Skor tersimpan ✓" : "Penyimpanan browser tidak tersedia. Skor berlaku selama halaman terbuka.");
    showScreen("gameover", "result-title");
}

function leaderboardLabel(className, value) {
    const label = document.createElement("span");
    label.className = className;
    label.textContent = value;
    return label;
}

function createLeaderboardEntry(result, index) {
    // Tampilkan juga riwayat lama yang hanya memiliki username, skor, dan level.
    const details = [result.level];
    if (Number.isInteger(result.snakeLength)) details.push(`panjang ${result.snakeLength}`);
    if (typeof result.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(result.date)) {
        details.push(result.date.split("-").reverse().join("/"));
    }
    const duration = Number.isInteger(result.duration) ? formatDuration(result.duration) : "";

    const player = document.createElement("div");
    player.append(leaderboardLabel("entry-name", result.username), leaderboardLabel("entry-details", details.join(" · ")));

    const entry = document.createElement("li");
    entry.append(
        leaderboardLabel("rank", `${index + 1}.`),
        player,
        leaderboardLabel("entry-score", result.score),
        leaderboardLabel("entry-time", duration),
    );
    return entry;
}

function showLeaderboard() {
    // Urutkan salinan agar riwayat asli tetap dalam urutan pencatatan.
    const ranked = [...game.history].sort((first, second) => second.score - first.score);
    const rows = document.createDocumentFragment();
    ranked.forEach(function (result, index) {
        rows.append(createLeaderboardEntry(result, index));
    });
    document.getElementById("leaderboard-rows").replaceChildren(rows);
    document.getElementById("empty-leaderboard").hidden = ranked.length !== 0;
    showScreen("leaderboard", "leaderboard-title");
}

function returnHome() {
    clearActiveRound();
    game.phase = "idle";
    game.round = null;
    showWelcome();
}

document.addEventListener("keydown", function (event) {
    if (game.screen !== "gameplay") return;

    if (event.code === "Escape" && !event.repeat) {
        event.preventDefault();
        togglePause();
        return;
    }

    const direction = DIRECTIONS[ARROW_KEYS[event.code] ?? event.code];
    if (direction && game.phase === "running") {
        event.preventDefault();
        queueDirection(direction);
    }
});

for (const button of document.querySelectorAll("[data-direction]")) {
    button.addEventListener("click", function () {
        queueDirection(DIRECTIONS[button.dataset.direction]);
    });
}

pauseButton.addEventListener("click", togglePause);
document.getElementById("resume-btn").addEventListener("click", togglePause);
document.getElementById("pause-home").addEventListener("click", returnHome);
document.getElementById("result-home").addEventListener("click", returnHome);
document.getElementById("play-again").addEventListener("click", startCountdown);
document.getElementById("leaderboard-btn").addEventListener("click", showLeaderboard);
document.getElementById("leaderboard-back").addEventListener("click", function () {
    showScreen("gameover", "leaderboard-btn");
});

// Sebagian browser di HP melewati beforeunload. Simpan juga saat tab disembunyikan.
document.addEventListener("visibilitychange", function () {
    if (document.hidden) saveActiveRound();
});
window.addEventListener("pagehide", saveActiveRound);
restoreActiveRound();
