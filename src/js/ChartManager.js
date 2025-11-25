/**
 * ChartManager.js - Gestione Grafici e Analisi
 *
 * Gestisce la visualizzazione dei dati attraverso Chart.js:
 * - Grafico evoluzione degrado nel tempo
 * - Grafico distribuzione fattori di rischio
 * - Grafico previsione conservazione futura
 */

class ChartManager {
    constructor(simulator) {
        this.simulator = simulator;

        this.charts = {
            degradation: null,
            risk: null,
            prediction: null
        };

        this.chartColors = {
            biological: {
                border: 'rgb(46, 204, 113)',
                background: 'rgba(46, 204, 113, 0.2)'
            },
            chemical: {
                border: 'rgb(231, 76, 60)',
                background: 'rgba(231, 76, 60, 0.2)'
            },
            mechanical: {
                border: 'rgb(52, 152, 219)',
                background: 'rgba(52, 152, 219, 0.2)'
            },
            photochemical: {
                border: 'rgb(241, 196, 15)',
                background: 'rgba(241, 196, 15, 0.2)'
            },
            total: {
                border: 'rgb(155, 89, 182)',
                background: 'rgba(155, 89, 182, 0.2)'
            }
        };

        this.init();
    }

    init() {
        this.createDegradationChart();
        this.createRiskChart();
        this.createPredictionChart();
    }

    /**
     * Crea grafico evoluzione degrado nel tempo
     */
    createDegradationChart() {
        const ctx = document.getElementById('degradation-chart');
        if (!ctx) return;

        this.charts.degradation = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [0],
                datasets: [
                    {
                        label: 'Biologico',
                        data: [5],
                        borderColor: this.chartColors.biological.border,
                        backgroundColor: this.chartColors.biological.background,
                        tension: 0.4,
                        fill: false,
                        pointRadius: 2
                    },
                    {
                        label: 'Chimico',
                        data: [10],
                        borderColor: this.chartColors.chemical.border,
                        backgroundColor: this.chartColors.chemical.background,
                        tension: 0.4,
                        fill: false,
                        pointRadius: 2
                    },
                    {
                        label: 'Meccanico',
                        data: [5],
                        borderColor: this.chartColors.mechanical.border,
                        backgroundColor: this.chartColors.mechanical.background,
                        tension: 0.4,
                        fill: false,
                        pointRadius: 2
                    },
                    {
                        label: 'Fotochimico',
                        data: [5],
                        borderColor: this.chartColors.photochemical.border,
                        backgroundColor: this.chartColors.photochemical.background,
                        tension: 0.4,
                        fill: false,
                        pointRadius: 2
                    },
                    {
                        label: 'Totale',
                        data: [6.25],
                        borderColor: this.chartColors.total.border,
                        backgroundColor: this.chartColors.total.background,
                        tension: 0.4,
                        fill: true,
                        pointRadius: 3,
                        borderWidth: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#ecf0f1',
                            usePointStyle: true,
                            padding: 15,
                            font: { size: 10 }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#fff',
                        bodyColor: '#ecf0f1',
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${context.raw.toFixed(1)}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Anni simulati',
                            color: '#bdc3c7'
                        },
                        ticks: { color: '#bdc3c7' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Livello degrado (%)',
                            color: '#bdc3c7'
                        },
                        min: 0,
                        max: 100,
                        ticks: { color: '#bdc3c7' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                }
            }
        });
    }

    /**
     * Crea grafico radar distribuzione rischi
     */
    createRiskChart() {
        const ctx = document.getElementById('risk-chart');
        if (!ctx) return;

        this.charts.risk = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Biologico', 'Chimico', 'Meccanico', 'Fotochimico'],
                datasets: [
                    {
                        label: 'Degrado Attuale',
                        data: [5, 10, 5, 5],
                        backgroundColor: 'rgba(231, 76, 60, 0.3)',
                        borderColor: 'rgb(231, 76, 60)',
                        pointBackgroundColor: 'rgb(231, 76, 60)',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: 'rgb(231, 76, 60)'
                    },
                    {
                        label: 'Soglia Critica',
                        data: [75, 75, 75, 75],
                        backgroundColor: 'rgba(241, 196, 15, 0.1)',
                        borderColor: 'rgba(241, 196, 15, 0.5)',
                        borderDash: [5, 5],
                        pointBackgroundColor: 'rgba(241, 196, 15, 0.5)',
                        pointBorderColor: '#fff'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#ecf0f1',
                            usePointStyle: true,
                            padding: 15,
                            font: { size: 10 }
                        }
                    }
                },
                scales: {
                    r: {
                        min: 0,
                        max: 100,
                        beginAtZero: true,
                        angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        pointLabels: {
                            color: '#ecf0f1',
                            font: { size: 11 }
                        },
                        ticks: {
                            color: '#bdc3c7',
                            backdropColor: 'transparent',
                            stepSize: 25
                        }
                    }
                }
            }
        });
    }

    /**
     * Crea grafico previsione conservazione
     */
    createPredictionChart() {
        const ctx = document.getElementById('prediction-chart');
        if (!ctx) return;

        this.charts.prediction = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Degrado Previsto',
                        data: [],
                        borderColor: 'rgb(155, 89, 182)',
                        backgroundColor: 'rgba(155, 89, 182, 0.3)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Soglia Critica (90%)',
                        data: [],
                        borderColor: 'rgba(231, 76, 60, 0.7)',
                        borderDash: [10, 5],
                        fill: false,
                        pointRadius: 0
                    },
                    {
                        label: 'Soglia Attenzione (50%)',
                        data: [],
                        borderColor: 'rgba(241, 196, 15, 0.7)',
                        borderDash: [5, 5],
                        fill: false,
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#ecf0f1',
                            usePointStyle: true,
                            padding: 15,
                            font: { size: 10 }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        callbacks: {
                            label: function(context) {
                                if (context.dataset.label.includes('Soglia')) {
                                    return context.dataset.label;
                                }
                                return `${context.dataset.label}: ${context.raw.toFixed(1)}%`;
                            }
                        }
                    },
                    annotation: {
                        annotations: {
                            criticalLine: {
                                type: 'line',
                                yMin: 90,
                                yMax: 90,
                                borderColor: 'rgba(231, 76, 60, 0.5)',
                                borderWidth: 2,
                                borderDash: [10, 5]
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Anno',
                            color: '#bdc3c7'
                        },
                        ticks: { color: '#bdc3c7' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Degrado totale (%)',
                            color: '#bdc3c7'
                        },
                        min: 0,
                        max: 100,
                        ticks: { color: '#bdc3c7' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                }
            }
        });

        // Inizializza previsione
        this.updatePrediction(100);
    }

    /**
     * Aggiorna tutti i grafici con i dati del simulatore
     */
    update(state) {
        this.updateDegradationChart(state.history);
        this.updateRiskChart(state.degradation);
    }

    /**
     * Aggiorna grafico evoluzione degrado
     */
    updateDegradationChart(history) {
        if (!this.charts.degradation) return;

        this.charts.degradation.data.labels = history.time;
        this.charts.degradation.data.datasets[0].data = history.biological;
        this.charts.degradation.data.datasets[1].data = history.chemical;
        this.charts.degradation.data.datasets[2].data = history.mechanical;
        this.charts.degradation.data.datasets[3].data = history.photochemical;
        this.charts.degradation.data.datasets[4].data = history.total;

        this.charts.degradation.update('none');
    }

    /**
     * Aggiorna grafico radar rischi
     */
    updateRiskChart(degradation) {
        if (!this.charts.risk) return;

        this.charts.risk.data.datasets[0].data = [
            degradation.biological,
            degradation.chemical,
            degradation.mechanical,
            degradation.photochemical
        ];

        this.charts.risk.update('none');
    }

    /**
     * Aggiorna grafico previsione
     */
    updatePrediction(yearsAhead) {
        if (!this.charts.prediction) return;

        const predictions = this.simulator.predictFutureDegradation(yearsAhead);

        const labels = predictions.map(p => p.year);
        const degradationData = predictions.map(p => p.total);
        const criticalLine = predictions.map(() => 90);
        const warningLine = predictions.map(() => 50);

        this.charts.prediction.data.labels = labels;
        this.charts.prediction.data.datasets[0].data = degradationData;
        this.charts.prediction.data.datasets[1].data = criticalLine;
        this.charts.prediction.data.datasets[2].data = warningLine;

        this.charts.prediction.update('none');

        // Aggiorna indicatore aspettativa di vita
        this.updateLifeExpectancy();
    }

    /**
     * Aggiorna indicatore aspettativa di vita
     */
    updateLifeExpectancy() {
        const years = this.simulator.calculateLifeExpectancy();
        const state = this.simulator.getState();

        // Crea o aggiorna elemento info
        let infoElement = document.getElementById('life-expectancy-info');
        if (!infoElement) {
            const chartContainer = document.getElementById('prediction-chart')?.parentElement;
            if (chartContainer) {
                infoElement = document.createElement('div');
                infoElement.id = 'life-expectancy-info';
                infoElement.style.cssText = `
                    background: rgba(0,0,0,0.3);
                    padding: 10px;
                    border-radius: 8px;
                    margin-top: 10px;
                    text-align: center;
                `;
                chartContainer.appendChild(infoElement);
            }
        }

        if (infoElement) {
            let message, color;

            if (years === Infinity || years > 500) {
                message = 'Ottima conservazione - Aspettativa > 500 anni';
                color = '#27ae60';
            } else if (years > 100) {
                message = `Buona conservazione - ~${years} anni rimanenti`;
                color = '#2ecc71';
            } else if (years > 50) {
                message = `Attenzione - ~${years} anni rimanenti`;
                color = '#f1c40f';
            } else if (years > 20) {
                message = `Rischio elevato - ~${years} anni rimanenti`;
                color = '#e67e22';
            } else if (years > 0) {
                message = `CRITICO - Solo ~${years} anni rimanenti!`;
                color = '#e74c3c';
            } else {
                message = 'STATO CRITICO - Intervento urgente necessario';
                color = '#c0392b';
            }

            infoElement.innerHTML = `
                <span style="color: ${color}; font-weight: bold;">
                    🔮 ${message}
                </span>
            `;
        }
    }

    /**
     * Esporta dati grafici in formato CSV
     */
    exportData() {
        const history = this.simulator.history;
        let csv = 'Anno,Biologico,Chimico,Meccanico,Fotochimico,Totale\n';

        for (let i = 0; i < history.time.length; i++) {
            csv += `${history.time[i]},`;
            csv += `${history.biological[i].toFixed(2)},`;
            csv += `${history.chemical[i].toFixed(2)},`;
            csv += `${history.mechanical[i].toFixed(2)},`;
            csv += `${history.photochemical[i].toFixed(2)},`;
            csv += `${history.total[i].toFixed(2)}\n`;
        }

        return csv;
    }

    /**
     * Scarica i dati come file CSV
     */
    downloadData() {
        const csv = this.exportData();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `degrado_libro_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();

        URL.revokeObjectURL(url);
    }

    /**
     * Distrugge tutti i grafici
     */
    destroy() {
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
    }
}

// Export per uso globale
window.ChartManager = ChartManager;
