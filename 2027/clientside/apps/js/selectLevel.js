const levelForm = document.getElementById("level-form");

// Radio button membuat browser menangani pilihan tunggal dan navigasi keyboard.
levelForm.addEventListener("submit", function (event) {
    event.preventDefault();
    game.level = levelForm.elements.level.value;
    startCountdown();
});

document.getElementById("difficulty-back").addEventListener("click", function () {
    showWelcome();
});
