/**
 * ArcadeX - Universal In-Game Navigation & HUD
 * Injects a floating retro arcade HUD on any game page for easy navigation back to ArcadeX.
 */
(function () {
    // Prevent duplicate injection
    if (document.getElementById('arcadex-hud-root')) return;

    // Load FontAwesome if not already present
    if (!document.querySelector('link[href*="font-awesome"]')) {
        const fa = document.createElement('link');
        fa.rel = 'stylesheet';
        fa.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
        document.head.appendChild(fa);
    }

    // Determine correct relative path to hub
    // If inside /games/, it's ../index.html. Otherwise index.html
    const isInsideGamesDir = window.location.pathname.includes('/games/') || 
                             window.location.pathname.endsWith('/games') ||
                             document.currentScript?.src?.includes('/games/');
    const hubHref = isInsideGamesDir ? '../index.html' : 'index.html';

    // Create HUD container
    const hudContainer = document.createElement('div');
    hudContainer.id = 'arcadex-hud-root';
    hudContainer.innerHTML = `
        <a href="${hubHref}" class="arcadex-hud-pill" title="Return to ArcadeX Hub">
            <i class="fas fa-arrow-left"></i>
            <span>Arcade Hub</span>
        </a>
        <button type="button" class="arcadex-hud-btn" id="hud-fullscreen-btn" title="Toggle Fullscreen">
            <i class="fas fa-expand"></i>
        </button>
        <button type="button" class="arcadex-hud-btn" id="hud-restart-btn" title="Restart Game">
            <i class="fas fa-rotate-right"></i>
        </button>
    `;

    // Wait for DOM to be ready before appending
    function initHUD() {
        if (!document.body) {
            document.addEventListener('DOMContentLoaded', initHUD);
            return;
        }
        document.body.appendChild(hudContainer);

        // Fullscreen toggle logic
        const fsBtn = document.getElementById('hud-fullscreen-btn');
        if (fsBtn) {
            fsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen?.().catch(() => {});
                    fsBtn.innerHTML = '<i class="fas fa-compress"></i>';
                } else {
                    document.exitFullscreen?.().catch(() => {});
                    fsBtn.innerHTML = '<i class="fas fa-expand"></i>';
                }
            });
        }

        // Restart button logic
        const restartBtn = document.getElementById('hud-restart-btn');
        if (restartBtn) {
            restartBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.location.reload();
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHUD);
    } else {
        initHUD();
    }
})();
