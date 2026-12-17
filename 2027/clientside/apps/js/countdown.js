const countdown = document.getElementById("countdown");
const countdownValue = document.getElementById("countdown-value");

function startCountdown() {
    resetRound();
    game.phase = "countdown";
    protectRound();
    showScreen("gameplay");
    countdown.hidden = false;

    // Tampilkan 3, 2, 1 masing-masing selama satu detik, lalu GO sebentar.
    showCountdownNumber(3);
}

function showCountdownNumber(number) {
    if (number > 0) {
        countdownValue.textContent = number;
        window.setTimeout(function () {
            showCountdownNumber(number - 1);
        }, 1000);
        return;
    }

    countdownValue.textContent = "GO";
    window.setTimeout(function () {
        countdown.hidden = true;
        startMovement();
        document.getElementById("player-name").focus({ preventScroll: true });
    }, 320);
}
