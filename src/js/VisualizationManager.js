/**
 * VisualizationManager.js - Gestione Visualizzazioni Avanzate
 *
 * Gestisce le diverse modalità di visualizzazione del Digital Twin:
 * - Normale: aspetto realistico del libro
 * - Heat Map: mappa termica del degrado
 * - Danni: evidenzia zone danneggiate
 * - X-Ray: vista strutturale interna
 */

class VisualizationManager {
    constructor(bookModel, simulator) {
        this.bookModel = bookModel;
        this.simulator = simulator;

        this.currentMode = 'normal';
        this.modes = ['normal', 'heatmap', 'damage', 'xray'];

        // Canvas per overlay informativi
        this.overlayCanvas = null;
        this.overlayCtx = null;

        // Configurazione colori
        this.colorSchemes = {
            degradation: {
                excellent: '#27ae60',
                good: '#2ecc71',
                fair: '#f1c40f',
                poor: '#e67e22',
                critical: '#e74c3c',
                severe: '#c0392b'
            },
            zones: {
                cover: '#3498db',
                spine: '#9b59b6',
                pages: '#1abc9c',
                corners: '#e74c3c'
            }
        };

        // Dati zone del libro
        this.zones = {
            coverFront: { name: 'Copertina Anteriore', degradation: 0 },
            coverBack: { name: 'Copertina Posteriore', degradation: 0 },
            spine: { name: 'Dorso', degradation: 0 },
            pagesTop: { name: 'Pagine - Parte Superiore', degradation: 0 },
            pagesMiddle: { name: 'Pagine - Centro', degradation: 0 },
            pagesBottom: { name: 'Pagine - Parte Inferiore', degradation: 0 },
            corners: { name: 'Angoli', degradation: 0 }
        };

        this.init();
    }

    init() {
        this.setupOverlayCanvas();
        this.bindEvents();
    }

    setupOverlayCanvas() {
        // Crea canvas overlay per annotazioni
        this.overlayCanvas = document.createElement('canvas');
        this.overlayCanvas.id = 'visualization-overlay';
        this.overlayCanvas.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 10;
        `;

        const viewerContainer = document.getElementById('viewer-container');
        if (viewerContainer) {
            viewerContainer.appendChild(this.overlayCanvas);
            this.overlayCtx = this.overlayCanvas.getContext('2d');
            this.resizeOverlay();
        }
    }

    resizeOverlay() {
        if (!this.overlayCanvas) return;

        const container = this.overlayCanvas.parentElement;
        this.overlayCanvas.width = container.clientWidth;
        this.overlayCanvas.height = container.clientHeight;
    }

    bindEvents() {
        // Bottoni cambio visualizzazione
        document.getElementById('viz-normal')?.addEventListener('click', () => this.setMode('normal'));
        document.getElementById('viz-heatmap')?.addEventListener('click', () => this.setMode('heatmap'));
        document.getElementById('viz-damage')?.addEventListener('click', () => this.setMode('damage'));
        document.getElementById('viz-xray')?.addEventListener('click', () => this.setMode('xray'));

        // Resize handler
        window.addEventListener('resize', () => this.resizeOverlay());
    }

    /**
     * Cambia modalità di visualizzazione
     */
    setMode(mode) {
        if (!this.modes.includes(mode)) return;

        this.currentMode = mode;

        // Aggiorna stato bottoni
        document.querySelectorAll('.viz-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(`viz-${mode}`)?.classList.add('active');

        // Applica visualizzazione al modello 3D
        this.bookModel.setVisualization(mode);

        // Aggiorna overlay
        this.updateOverlay();

        // Mostra/nascondi legenda
        const legend = document.getElementById('heatmap-legend');
        if (legend) {
            legend.style.display = (mode === 'heatmap' || mode === 'damage') ? 'block' : 'none';
        }
    }

    /**
     * Aggiorna la visualizzazione con i dati del simulatore
     */
    update(simulatorState) {
        // Calcola degrado per zone
        this.calculateZoneDegradation(simulatorState.degradation);

        // Aggiorna modello 3D
        const totalDeg = simulatorState.totalDegradation;
        this.bookModel.updateDegradationVisuals(totalDeg);

        // Aggiorna overlay se in modalità speciale
        if (this.currentMode !== 'normal') {
            this.updateOverlay();
        }

        // Aggiorna indicatore livello degrado
        this.updateDegradationIndicator(totalDeg);
    }

    /**
     * Calcola il degrado per ogni zona del libro
     */
    calculateZoneDegradation(degradation) {
        const { biological, chemical, mechanical, photochemical } = degradation;

        // Copertina anteriore - più esposta alla luce e usura
        this.zones.coverFront.degradation = (
            biological * 0.2 +
            chemical * 0.3 +
            mechanical * 0.3 +
            photochemical * 0.4
        ) / 1.2;

        // Copertina posteriore - meno esposta
        this.zones.coverBack.degradation = (
            biological * 0.2 +
            chemical * 0.3 +
            mechanical * 0.2 +
            photochemical * 0.2
        ) / 0.9;

        // Dorso - stress meccanico elevato
        this.zones.spine.degradation = (
            biological * 0.15 +
            chemical * 0.25 +
            mechanical * 0.5 +
            photochemical * 0.2
        ) / 1.1;

        // Pagine superiori - più esposte
        this.zones.pagesTop.degradation = (
            biological * 0.3 +
            chemical * 0.4 +
            mechanical * 0.2 +
            photochemical * 0.35
        ) / 1.25;

        // Pagine centrali - più protette
        this.zones.pagesMiddle.degradation = (
            biological * 0.25 +
            chemical * 0.35 +
            mechanical * 0.15 +
            photochemical * 0.15
        ) / 0.9;

        // Pagine inferiori
        this.zones.pagesBottom.degradation = (
            biological * 0.35 +  // più umidità accumulate
            chemical * 0.35 +
            mechanical * 0.2 +
            photochemical * 0.2
        ) / 1.1;

        // Angoli - massimo stress meccanico
        this.zones.corners.degradation = (
            biological * 0.2 +
            chemical * 0.25 +
            mechanical * 0.6 +
            photochemical * 0.3
        ) / 1.35;
    }

    /**
     * Aggiorna l'overlay canvas
     */
    updateOverlay() {
        if (!this.overlayCtx) return;

        const ctx = this.overlayCtx;
        const width = this.overlayCanvas.width;
        const height = this.overlayCanvas.height;

        // Pulisci canvas
        ctx.clearRect(0, 0, width, height);

        if (this.currentMode === 'heatmap') {
            this.drawHeatmapLegend(ctx, width, height);
        } else if (this.currentMode === 'damage') {
            this.drawDamageMarkers(ctx, width, height);
        } else if (this.currentMode === 'xray') {
            this.drawStructuralInfo(ctx, width, height);
        }
    }

    /**
     * Disegna legenda heat map
     */
    drawHeatmapLegend(ctx, width, height) {
        // Info zone con degrado
        ctx.font = '12px Arial';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';

        let y = 80;
        const x = 20;

        ctx.fillText('Zone:', x, y);
        y += 20;

        Object.entries(this.zones).forEach(([key, zone]) => {
            const color = this.getDegradationColor(zone.degradation);
            ctx.fillStyle = color;
            ctx.fillRect(x, y - 10, 12, 12);

            ctx.fillStyle = 'white';
            ctx.fillText(`${zone.name}: ${zone.degradation.toFixed(1)}%`, x + 18, y);
            y += 18;
        });
    }

    /**
     * Disegna marcatori di danno
     */
    drawDamageMarkers(ctx, width, height) {
        const centerX = width / 2;
        const centerY = height / 2;

        // Simula posizioni danni basate sul degrado
        Object.entries(this.zones).forEach(([key, zone]) => {
            if (zone.degradation > 30) {
                const damageCount = Math.floor(zone.degradation / 20);

                for (let i = 0; i < damageCount; i++) {
                    // Posizione casuale ma deterministica
                    const angle = (key.charCodeAt(0) + i) * 0.5;
                    const radius = 50 + zone.degradation + i * 20;
                    const x = centerX + Math.cos(angle) * radius;
                    const y = centerY + Math.sin(angle) * radius;

                    // Cerchio di danno
                    ctx.beginPath();
                    ctx.arc(x, y, 10 + zone.degradation / 10, 0, Math.PI * 2);
                    ctx.strokeStyle = this.getDegradationColor(zone.degradation);
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    // Icona danno
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                    ctx.font = '14px Arial';
                    ctx.fillText('⚠', x - 7, y + 5);
                }
            }
        });
    }

    /**
     * Disegna informazioni strutturali
     */
    drawStructuralInfo(ctx, width, height) {
        ctx.font = '11px monospace';
        ctx.fillStyle = 'rgba(0, 255, 255, 0.9)';

        const info = [
            'ANALISI STRUTTURALE',
            '─────────────────────',
            `Copertina: Pelle di vitello`,
            `Rilegatura: Nervi passanti`,
            `Carta: Fibra di stracci`,
            `Pagine: ~200 fogli`,
            `Cuciture: Filo di lino`,
            '─────────────────────',
            'Struttura:',
            '  ┌─ Copertina ant.',
            '  │  ┌─ Risguardo',
            '  │  │  ├─ Fascicoli',
            '  │  │  └─ Fascicoli',
            '  │  └─ Risguardo',
            '  └─ Copertina post.'
        ];

        let y = 80;
        info.forEach(line => {
            ctx.fillText(line, 20, y);
            y += 16;
        });
    }

    /**
     * Ottiene il colore basato sul livello di degrado
     */
    getDegradationColor(level) {
        if (level < 15) return this.colorSchemes.degradation.excellent;
        if (level < 30) return this.colorSchemes.degradation.good;
        if (level < 45) return this.colorSchemes.degradation.fair;
        if (level < 60) return this.colorSchemes.degradation.poor;
        if (level < 80) return this.colorSchemes.degradation.critical;
        return this.colorSchemes.degradation.severe;
    }

    /**
     * Aggiorna l'indicatore visivo del degrado
     */
    updateDegradationIndicator(totalDegradation) {
        const indicator = document.getElementById('deg-value');
        if (indicator) {
            indicator.textContent = `${totalDegradation.toFixed(1)}%`;
            indicator.style.color = this.getDegradationColor(totalDegradation);
        }
    }

    /**
     * Genera report stato conservazione
     */
    generateReport() {
        const state = this.simulator.getState();
        const recommendations = this.simulator.getConservationRecommendations();
        const lifeExpectancy = this.simulator.calculateLifeExpectancy();

        const report = {
            timestamp: new Date().toISOString(),
            bookInfo: {
                age: state.bookProperties.age,
                material: state.bookProperties.material,
                binding: state.bookProperties.binding,
                paperPH: state.bookProperties.paperPH
            },
            environment: state.environment,
            degradation: {
                biological: state.degradation.biological.toFixed(2),
                chemical: state.degradation.chemical.toFixed(2),
                mechanical: state.degradation.mechanical.toFixed(2),
                photochemical: state.degradation.photochemical.toFixed(2),
                total: state.totalDegradation.toFixed(2)
            },
            zones: Object.fromEntries(
                Object.entries(this.zones).map(([k, v]) => [k, v.degradation.toFixed(2)])
            ),
            prognosis: {
                lifeExpectancyYears: lifeExpectancy,
                riskLevel: this.getRiskLevel(state.totalDegradation)
            },
            recommendations: recommendations
        };

        return report;
    }

    /**
     * Determina il livello di rischio
     */
    getRiskLevel(totalDegradation) {
        if (totalDegradation < 20) return 'BASSO';
        if (totalDegradation < 40) return 'MODERATO';
        if (totalDegradation < 60) return 'ELEVATO';
        if (totalDegradation < 80) return 'ALTO';
        return 'CRITICO';
    }

    /**
     * Esporta snapshot visualizzazione
     */
    exportSnapshot() {
        const canvas = document.getElementById('book-canvas');
        if (canvas) {
            return canvas.toDataURL('image/png');
        }
        return null;
    }
}

// Export per uso globale
window.VisualizationManager = VisualizationManager;
