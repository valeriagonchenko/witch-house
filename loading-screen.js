
(function () {
    function initLoadingScreen() {
        const screen = document.getElementById("witch-loading-screen");
        const button = document.getElementById("witch-loading-start");

        if (!screen || !button) return;

        document.body.classList.add("witch-loading-open");

        function startGame() {
            screen.classList.add("is-leaving");
            document.body.classList.remove("witch-loading-open");

            setTimeout(function () {
                screen.remove();
            }, 750);
        }

        button.addEventListener("click", startGame);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initLoadingScreen, {
            once: true
        });
    } else {
        initLoadingScreen();
    }
})();
