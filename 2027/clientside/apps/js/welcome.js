"use strict";

const app = document.getElementById("app");
const nameInput = document.getElementById("name-input");
const nameError = document.getElementById("name-error");

const LEVELS = { Easy: 180, Medium: 130, Hard: 90 };
const STORAGE_KEY = "garden-snake.history";

// Keempat script klasik berbagi satu state. Isi round diganti setiap kali mulai.
const game = {
    screen: "welcome",
    phase: "idle",
    username: "",
    level: "Medium",
    round: null,
    history: readHistory(),
};

function readHistory() {
    try {
        const entries = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
        if (!Array.isArray(entries)) return [];

        return entries.filter((entry) =>
            typeof entry?.username === "string" &&
            Number.isFinite(entry.score) &&
            Object.hasOwn(LEVELS, entry.level)
        );
    } catch {
        // Game tetap bisa dibuka jika storage diblokir atau datanya rusak.
        return [];
    }
}

function getBestScore() {
    // Best Score berasal dari data yang sama dengan leaderboard.
    return game.history.reduce((best, entry) => Math.max(best, entry.score), 0);
}

function showScreen(name, focusId) {
    game.screen = name;
    const gameOverlay = name === "gameover" || name === "leaderboard";
    const backgroundScreen = gameOverlay ? "gameplay" : "welcome";
    const hasBackdrop = gameOverlay || name === "instruction";

    // Layar asal tetap terlihat di belakang overlay, tanpa menerima interaksi.
    for (const screen of app.querySelectorAll(":scope > section")) {
        const active = screen.id === `${name}-screen`;
        const behindOverlay = hasBackdrop && screen.id === `${backgroundScreen}-screen`;
        screen.hidden = !active && !behindOverlay;
        screen.inert = !active;
    }
    app.dataset.mode = name === "gameplay" || gameOverlay ? "game" : "menu";
    document.getElementById(focusId)?.focus({ preventScroll: true });
}

function showWelcome(focusId = "name-input") {
    document.getElementById("welcome-best").textContent = getBestScore();
    showScreen("welcome", focusId);
}

function clearNameError() {
    nameInput.removeAttribute("aria-invalid");
    nameError.hidden = true;
}

document.getElementById("welcome-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const username = nameInput.value.trim();

    if (!username) {
        nameInput.setAttribute("aria-invalid", "true");
        nameError.textContent = "Masukkan nama pemain terlebih dahulu.";
        nameError.hidden = false;
        nameInput.focus();
        return;
    }

    game.username = username;
    nameInput.value = username;
    clearNameError();
    showScreen("difficulty", "difficulty-title");
});

nameInput.addEventListener("input", clearNameError);
document.getElementById("instruction-btn").addEventListener("click", function () {
    showScreen("instruction", "instruction-title");
});
for (const id of ["instruction-close", "instruction-back"]) {
    document.getElementById(id).addEventListener("click", function () {
        showWelcome("instruction-btn");
    });
}

showWelcome("game-title");
