/**
 * AlertSystem.js - Sistema di Avvisi e Raccomandazioni
 *
 * Gestisce la generazione e visualizzazione degli avvisi
 * basati sullo stato di conservazione e parametri ambientali.
 */

class AlertSystem {
    constructor() {
        this.container = document.getElementById('alerts-container');
        this.alerts = [];
        this.maxAlerts = 8;

        // Cooldown per evitare spam di avvisi
        this.alertCooldown = new Map();
        this.cooldownTime = 30000; // 30 secondi

        // Storico avvisi
        this.alertHistory = [];

        // Suoni (opzionale)
        this.soundEnabled = false;
    }

    /**
     * Aggiunge uno o più avvisi
     */
    addAlerts(alerts) {
        if (!Array.isArray(alerts)) {
            alerts = [alerts];
        }

        alerts.forEach(alert => {
            // Verifica cooldown
            const alertKey = `${alert.type}-${alert.title}`;
            if (this.alertCooldown.has(alertKey)) {
                const lastTime = this.alertCooldown.get(alertKey);
                if (Date.now() - lastTime < this.cooldownTime) {
                    return; // Salta avviso in cooldown
                }
            }

            // Aggiungi timestamp
            alert.timestamp = new Date();
            alert.id = Date.now() + Math.random();

            // Aggiungi alla lista
            this.alerts.unshift(alert);

            // Imposta cooldown
            this.alertCooldown.set(alertKey, Date.now());

            // Aggiungi a storico
            this.alertHistory.push({
                ...alert,
                dismissed: false
            });

            // Limita numero avvisi visibili
            if (this.alerts.length > this.maxAlerts) {
                this.alerts.pop();
            }
        });

        this.render();
    }

    /**
     * Rimuove un avviso
     */
    removeAlert(alertId) {
        this.alerts = this.alerts.filter(a => a.id !== alertId);
        this.render();
    }

    /**
     * Pulisce tutti gli avvisi
     */
    clearAlerts() {
        this.alerts = [];
        this.render();
    }

    /**
     * Renderizza gli avvisi nel container
     */
    render() {
        if (!this.container) return;

        // Pulisci container
        this.container.innerHTML = '';

        if (this.alerts.length === 0) {
            this.container.innerHTML = `
                <div class="alert alert-success">
                    <div class="alert-title">✅ Nessun avviso attivo</div>
                    <div class="alert-message">Tutti i parametri sono nei limiti accettabili.</div>
                </div>
            `;
            return;
        }

        // Raggruppa avvisi per tipo
        const groupedAlerts = this.groupByType(this.alerts);

        // Renderizza avvisi critici prima
        const order = ['danger', 'warning', 'info', 'success'];

        order.forEach(type => {
            const alertsOfType = groupedAlerts[type] || [];
            alertsOfType.forEach(alert => {
                const element = this.createAlertElement(alert);
                this.container.appendChild(element);
            });
        });
    }

    /**
     * Raggruppa avvisi per tipo
     */
    groupByType(alerts) {
        return alerts.reduce((groups, alert) => {
            const type = alert.type || 'info';
            if (!groups[type]) {
                groups[type] = [];
            }
            groups[type].push(alert);
            return groups;
        }, {});
    }

    /**
     * Crea elemento DOM per un avviso
     */
    createAlertElement(alert) {
        const div = document.createElement('div');
        div.className = `alert alert-${alert.type || 'info'}`;
        div.dataset.alertId = alert.id;

        const icon = this.getAlertIcon(alert.type);
        const timeAgo = this.getTimeAgo(alert.timestamp);

        div.innerHTML = `
            <div class="alert-header">
                <span class="alert-icon">${icon}</span>
                <span class="alert-title">${alert.title}</span>
                <span class="alert-time">${timeAgo}</span>
                <button class="alert-close" onclick="alertSystem.removeAlert(${alert.id})">&times;</button>
            </div>
            <div class="alert-message">${alert.message}</div>
            ${alert.action ? `<div class="alert-action"><button onclick="${alert.action.callback}">${alert.action.label}</button></div>` : ''}
        `;

        // Animazione entrata
        div.style.animation = 'slideIn 0.3s ease';

        return div;
    }

    /**
     * Ottiene icona per tipo avviso
     */
    getAlertIcon(type) {
        const icons = {
            danger: '🚨',
            warning: '⚠️',
            info: 'ℹ️',
            success: '✅'
        };
        return icons[type] || 'ℹ️';
    }

    /**
     * Calcola tempo trascorso
     */
    getTimeAgo(timestamp) {
        if (!timestamp) return '';

        const now = new Date();
        const diff = now - timestamp;

        if (diff < 60000) {
            return 'Ora';
        } else if (diff < 3600000) {
            const mins = Math.floor(diff / 60000);
            return `${mins} min fa`;
        } else {
            const hours = Math.floor(diff / 3600000);
            return `${hours}h fa`;
        }
    }

    /**
     * Genera avvisi basati sullo stato del simulatore
     */
    generateFromState(state) {
        const alerts = [];
        const { environment, degradation, totalDegradation } = state;

        // Avvisi temperatura
        if (environment.temperature > 25) {
            alerts.push({
                type: 'danger',
                title: 'Temperatura Critica',
                message: `La temperatura di ${environment.temperature}°C accelera significativamente il degrado. Intervento immediato necessario.`
            });
        } else if (environment.temperature > 22) {
            alerts.push({
                type: 'warning',
                title: 'Temperatura Elevata',
                message: `${environment.temperature}°C supera il range ottimale (16-20°C). Consigliato ridurre.`
            });
        }

        // Avvisi umidità
        if (environment.humidity > 70) {
            alerts.push({
                type: 'danger',
                title: 'Umidità Critica',
                message: `${environment.humidity}% RH favorisce attivamente muffe e batteri. Rischio biologico elevato.`
            });
        } else if (environment.humidity > 60 || environment.humidity < 35) {
            alerts.push({
                type: 'warning',
                title: 'Umidità Non Ottimale',
                message: environment.humidity > 60
                    ? `${environment.humidity}% RH è sopra il limite consigliato.`
                    : `${environment.humidity}% RH causa fragilità dei materiali.`
            });
        }

        // Avvisi luce
        if (environment.light > 200) {
            alerts.push({
                type: 'danger',
                title: 'Esposizione Luminosa Eccessiva',
                message: `${environment.light} lux causa danno fotochimico irreversibile. Proteggere immediatamente.`
            });
        } else if (environment.light > 75) {
            alerts.push({
                type: 'warning',
                title: 'Luce Sopra Soglia',
                message: `${environment.light} lux supera i 50 lux raccomandati per materiali sensibili.`
            });
        }

        // Avvisi degrado
        if (totalDegradation > 80) {
            alerts.push({
                type: 'danger',
                title: 'Stato Conservazione Critico',
                message: `Degrado complessivo al ${totalDegradation.toFixed(1)}%. Necessario intervento di restauro urgente.`
            });
        } else if (totalDegradation > 50) {
            alerts.push({
                type: 'warning',
                title: 'Degrado Significativo',
                message: `Degrado al ${totalDegradation.toFixed(1)}%. Pianificare intervento conservativo.`
            });
        }

        // Avvisi specifici per tipo degrado
        if (degradation.biological > 40) {
            alerts.push({
                type: 'warning',
                title: 'Rischio Biologico',
                message: 'Degrado biologico significativo. Verificare presenza di muffe o insetti.'
            });
        }

        if (degradation.chemical > 60) {
            alerts.push({
                type: 'warning',
                title: 'Degrado Chimico Avanzato',
                message: 'Considerare trattamento di deacidificazione per rallentare il deterioramento.'
            });
        }

        if (alerts.length > 0) {
            this.addAlerts(alerts);
        }
    }

    /**
     * Genera raccomandazioni
     */
    showRecommendations(recommendations) {
        if (!recommendations || recommendations.length === 0) return;

        // Crea sezione raccomandazioni
        let recSection = document.getElementById('recommendations-section');
        if (!recSection) {
            recSection = document.createElement('div');
            recSection.id = 'recommendations-section';
            recSection.innerHTML = '<h3>📋 Raccomandazioni di Conservazione</h3>';
            recSection.style.cssText = `
                margin-top: 20px;
                padding: 15px;
                background: rgba(0,0,0,0.2);
                border-radius: 10px;
            `;
            this.container?.parentElement?.appendChild(recSection);
        }

        const recList = document.createElement('div');
        recList.className = 'recommendations-list';

        recommendations.forEach(rec => {
            const priority = rec.priority || 'media';
            const priorityColor = {
                'critica': '#c0392b',
                'alta': '#e74c3c',
                'media': '#f39c12',
                'bassa': '#27ae60'
            };

            recList.innerHTML += `
                <div class="recommendation" style="
                    padding: 10px;
                    margin: 8px 0;
                    border-left: 3px solid ${priorityColor[priority]};
                    background: rgba(0,0,0,0.2);
                    border-radius: 0 5px 5px 0;
                ">
                    <div style="font-weight: bold; color: ${priorityColor[priority]};">
                        ${priority.toUpperCase()}: ${rec.action}
                    </div>
                    <div style="font-size: 0.85em; color: #bdc3c7; margin-top: 5px;">
                        Obiettivo: ${rec.target}
                    </div>
                    <div style="font-size: 0.8em; color: #95a5a6; margin-top: 3px;">
                        Impatto: ${rec.impact}
                    </div>
                </div>
            `;
        });

        // Sostituisci contenuto raccomandazioni
        const existingList = recSection.querySelector('.recommendations-list');
        if (existingList) {
            existingList.replaceWith(recList);
        } else {
            recSection.appendChild(recList);
        }
    }

    /**
     * Esporta storico avvisi
     */
    exportHistory() {
        return JSON.stringify(this.alertHistory, null, 2);
    }

    /**
     * Pulisci storico
     */
    clearHistory() {
        this.alertHistory = [];
    }
}

// Stili aggiuntivi per avvisi
const alertStyles = document.createElement('style');
alertStyles.textContent = `
    .alert {
        position: relative;
    }

    .alert-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 5px;
    }

    .alert-icon {
        font-size: 1.2em;
    }

    .alert-title {
        flex: 1;
        font-weight: 600;
    }

    .alert-time {
        font-size: 0.75em;
        color: #95a5a6;
    }

    .alert-close {
        background: none;
        border: none;
        color: #bdc3c7;
        font-size: 1.2em;
        cursor: pointer;
        padding: 0 5px;
        opacity: 0.7;
        transition: opacity 0.2s;
    }

    .alert-close:hover {
        opacity: 1;
    }

    .alert-action {
        margin-top: 10px;
    }

    .alert-action button {
        background: rgba(255,255,255,0.1);
        border: 1px solid rgba(255,255,255,0.2);
        color: white;
        padding: 5px 15px;
        border-radius: 5px;
        cursor: pointer;
        transition: all 0.2s;
    }

    .alert-action button:hover {
        background: rgba(255,255,255,0.2);
    }
`;
document.head.appendChild(alertStyles);

// Export per uso globale
window.AlertSystem = AlertSystem;
