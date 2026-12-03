/* ============================================================
 * AIRPORT RUNWAY - Main Game Logic
 * ============================================================
 *
 * This file implements the complete game: UI management,
 * game loop, plane animations, sound effects, and the
 * Learn DSA interactive demo.
 *
 * The actual priority queue uses the MinHeap class from heap.js,
 * which mirrors the C implementation in c/priority_queue.c.
 *
 * ============================================================ */

/* ==================== CONFIGURATION ==================== */

const DIFFICULTY_CONFIG = {
    easy: {
        fuelDecreaseRate: 0.12,       // % per second
        emergencyChance: 0.10,        // 10% chance
        arrivalMin: 7000,             // ms between arrivals
        arrivalMax: 12000,
        maxPlanes: 6,
        startFuelMin: 50,
        startFuelMax: 100,
        pointsCorrect: 100,
        pointsEmergencyBonus: 50,
    },
    medium: {
        fuelDecreaseRate: 0.30,
        emergencyChance: 0.20,
        arrivalMin: 4500,
        arrivalMax: 8000,
        maxPlanes: 8,
        startFuelMin: 30,
        startFuelMax: 95,
        pointsCorrect: 150,
        pointsEmergencyBonus: 75,
    },
    hard: {
        fuelDecreaseRate: 0.55,
        emergencyChance: 0.35,
        arrivalMin: 2500,
        arrivalMax: 5000,
        maxPlanes: 10,
        startFuelMin: 15,
        startFuelMax: 85,
        pointsCorrect: 200,
        pointsEmergencyBonus: 100,
    }
};

const PLANE_COLORS = [
    { body: '#e74c3c', dark: '#c0392b', name: 'Red' },
    { body: '#2ecc71', dark: '#219a52', name: 'Green' },
    { body: '#9b59b6', dark: '#7d3c98', name: 'Purple' },
    { body: '#f39c12', dark: '#d68910', name: 'Orange' },
    { body: '#3498db', dark: '#2176ad', name: 'Blue' },
    { body: '#e91e63', dark: '#c2185b', name: 'Pink' },
    { body: '#00bcd4', dark: '#00838f', name: 'Cyan' },
    { body: '#ff5722', dark: '#d84315', name: 'Deep Orange' },
];

/* ==================== SVG PLANE GENERATOR ==================== */

function createPlaneSVG(bodyColor, darkColor) {
    return `<svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="42" cy="25" rx="30" ry="11" fill="${bodyColor}"/>
        <ellipse cx="14" cy="25" rx="9" ry="9" fill="${bodyColor}"/>
        <rect x="42" y="9" width="22" height="10" rx="4" fill="${darkColor}" opacity="0.8"/>
        <rect x="42" y="31" width="22" height="10" rx="4" fill="${darkColor}" opacity="0.8"/>
        <polygon points="68,20 82,8 82,20" fill="${darkColor}" opacity="0.85"/>
        <polygon points="68,30 82,42 82,30" fill="${darkColor}" opacity="0.85"/>
        <circle cx="26" cy="22" r="3" fill="white" opacity="0.9"/>
        <circle cx="35" cy="22" r="3" fill="white" opacity="0.9"/>
        <circle cx="44" cy="22" r="3" fill="white" opacity="0.9"/>
        <circle cx="53" cy="22" r="3" fill="white" opacity="0.9"/>
        <ellipse cx="10" cy="25" rx="6" ry="6" fill="#87CEEB" stroke="${darkColor}" stroke-width="1"/>
        <ellipse cx="9" cy="24" rx="3" ry="3" fill="rgba(255,255,255,0.4)"/>
    </svg>`;
}

/* ==================== SOUND MANAGER ==================== */

class SoundManager {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    _tone(freq, dur, type, gain) {
        if (!this.enabled || !this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = type || 'sine';
            osc.frequency.value = freq;
            g.gain.value = gain || 0.15;
            g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
            osc.connect(g).connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + dur);
        } catch (e) { /* ignore audio errors */ }
    }

    playSelect() { this._tone(880, 0.08, 'sine', 0.1); }

    playLanding() {
        this._tone(523, 0.12, 'sine', 0.15);
        setTimeout(() => this._tone(659, 0.12, 'sine', 0.15), 100);
        setTimeout(() => this._tone(784, 0.25, 'sine', 0.18), 200);
    }

    playCrash() {
        this._tone(180, 0.3, 'sawtooth', 0.2);
        setTimeout(() => this._tone(100, 0.4, 'square', 0.12), 50);
    }

    playArrival() {
        this._tone(440, 0.1, 'sine', 0.08);
        setTimeout(() => this._tone(587, 0.15, 'sine', 0.1), 80);
    }

    playGameOver() {
        this._tone(392, 0.3, 'sine', 0.15);
        setTimeout(() => this._tone(330, 0.3, 'sine', 0.15), 300);
        setTimeout(() => this._tone(262, 0.6, 'sine', 0.2), 600);
    }

    playWarning() { this._tone(600, 0.08, 'square', 0.06); }
}

/* ==================== MAIN GAME CLASS ==================== */

class Game {
    constructor() {
        this.state = 'menu';
        this.heap = new MinHeap();
        this.planes = new Map();         // flightId → plane visual data
        this.selectedPlaneId = null;
        this.score = 0;
        this.lives = 3;
        this.landings = 0;
        this.crashes = 0;
        this.difficulty = 'medium';
        this.gameTime = 0;
        this.flightCounter = 100;
        this.arrivalCounter = 0;
        this.lastTimestamp = 0;
        this.arrivalTimeoutId = null;
        this.animFrameId = null;
        this.landingInProgress = false;
        this.notifTimeoutId = null;
        this.warningInterval = null;
        this.colorIndex = 0;

        this.sound = new SoundManager();
        this.cacheElements();
        this.bindEvents();
        this.initLearnDSA();
    }

    /* ---------- DOM Caching ---------- */

    cacheElements() {
        this.screens = {
            menu: document.getElementById('menu-screen'),
            game: document.getElementById('game-screen'),
            gameover: document.getElementById('gameover-screen'),
            learn: document.getElementById('learn-screen'),
        };
        this.planesContainer = document.getElementById('planes-container');
        this.pqList          = document.getElementById('pq-list');
        this.heapArrayDisp   = document.getElementById('heap-array-display');
        this.scoreEl         = document.getElementById('score');
        this.livesEl         = document.getElementById('lives');
        this.landingsEl      = document.getElementById('landings-count');
        this.crashesEl       = document.getElementById('crashes-count');
        this.waitingEl       = document.getElementById('waiting-count');
        this.timerEl         = document.getElementById('timer');
        this.landBtn         = document.getElementById('btn-land');
        this.selectedInfoEl  = document.getElementById('selected-info');
        this.diffBtn         = document.getElementById('btn-difficulty');
        this.soundBtnMenu    = document.getElementById('btn-sound-menu');
        this.soundBtnGame    = document.getElementById('btn-sound-game');
        this.pauseOverlay    = document.getElementById('pause-overlay');
        this.landingZone     = document.getElementById('landing-zone');
        this.notifEl         = document.getElementById('notification');
        this.skyEl           = document.getElementById('sky');
        // Game over
        this.goScore    = document.getElementById('go-score');
        this.goLandings = document.getElementById('go-landings');
        this.goCrashes  = document.getElementById('go-crashes');
        this.goTotal    = document.getElementById('go-total');
        this.goAccuracy = document.getElementById('go-accuracy');
        this.goRating   = document.getElementById('go-rating');
    }

    /* ---------- Event Binding ---------- */

    bindEvents() {
        const $ = id => document.getElementById(id);

        // Menu
        $('btn-start').addEventListener('click', () => { this.sound.init(); this.start(); });
        this.diffBtn.addEventListener('click', () => this.cycleDifficulty());
        $('btn-learn').addEventListener('click', () => this.showScreen('learn'));
        this.soundBtnMenu.addEventListener('click', () => this.toggleSound());

        // Game header
        $('btn-home').addEventListener('click', () => this.goHome());
        $('btn-pause').addEventListener('click', () => this.pause());
        this.soundBtnGame.addEventListener('click', () => this.toggleSound());

        // Pause overlay
        $('btn-resume').addEventListener('click', () => this.resume());
        $('btn-restart').addEventListener('click', () => { this.resume(); this.start(); });
        $('btn-quit').addEventListener('click', () => { this.resume(); this.goHome(); });

        // Land
        this.landBtn.addEventListener('click', () => this.landPlane());

        // Game over
        $('btn-play-again').addEventListener('click', () => this.start());
        $('btn-main-menu').addEventListener('click', () => this.goHome());

        // Learn
        $('btn-back-menu').addEventListener('click', () => this.showScreen('menu'));
    }

    /* ---------- Screen Management ---------- */

    showScreen(name) {
        Object.values(this.screens).forEach(s => s.classList.remove('active'));
        if (this.screens[name]) this.screens[name].classList.add('active');
        this.state = name === 'game' ? 'playing' : name;
    }

    /* ---------- Sound Toggle ---------- */

    toggleSound() {
        const on = this.sound.toggle();
        const label = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
        this.soundBtnMenu.textContent = label;
        this.soundBtnGame.textContent = on ? '🔊' : '🔇';
    }

    /* ---------- Difficulty ---------- */

    cycleDifficulty() {
        const levels = ['easy', 'medium', 'hard'];
        const idx = levels.indexOf(this.difficulty);
        this.difficulty = levels[(idx + 1) % levels.length];
        const names = { easy: 'Easy 🟢', medium: 'Medium 🟡', hard: 'Hard 🔴' };
        this.diffBtn.textContent = '📊 Difficulty: ' + names[this.difficulty];
    }

    /* ---------- Notifications ---------- */

    showNotification(msg, type, duration) {
        clearTimeout(this.notifTimeoutId);
        this.notifEl.textContent = msg;
        this.notifEl.className = 'notification ' + (type || 'info');
        this.notifTimeoutId = setTimeout(() => {
            this.notifEl.classList.add('hidden');
        }, duration || 2500);
    }

    /* ---------- Game Lifecycle ---------- */

    start() {
        this.sound.init();

        // Reset state
        this.heap.clear();
        this.planes.forEach((p) => { if (p.element) p.element.remove(); });
        this.planes.clear();
        this.selectedPlaneId = null;
        this.score = 0;
        this.lives = 3;
        this.landings = 0;
        this.crashes = 0;
        this.gameTime = 0;
        this.flightCounter = 100;
        this.arrivalCounter = 0;
        this.landingInProgress = false;
        this.colorIndex = 0;

        // Clear timers
        clearTimeout(this.arrivalTimeoutId);
        cancelAnimationFrame(this.animFrameId);
        clearInterval(this.warningInterval);

        // Clear UI
        this.planesContainer.innerHTML = '';
        this.landBtn.disabled = true;
        this.selectedInfoEl.textContent = 'Click a plane to select it';
        this.selectedInfoEl.classList.remove('has-selection');
        this.pauseOverlay.classList.add('hidden');
        this.landingZone.classList.add('hidden');

        // Show game screen
        this.showScreen('game');
        this.state = 'playing';

        // Get sky dimensions
        const rect = this.skyEl.getBoundingClientRect();
        this.skyW = rect.width;
        this.skyH = rect.height;

        // Add initial planes
        this.addPlane();
        setTimeout(() => this.addPlane(), 800);
        setTimeout(() => this.addPlane(), 1600);

        // Start game loop
        this.lastTimestamp = performance.now();
        this.animFrameId = requestAnimationFrame(t => this.gameLoop(t));

        // Start arrivals
        this.scheduleNextArrival();

        // Warning sound interval
        this.warningInterval = setInterval(() => this._checkFuelWarnings(), 3000);

        this.updateUI();
    }

    pause() {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        this.pauseOverlay.classList.remove('hidden');
        clearTimeout(this.arrivalTimeoutId);
        cancelAnimationFrame(this.animFrameId);
    }

    resume() {
        if (this.state !== 'paused') return;
        this.state = 'playing';
        this.pauseOverlay.classList.add('hidden');
        this.lastTimestamp = performance.now();
        this.animFrameId = requestAnimationFrame(t => this.gameLoop(t));
        this.scheduleNextArrival();
    }

    goHome() {
        this.state = 'menu';
        clearTimeout(this.arrivalTimeoutId);
        cancelAnimationFrame(this.animFrameId);
        clearInterval(this.warningInterval);
        this.showScreen('menu');
    }

    gameOver() {
        this.state = 'gameover';
        clearTimeout(this.arrivalTimeoutId);
        cancelAnimationFrame(this.animFrameId);
        clearInterval(this.warningInterval);

        this.sound.playGameOver();

        // Calculate stats
        const total = this.landings + this.crashes;
        const accuracy = total > 0 ? Math.round((this.landings / total) * 100) : 0;
        const rating = this._getRating(accuracy);

        this.goScore.textContent    = this.score;
        this.goLandings.textContent = this.landings;
        this.goCrashes.textContent  = this.crashes;
        this.goTotal.textContent    = total;
        this.goAccuracy.textContent = accuracy + '%';
        this.goRating.textContent   = rating;

        this.showScreen('gameover');
    }

    _getRating(accuracy) {
        if (accuracy >= 90) return '⭐⭐⭐ Excellent!';
        if (accuracy >= 75) return '⭐⭐ Great!';
        if (accuracy >= 50) return '⭐ Good';
        if (accuracy >= 25) return '🔸 Needs Practice';
        return '🔻 Keep Trying!';
    }

    /* ---------- Plane Management ---------- */

    addPlane() {
        if (this.state !== 'playing') return;
        const config = DIFFICULTY_CONFIG[this.difficulty];
        if (this.planes.size >= config.maxPlanes) return;

        const id = ++this.flightCounter;
        const fuel = this._randInt(config.startFuelMin, config.startFuelMax);
        const isEmergency = Math.random() < config.emergencyChance;
        const arrivalTime = ++this.arrivalCounter;
        const color = PLANE_COLORS[this.colorIndex % PLANE_COLORS.length];
        this.colorIndex++;

        // Insert into heap
        this.heap.insert({
            flightId: id,
            fuelLevel: fuel,
            isEmergency: isEmergency,
            arrivalTime: arrivalTime,
        });

        // Orbital params
        const margin = 70;
        const orbitCx = this._randInt(margin, Math.max(margin + 1, this.skyW - margin));
        const orbitCy = this._randInt(40, Math.max(41, this.skyH - 80));
        const orbitRx = this._randInt(20, 55);
        const orbitRy = this._randInt(10, 25);
        const speed = this._randFloat(0.4, 1.2) * (Math.random() < 0.5 ? 1 : -1);
        const angle = this._randFloat(0, Math.PI * 2);

        const planeData = {
            flightId: id,
            fuelLevel: fuel,
            isEmergency: isEmergency,
            arrivalTime: arrivalTime,
            color: color,
            orbit: { cx: orbitCx, cy: orbitCy, rx: orbitRx, ry: orbitRy, speed, angle },
            element: null,
        };

        // Create DOM element
        const wrapper = document.createElement('div');
        wrapper.className = 'plane-wrapper arriving' + (isEmergency ? ' emergency-plane' : '');
        wrapper.id = 'plane-' + id;
        wrapper.innerHTML =
            (isEmergency ? '<div class="emergency-label">🚨 EMERGENCY!</div>' : '') +
            '<div class="plane-id">A' + id + '</div>' +
            '<div class="plane-visual">' + createPlaneSVG(color.body, color.dark) + '</div>' +
            '<div class="fuel-bar-container">' +
                '<div class="fuel-bar" id="fuel-' + id + '" style="width:' + fuel + '%;background:' + this._fuelColor(fuel) + ';"></div>' +
                '<span class="fuel-text">' + Math.round(fuel) + '%</span>' +
            '</div>';

        wrapper.addEventListener('click', () => this.selectPlane(id));
        setTimeout(() => wrapper.classList.remove('arriving'), 600);

        this.planesContainer.appendChild(wrapper);
        planeData.element = wrapper;
        this.planes.set(id, planeData);

        this.sound.playArrival();
        this.showNotification('✈️ Flight A' + id + ' arriving!' + (isEmergency ? ' 🚨 EMERGENCY!' : ''), isEmergency ? 'warning' : 'info', 2000);
    }

    selectPlane(id) {
        if (this.state !== 'playing' || this.landingInProgress) return;
        const plane = this.planes.get(id);
        if (!plane) return;

        this.sound.playSelect();

        // Deselect previous
        if (this.selectedPlaneId !== null) {
            const prev = this.planes.get(this.selectedPlaneId);
            if (prev && prev.element) prev.element.classList.remove('selected');
        }

        // Select new
        this.selectedPlaneId = id;
        plane.element.classList.add('selected');
        this.landBtn.disabled = false;
        this.selectedInfoEl.textContent = '✈️ Selected: Flight A' + id + (plane.isEmergency ? ' 🚨' : '') + ' (' + Math.round(plane.fuelLevel) + '% fuel)';
        this.selectedInfoEl.classList.add('has-selection');

        this.updatePriorityQueuePanel();
    }

    deselectPlane() {
        if (this.selectedPlaneId !== null) {
            const p = this.planes.get(this.selectedPlaneId);
            if (p && p.element) p.element.classList.remove('selected');
        }
        this.selectedPlaneId = null;
        this.landBtn.disabled = true;
        this.selectedInfoEl.textContent = 'Click a plane to select it';
        this.selectedInfoEl.classList.remove('has-selection');
    }

    landPlane() {
        if (this.state !== 'playing' || this.landingInProgress) return;
        if (this.selectedPlaneId === null) return;
        if (this.heap.isEmpty()) return;

        this.landingInProgress = true;
        const selectedId = this.selectedPlaneId;

        // Get the correct answer from the heap
        const correctPlane = this.heap.peekMin();

        if (correctPlane && correctPlane.flightId === selectedId) {
            /* ========= CORRECT LANDING ========= */
            this.heap.extractMin();
            const config = DIFFICULTY_CONFIG[this.difficulty];
            const planeData = this.planes.get(selectedId);
            let points = config.pointsCorrect;
            if (planeData && planeData.isEmergency) points += config.pointsEmergencyBonus;
            this.score += points;
            this.landings++;

            this.sound.playLanding();
            this.showNotification('✅ Correct! Flight A' + selectedId + ' landed safely! (+' + points + ' pts)', 'success', 3000);
            this._animateLanding(selectedId);
        } else {
            /* ========= WRONG LANDING ========= */
            // Remove the SELECTED (wrong) plane from the heap — it crashes
            this.heap.remove(selectedId);
            this.lives--;
            this.crashes++;

            this.sound.playCrash();
            this.showNotification('❌ Wrong! A' + selectedId + ' crashed! Correct was A' + (correctPlane ? correctPlane.flightId : '?') + '. (-1 life)', 'error', 3500);
            this._animateCrash(selectedId);
        }

        this.deselectPlane();

        // Check game over after animation
        setTimeout(() => {
            this.landingInProgress = false;
            if (this.lives <= 0) {
                this.gameOver();
            }
        }, 1300);
    }

    _animateLanding(id) {
        const p = this.planes.get(id);
        if (!p || !p.element) return;
        const el = p.element;

        // Animate to runway
        this.landingZone.classList.remove('hidden');
        el.classList.add('landing-anim');
        const runwayY = this.skyH - 20;
        const runwayX = this.skyW / 2 - 40;
        el.style.left = runwayX + 'px';
        el.style.top = runwayY + 'px';

        setTimeout(() => {
            el.classList.add('landed');
            this.landingZone.classList.add('hidden');
            setTimeout(() => this._removePlaneVisual(id), 500);
        }, 1200);
    }

    _animateCrash(id) {
        const p = this.planes.get(id);
        if (!p || !p.element) return;
        p.element.classList.add('crashing');
        setTimeout(() => this._removePlaneVisual(id), 900);
    }

    _removePlaneVisual(id) {
        const p = this.planes.get(id);
        if (p && p.element) {
            p.element.remove();
        }
        this.planes.delete(id);
    }

    crashPlane(id) {
        // Automatic crash (fuel = 0)
        this.heap.remove(id);
        this.lives--;
        this.crashes++;

        if (id === this.selectedPlaneId) {
            this.deselectPlane();
        }

        this.sound.playCrash();
        this.showNotification('💥 Flight A' + id + ' ran out of fuel and crashed! (-1 life)', 'error', 3000);
        this._animateCrash(id);

        setTimeout(() => {
            if (this.lives <= 0 && this.state === 'playing') {
                this.gameOver();
            }
        }, 1000);
    }

    /* ---------- Game Loop ---------- */

    gameLoop(timestamp) {
        if (this.state !== 'playing') return;

        let dt = (timestamp - this.lastTimestamp) / 1000;
        this.lastTimestamp = timestamp;
        dt = Math.min(dt, 0.1); // cap

        this.gameTime += dt;
        this.updateFuel(dt);
        this.updatePlanePositions(dt);
        this.checkAutoCrashes();
        this.updateUI();

        this.animFrameId = requestAnimationFrame(t => this.gameLoop(t));
    }

    updateFuel(dt) {
        const rate = DIFFICULTY_CONFIG[this.difficulty].fuelDecreaseRate;
        for (const [id, plane] of this.planes) {
            if (plane.element.classList.contains('crashing') ||
                plane.element.classList.contains('landing-anim')) continue;

            plane.fuelLevel = Math.max(0, plane.fuelLevel - rate * dt);
            this.heap.updateFuel(id, plane.fuelLevel);

            // Update visual fuel bar
            const bar = document.getElementById('fuel-' + id);
            const text = plane.element.querySelector('.fuel-text');
            if (bar) {
                bar.style.width = plane.fuelLevel + '%';
                bar.style.backgroundColor = this._fuelColor(plane.fuelLevel);
            }
            if (text) {
                text.textContent = Math.round(plane.fuelLevel) + '%';
            }
        }
    }

    updatePlanePositions(dt) {
        for (const [id, plane] of this.planes) {
            if (plane.element.classList.contains('crashing') ||
                plane.element.classList.contains('landing-anim') ||
                plane.element.classList.contains('landed')) continue;

            const o = plane.orbit;
            o.angle += o.speed * dt;

            const x = o.cx + o.rx * Math.cos(o.angle);
            const y = o.cy + o.ry * Math.sin(o.angle * 0.7);

            // Clamp within sky bounds
            const cx = Math.max(5, Math.min(this.skyW - 90, x));
            const cy = Math.max(5, Math.min(this.skyH - 70, y));

            plane.element.style.left = cx + 'px';
            plane.element.style.top = cy + 'px';

            // Flip plane based on direction
            const facingRight = Math.sin(o.angle) * o.speed > 0;
            const svg = plane.element.querySelector('.plane-visual');
            if (svg) svg.style.transform = facingRight ? '' : 'scaleX(-1)';
        }
    }

    checkAutoCrashes() {
        const toCrash = [];
        for (const [id, plane] of this.planes) {
            if (plane.fuelLevel <= 0 &&
                !plane.element.classList.contains('crashing') &&
                !plane.element.classList.contains('landing-anim')) {
                toCrash.push(id);
            }
        }
        toCrash.forEach(id => this.crashPlane(id));
    }

    _checkFuelWarnings() {
        if (this.state !== 'playing') return;
        for (const [id, plane] of this.planes) {
            if (plane.fuelLevel > 0 && plane.fuelLevel <= 15) {
                this.sound.playWarning();
                break; // one warning per check
            }
        }
    }

    /* ---------- Arrival Scheduling ---------- */

    scheduleNextArrival() {
        const config = DIFFICULTY_CONFIG[this.difficulty];
        const delay = this._randInt(config.arrivalMin, config.arrivalMax);
        this.arrivalTimeoutId = setTimeout(() => {
            if (this.state === 'playing') {
                this.addPlane();
                this.scheduleNextArrival();
            }
        }, delay);
    }

    /* ---------- UI Updates ---------- */

    updateUI() {
        this.updateStats();
        this.updatePriorityQueuePanel();
        this.updateHeapArrayDisplay();
    }

    updateStats() {
        this.scoreEl.textContent = this.score;
        this.livesEl.textContent = '❤️'.repeat(Math.max(0, this.lives));
        this.landingsEl.textContent = this.landings;
        this.crashesEl.textContent = this.crashes;
        this.waitingEl.textContent = this.heap.getSize();
        this.timerEl.textContent = this._formatTime(this.gameTime);
    }

    updatePriorityQueuePanel() {
        const sorted = this.heap.getSorted();
        if (sorted.length === 0) {
            this.pqList.innerHTML = '<div class="pq-empty">No planes in queue</div>';
            return;
        }
        let html = '';
        sorted.forEach((plane, i) => {
            const isSelected = plane.flightId === this.selectedPlaneId;
            const fc = this._fuelColor(plane.fuelLevel);
            const fuel = Math.round(plane.fuelLevel);
            html += '<div class="pq-item' + (plane.isEmergency ? ' emergency' : '') + (isSelected ? ' selected-pq' : '') + '">' +
                '<span class="pq-rank">' + (i + 1) + '</span>' +
                '<span class="pq-id">A' + plane.flightId + '</span>' +
                '<span class="pq-status">' + (plane.isEmergency ? '🚨' : '✈️') + '</span>' +
                '<div class="pq-fuel-mini"><div class="pq-fuel-fill" style="width:' + fuel + '%;background:' + fc + ';"></div>' +
                '<span class="pq-fuel-text">' + fuel + '%</span></div>' +
            '</div>';
        });
        this.pqList.innerHTML = html;
    }

    updateHeapArrayDisplay() {
        const arr = this.heap.getArray();
        if (arr.length === 0) {
            this.heapArrayDisp.innerHTML = '<span style="color:#999;font-size:11px;">Empty</span>';
            return;
        }
        let html = '';
        arr.forEach(p => {
            html += '<div class="heap-arr-cell' + (p.isEmergency ? ' emergency' : '') + '">' +
                '<span class="cell-id">A' + p.flightId + '</span>' +
                '<span class="cell-fuel">' + Math.round(p.fuelLevel) + '%</span>' +
            '</div>';
        });
        this.heapArrayDisp.innerHTML = html;
    }

    /* ---------- Helpers ---------- */

    _fuelColor(level) {
        if (level >= 60) return '#4CAF50';
        if (level >= 26) return '#FF9800';
        return '#f44336';
    }

    _randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
    _randFloat(min, max) { return Math.random() * (max - min) + min; }

    _formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    /* ---------- Learn DSA ---------- */

    initLearnDSA() {
        // Tab switching
        const tabs = document.querySelectorAll('.learn-tabs .tab');
        const panels = document.querySelectorAll('.tab-panel');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                panels.forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                const target = document.getElementById('tab-' + tab.dataset.tab);
                if (target) target.classList.add('active');
            });
        });

        // Interactive Demo
        this.demo = new HeapDemo();
    }
}

/* ==================== HEAP DEMO (Learn DSA) ==================== */

class HeapDemo {
    constructor() {
        this.heap = new MinHeap();
        this.counter = 200;
        this.logEntries = [];

        this.treeContainer = document.getElementById('heap-tree-viz');
        this.arrayContainer = document.getElementById('demo-array-viz');
        this.infoEl = document.getElementById('demo-info');
        this.logEl = document.getElementById('demo-log-content');

        this.bindEvents();
    }

    bindEvents() {
        const $ = id => document.getElementById(id);
        $('demo-add').addEventListener('click', () => this.addPlane());
        $('demo-extract').addEventListener('click', () => this.extractMin());
        $('demo-reset').addEventListener('click', () => this.reset());
    }

    addPlane() {
        const fuelInput = document.getElementById('demo-fuel');
        const emergencyInput = document.getElementById('demo-emergency');
        const fuel = parseInt(fuelInput.value) || 50;
        const isEmergency = emergencyInput.checked;

        if (this.heap.getSize() >= MAX_HEAP_SIZE) {
            this.showInfo('Heap is full! Max capacity: ' + MAX_HEAP_SIZE, 'error-msg');
            return;
        }

        this.counter++;
        const plane = {
            flightId: this.counter,
            fuelLevel: Math.max(1, Math.min(100, fuel)),
            isEmergency: isEmergency,
            arrivalTime: this.counter,
        };

        this.heap.insert(plane);
        this.log('INSERT Flight A' + plane.flightId + ' (Fuel: ' + plane.fuelLevel + '%, ' + (isEmergency ? 'EMERGENCY' : 'Normal') + ')', 'insert');
        this.showInfo('✅ Inserted A' + plane.flightId + ' — Heap size: ' + this.heap.getSize(), 'insert-msg');
        this.updateVisualization();
    }

    extractMin() {
        if (this.heap.isEmpty()) {
            this.showInfo('Heap is empty! Nothing to extract.', 'error-msg');
            return;
        }
        const min = this.heap.extractMin();
        this.log('EXTRACT A' + min.flightId + ' (Fuel: ' + min.fuelLevel + '%, ' + (min.isEmergency ? 'EMERGENCY' : 'Normal') + ') — Highest priority!', 'extract');
        this.showInfo('⬆ Extracted A' + min.flightId + ' — Heap size: ' + this.heap.getSize(), 'extract-msg');
        this.updateVisualization();
    }

    reset() {
        this.heap.clear();
        this.counter = 200;
        this.logEntries = [];
        this.showInfo('', '');
        this.logEl.innerHTML = '<p class="log-entry">Reset. Add a plane to begin.</p>';
        this.updateVisualization();
    }

    showInfo(msg, cls) {
        this.infoEl.textContent = msg;
        this.infoEl.className = 'demo-info ' + (cls || '');
    }

    log(msg, type) {
        this.logEntries.unshift({ msg, type });
        if (this.logEntries.length > 20) this.logEntries.pop();
        this.logEl.innerHTML = this.logEntries.map(e =>
            '<p class="log-entry ' + (e.type || '') + '">• ' + e.msg + '</p>'
        ).join('');
    }

    updateVisualization() {
        this.drawTree();
        this.drawArray();
    }

    drawTree() {
        const nodes = this.heap.getArray();
        if (nodes.length === 0) {
            this.treeContainer.innerHTML = '<p class="empty-msg">Add planes to see the tree</p>';
            return;
        }

        const levels = Math.floor(Math.log2(nodes.length)) + 1;
        const width = Math.max(300, this.treeContainer.offsetWidth - 20);
        const height = levels * 65 + 20;

        let svg = '<svg width="' + width + '" height="' + height + '" xmlns="http://www.w3.org/2000/svg">';

        // Draw edges first
        for (let i = 1; i < nodes.length; i++) {
            const parentIdx = Math.floor((i - 1) / 2);
            const pPos = this._nodePos(parentIdx, nodes.length, width);
            const cPos = this._nodePos(i, nodes.length, width);
            svg += '<line x1="' + pPos.x + '" y1="' + (pPos.y + 18) + '" x2="' + cPos.x + '" y2="' + (cPos.y - 18) + '" stroke="#bbb" stroke-width="2"/>';
        }

        // Draw nodes
        for (let i = 0; i < nodes.length; i++) {
            const pos = this._nodePos(i, nodes.length, width);
            const node = nodes[i];
            const color = node.isEmergency ? '#e74c3c' : '#3498db';
            svg += '<circle cx="' + pos.x + '" cy="' + pos.y + '" r="22" fill="' + color + '" stroke="white" stroke-width="2"/>';
            svg += '<text x="' + pos.x + '" y="' + (pos.y - 5) + '" text-anchor="middle" fill="white" font-size="10" font-weight="bold">A' + node.flightId + '</text>';
            svg += '<text x="' + pos.x + '" y="' + (pos.y + 9) + '" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-size="9">' + Math.round(node.fuelLevel) + '%</text>';
            if (node.isEmergency) {
                svg += '<text x="' + pos.x + '" y="' + (pos.y - 28) + '" text-anchor="middle" font-size="10">🚨</text>';
            }
        }

        svg += '</svg>';
        this.treeContainer.innerHTML = svg;
    }

    _nodePos(index, total, width) {
        const level = Math.floor(Math.log2(index + 1));
        const posInLevel = index - (Math.pow(2, level) - 1);
        const nodesInLevel = Math.pow(2, level);
        const x = width * (posInLevel + 0.5) / nodesInLevel;
        const y = level * 65 + 35;
        return { x, y };
    }

    drawArray() {
        const nodes = this.heap.getArray();
        if (nodes.length === 0) {
            this.arrayContainer.innerHTML = '<p class="empty-msg">Heap array is empty</p>';
            return;
        }
        let html = '';
        nodes.forEach((node, i) => {
            html += '<div class="demo-arr-cell' + (node.isEmergency ? ' emergency' : '') + '">' +
                '<span class="arr-idx">[' + i + ']</span>' +
                '<span class="arr-id">A' + node.flightId + '</span>' +
                '<span class="arr-fuel">' + Math.round(node.fuelLevel) + '%</span>' +
            '</div>';
        });
        this.arrayContainer.innerHTML = html;
    }
}

/* ==================== INITIALIZATION ==================== */

document.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
