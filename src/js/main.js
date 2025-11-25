/**
 * main.js - Controller Principale Digital Twin
 *
 * Integra tutti i moduli e gestisce l'interfaccia utente:
 * - BookModel: Visualizzazione 3D
 * - DegradationSimulator: Logica simulazione
 * - VisualizationManager: Gestione viste
 * - ChartManager: Grafici e analisi
 * - AlertSystem: Sistema avvisi
 */

// Variabili globali
let bookModel;
let simulator;
let visualizationManager;
let chartManager;
let alertSystem;

// Stato applicazione
const appState = {
    initialized: false,
    simulationRunning: false
};

/**
 * Inizializzazione applicazione
 */
async function init() {
    console.log('🚀 Inizializzazione Digital Twin...');

    try {
        // Inizializza sistema di avvisi (prima per catturare errori)
        alertSystem = new AlertSystem();
        window.alertSystem = alertSystem;

        // Inizializza modello 3D
        const canvas = document.getElementById('book-canvas');
        if (!canvas) {
            throw new Error('Canvas non trovato');
        }
        bookModel = new BookModel(canvas);

        // Inizializza simulatore
        simulator = new DegradationSimulator();

        // Inizializza manager visualizzazione
        visualizationManager = new VisualizationManager(bookModel, simulator);

        // Inizializza grafici
        chartManager = new ChartManager(simulator);

        // Connetti simulatore agli aggiornamenti UI
        simulator.onUpdate = (state) => onSimulatorUpdate(state);
        simulator.onAlert = (alerts) => alertSystem.addAlerts(alerts);

        // Binding eventi UI
        bindUIEvents();

        // Aggiornamento iniziale
        updateUI(simulator.getState());

        // Genera avvisi iniziali
        alertSystem.generateFromState(simulator.getState());

        // Mostra raccomandazioni iniziali
        const recommendations = simulator.getConservationRecommendations();
        alertSystem.showRecommendations(recommendations);

        appState.initialized = true;
        console.log('✅ Digital Twin inizializzato con successo');

        // Aggiorna data simulazione
        updateSimulationDate();

    } catch (error) {
        console.error('❌ Errore inizializzazione:', error);
        alert('Errore durante l\'inizializzazione. Controlla la console per dettagli.');
    }
}

/**
 * Binding eventi interfaccia utente
 */
function bindUIEvents() {
    // === Parametri Ambientali ===

    // Temperatura
    const tempSlider = document.getElementById('temperature');
    tempSlider?.addEventListener('input', (e) => {
        const value = parseFloat(e.target.value);
        document.getElementById('temp-value').textContent = `${value}°C`;
        simulator.setEnvironment({ temperature: value });
        updateIndicator('temp', value, 15, 25);
        checkAndAlert();
    });

    // Umidità
    const humiditySlider = document.getElementById('humidity');
    humiditySlider?.addEventListener('input', (e) => {
        const value = parseFloat(e.target.value);
        document.getElementById('humidity-value').textContent = `${value}%`;
        simulator.setEnvironment({ humidity: value });
        updateIndicator('humidity', value, 40, 70);
        checkAndAlert();
    });

    // Luce
    const lightSlider = document.getElementById('light');
    lightSlider?.addEventListener('input', (e) => {
        const value = parseFloat(e.target.value);
        document.getElementById('light-value').textContent = `${value} lux`;
        simulator.setEnvironment({ light: value });
        bookModel.updateLightIntensity(value);
        updateIndicator('light', value, 50, 200);
        checkAndAlert();
    });

    // === Proprietà Libro ===

    // pH
    const phSlider = document.getElementById('paper-ph');
    phSlider?.addEventListener('input', (e) => {
        const value = parseFloat(e.target.value);
        document.getElementById('ph-value').textContent = value.toFixed(1);
        simulator.setBookProperties({ paperPH: value });
        updateIndicator('ph', value, 5.5, 7.5, true);
        checkAndAlert();
    });

    // Età libro
    const ageSlider = document.getElementById('book-age');
    ageSlider?.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        document.getElementById('age-value').textContent = `${value} anni`;
        simulator.setBookProperties({ age: value });
        bookModel.bookAge = value;
    });

    // === Controlli Simulazione ===

    document.getElementById('btn-play')?.addEventListener('click', () => {
        simulator.start();
        appState.simulationRunning = true;
        updateSimulationButtons();
    });

    document.getElementById('btn-pause')?.addEventListener('click', () => {
        simulator.pause();
        appState.simulationRunning = false;
        updateSimulationButtons();
    });

    document.getElementById('btn-reset-sim')?.addEventListener('click', () => {
        simulator.reset();
        appState.simulationRunning = false;
        updateSimulationButtons();
        chartManager.updatePrediction(100);
        alertSystem.clearAlerts();
        alertSystem.generateFromState(simulator.getState());
    });

    // Velocità simulazione
    document.getElementById('sim-speed')?.addEventListener('change', (e) => {
        const speed = parseInt(e.target.value);
        simulator.setSpeed(speed);
        document.getElementById('simulation-speed').textContent = `Velocità: ${speed}x`;
    });

    // === Controlli Vista 3D ===

    document.getElementById('btn-front')?.addEventListener('click', () => {
        bookModel.setCameraView('front');
        updatePageInfo('Copertina Anteriore');
    });

    document.getElementById('btn-back')?.addEventListener('click', () => {
        bookModel.setCameraView('back');
        updatePageInfo('Copertina Posteriore');
    });

    document.getElementById('btn-spine')?.addEventListener('click', () => {
        bookModel.setCameraView('spine');
        updatePageInfo('Dorso');
    });

    document.getElementById('btn-top')?.addEventListener('click', () => {
        bookModel.setCameraView('top');
        updatePageInfo('Vista Superiore');
    });

    document.getElementById('btn-reset')?.addEventListener('click', () => {
        bookModel.resetView();
        updatePageInfo('Vista Generale');
    });

    // === Click su modello 3D ===
    const canvas = document.getElementById('book-canvas');
    canvas?.addEventListener('click', (e) => {
        const part = bookModel.getClickedPart(e);
        if (part) {
            handleBookPartClick(part);
        }
    });

    // === Keyboard shortcuts ===
    document.addEventListener('keydown', (e) => {
        switch(e.key) {
            case ' ': // Spazio - Play/Pause
                e.preventDefault();
                if (appState.simulationRunning) {
                    simulator.pause();
                } else {
                    simulator.start();
                }
                appState.simulationRunning = !appState.simulationRunning;
                updateSimulationButtons();
                break;
            case 'r': // R - Reset
                simulator.reset();
                appState.simulationRunning = false;
                updateSimulationButtons();
                break;
            case '1':
                visualizationManager.setMode('normal');
                break;
            case '2':
                visualizationManager.setMode('heatmap');
                break;
            case '3':
                visualizationManager.setMode('damage');
                break;
            case '4':
                visualizationManager.setMode('xray');
                break;
        }
    });
}

/**
 * Callback aggiornamento simulatore
 */
function onSimulatorUpdate(state) {
    updateUI(state);
    visualizationManager.update(state);
    chartManager.update(state);

    // Genera avvisi periodicamente
    if (Math.floor(state.elapsedYears) % 10 === 0) {
        alertSystem.generateFromState(state);
    }

    // Aggiorna previsioni ogni 50 anni simulati
    if (Math.floor(state.elapsedYears) % 50 === 0) {
        chartManager.updatePrediction(100);
    }
}

/**
 * Aggiorna l'interfaccia utente
 */
function updateUI(state) {
    // Aggiorna barre degrado
    updateDegradationBar('bio', state.degradation.biological);
    updateDegradationBar('chem', state.degradation.chemical);
    updateDegradationBar('mech', state.degradation.mechanical);
    updateDegradationBar('photo', state.degradation.photochemical);

    // Aggiorna tempo simulazione
    document.getElementById('sim-time').textContent = `${Math.floor(state.elapsedYears)} anni`;
    document.getElementById('sim-year').textContent = state.currentYear;

    // Aggiorna data header
    updateSimulationDate();
}

/**
 * Aggiorna barra degrado
 */
function updateDegradationBar(type, value) {
    const bar = document.getElementById(`${type}-deg`);
    const percent = document.getElementById(`${type}-percent`);

    if (bar) {
        bar.style.width = `${Math.min(100, value)}%`;
        bar.style.backgroundColor = getDegradationColor(value);
    }

    if (percent) {
        percent.textContent = `${value.toFixed(1)}%`;
        percent.style.color = getDegradationColor(value);
    }
}

/**
 * Ottiene colore per livello degrado
 */
function getDegradationColor(level) {
    if (level < 20) return '#27ae60';
    if (level < 40) return '#2ecc71';
    if (level < 60) return '#f1c40f';
    if (level < 80) return '#e67e22';
    return '#e74c3c';
}

/**
 * Aggiorna indicatore parametro
 */
function updateIndicator(type, value, optMin, optMax, inverse = false) {
    const indicator = document.getElementById(`${type}-indicator`);
    if (!indicator) return;

    let position;
    if (inverse) {
        // Per pH: ottimale al centro
        position = ((value - 3) / 6) * 100;
    } else {
        position = (value / (optMax * 1.5)) * 100;
    }

    indicator.style.setProperty('--position', `${Math.min(100, Math.max(0, position))}%`);

    // Aggiungi classe warning se fuori range
    if (value < optMin || value > optMax) {
        indicator.classList.add('warning');
    } else {
        indicator.classList.remove('warning');
    }
}

/**
 * Verifica soglie e genera avvisi
 */
function checkAndAlert() {
    const alerts = simulator.checkThresholds();
    // Gli avvisi sono gestiti dal callback onAlert
}

/**
 * Aggiorna pulsanti simulazione
 */
function updateSimulationButtons() {
    const playBtn = document.getElementById('btn-play');
    const pauseBtn = document.getElementById('btn-pause');

    if (playBtn && pauseBtn) {
        if (appState.simulationRunning) {
            playBtn.style.opacity = '0.5';
            pauseBtn.style.opacity = '1';
        } else {
            playBtn.style.opacity = '1';
            pauseBtn.style.opacity = '0.5';
        }
    }
}

/**
 * Aggiorna info pagina corrente
 */
function updatePageInfo(info) {
    const pageInfo = document.getElementById('current-page');
    if (pageInfo) {
        pageInfo.textContent = info;
    }
}

/**
 * Gestisce click su parte del libro
 */
function handleBookPartClick(part) {
    let info = 'Parte sconosciuta';
    let degradation = 0;

    switch(part.type) {
        case 'cover':
            info = part.side === 'front' ? 'Copertina Anteriore' : 'Copertina Posteriore';
            degradation = visualizationManager.zones[part.side === 'front' ? 'coverFront' : 'coverBack'].degradation;
            break;
        case 'spine':
            info = 'Dorso';
            degradation = visualizationManager.zones.spine.degradation;
            break;
        case 'pagesBlock':
            info = 'Blocco Pagine';
            degradation = visualizationManager.zones.pagesMiddle.degradation;
            break;
        case 'page':
            info = `Pagina ${part.index + 1}`;
            if (simulator.degradationZones.pages[part.index]) {
                const pd = simulator.degradationZones.pages[part.index];
                degradation = (pd.bio + pd.chem + pd.mech + pd.photo) / 4;
            }
            break;
    }

    updatePageInfo(info);

    // Mostra tooltip con info degrado
    showTooltip(event, `${info}\nDegrado: ${degradation.toFixed(1)}%`);
}

/**
 * Mostra tooltip
 */
function showTooltip(event, text) {
    // Rimuovi tooltip esistenti
    const existing = document.querySelector('.tooltip');
    if (existing) existing.remove();

    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = text;
    tooltip.style.left = `${event.clientX + 10}px`;
    tooltip.style.top = `${event.clientY + 10}px`;

    document.body.appendChild(tooltip);

    // Rimuovi dopo 2 secondi
    setTimeout(() => tooltip.remove(), 2000);
}

/**
 * Aggiorna data simulazione
 */
function updateSimulationDate() {
    const state = simulator ? simulator.getState() : { currentYear: 2024 };
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        dateEl.textContent = `Anno simulazione: ${state.currentYear}`;
    }
}

/**
 * Genera e scarica report
 */
function generateReport() {
    const report = visualizationManager.generateReport();
    const reportJson = JSON.stringify(report, null, 2);

    const blob = new Blob([reportJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `report_conservazione_${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    URL.revokeObjectURL(url);
}

/**
 * Esporta dati grafici
 */
function exportChartData() {
    chartManager.downloadData();
}

// Esponi funzioni globali
window.generateReport = generateReport;
window.exportChartData = exportChartData;

// Inizializza quando DOM è pronto
document.addEventListener('DOMContentLoaded', init);

// Gestione errori globali
window.addEventListener('error', (e) => {
    console.error('Errore globale:', e.error);
});

console.log('📚 Digital Twin - Conservazione Libro Antico');
console.log('Comandi tastiera: Spazio=Play/Pause, R=Reset, 1-4=Cambia visualizzazione');
