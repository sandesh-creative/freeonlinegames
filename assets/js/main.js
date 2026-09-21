/**
 * ArcadeX - Main Portal Interactive Logic
 * Features: Instant search, category filters, sound effects, keyboard shortcuts
 */

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('game-search');
    const categoryButtons = document.querySelectorAll('.cat-btn');
    const gameCards = document.querySelectorAll('.game-card');
    const gamesCount = document.getElementById('games-count');
    const emptyState = document.getElementById('empty-state');

    let currentCategory = 'all';
    let searchQuery = '';

    // --- Audio Feedback (Web Audio API) ---
    let audioCtx = null;
    function playBeep(frequency = 520, duration = 0.06, type = 'sine') {
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {
            // Silently handle if audio blocked
        }
    }

    // --- Filter Games Function ---
    function filterGames() {
        let visibleCount = 0;
        const totalCards = gameCards.length;

        gameCards.forEach(card => {
            const title = (card.querySelector('h3')?.textContent || '').toLowerCase();
            const desc = (card.querySelector('.game-desc')?.textContent || '').toLowerCase();
            const category = (card.getAttribute('data-category') || '').toLowerCase();
            const tags = (card.getAttribute('data-tags') || '').toLowerCase();

            const matchesCategory = currentCategory === 'all' || category.includes(currentCategory);
            const matchesSearch = !searchQuery || 
                                  title.includes(searchQuery) || 
                                  desc.includes(searchQuery) || 
                                  category.includes(searchQuery) || 
                                  tags.includes(searchQuery);

            if (matchesCategory && matchesSearch) {
                card.style.display = 'flex';
                visibleCount++;
            } else {
                card.style.display = 'none';
            }
        });

        // Update games count display
        if (gamesCount) {
            gamesCount.textContent = `Showing ${visibleCount} of ${totalCards} games`;
        }

        // Toggle empty state
        if (emptyState) {
            emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
        }
    }

    // --- Search Input Listener ---
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.trim().toLowerCase();
            filterGames();
        });

        // Keyboard shortcut: Press "/" to focus search
        document.addEventListener('keydown', (e) => {
            if (e.key === '/' && document.activeElement !== searchInput) {
                e.preventDefault();
                searchInput.focus();
                searchInput.select();
            }
        });
    }

    // --- Category Button Listeners ---
    categoryButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            currentCategory = (btn.getAttribute('data-category') || 'all').toLowerCase();
            playBeep(640, 0.08, 'triangle');
            filterGames();
        });
    });

    // Add subtle hover sound to game cards
    gameCards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            playBeep(440, 0.04, 'sine');
        });
    });

    // Initial filter execution
    filterGames();
});
