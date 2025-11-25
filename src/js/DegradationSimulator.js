/**
 * DegradationSimulator.js - Simulatore di Degrado per Libri Antichi
 *
 * Implementa modelli matematici basati su standard di conservazione:
 * - ISO 11799 (Requisiti per conservazione archivi e biblioteche)
 * - IFLA Principles for Care and Handling of Library Material
 * - Studi di Zou et al. sulla degradazione della carta
 */

class DegradationSimulator {
    constructor() {
        // Parametri ambientali correnti
        this.environment = {
            temperature: 20,      // °C
            humidity: 50,         // % RH
            light: 50,           // lux
            airQuality: 0.9      // 0-1 (1 = aria pulita)
        };

        // Proprietà del libro
        this.bookProperties = {
            age: 200,             // anni
            paperPH: 6.5,         // pH della carta
            material: 'mixed',    // 'parchment', 'rag_paper', 'wood_pulp', 'mixed'
            binding: 'leather',   // 'leather', 'vellum', 'cloth', 'paper'
            inkType: 'iron_gall', // 'iron_gall', 'carbon', 'pigment'
            initialCondition: 0.8 // 0-1 (1 = perfetto)
        };

        // Livelli di degrado per tipo (0-100)
        this.degradation = {
            biological: 5,
            chemical: 10,
            mechanical: 5,
            photochemical: 5
        };

        // Storico per grafici
        this.history = {
            time: [0],
            biological: [5],
            chemical: [10],
            mechanical: [5],
            photochemical: [5],
            total: [6.25]
        };

        // Stato simulazione
        this.isRunning = false;
        this.simulationSpeed = 1; // anni per secondo
        this.elapsedYears = 0;
        this.startYear = 2024;

        // Costanti del modello di Arrhenius per degrado chimico
        this.arrheniusConstants = {
            activationEnergy: 100000, // J/mol (tipico per idrolisi cellulosa)
            preExponentialFactor: 1e13,
            gasConstant: 8.314 // J/(mol·K)
        };

        // Soglie critiche basate su standard IFLA
        this.thresholds = {
            temperature: { optimal: { min: 16, max: 20 }, acceptable: { min: 14, max: 24 } },
            humidity: { optimal: { min: 45, max: 55 }, acceptable: { min: 30, max: 65 } },
            light: { optimal: 50, maximum: 200 },
            ph: { optimal: { min: 6.5, max: 8.5 }, critical: 5.0 }
        };

        // Callbacks
        this.onUpdate = null;
        this.onAlert = null;

        // Timer simulazione
        this.simulationInterval = null;
    }

    /**
     * Imposta i parametri ambientali
     */
    setEnvironment(params) {
        Object.assign(this.environment, params);
        this.checkThresholds();
    }

    /**
     * Imposta le proprietà del libro
     */
    setBookProperties(props) {
        Object.assign(this.bookProperties, props);
    }

    /**
     * Calcola il tasso di degrado biologico
     * Basato su condizioni favorevoli per funghi e batteri
     */
    calculateBiologicalDegradation(deltaTime) {
        const { temperature, humidity } = this.environment;

        // I microrganismi prosperano con T > 20°C e RH > 65%
        let growthRate = 0;

        // Fattore temperatura (ottimale per funghi: 20-30°C)
        if (temperature >= 20 && temperature <= 35) {
            growthRate += (temperature - 15) * 0.02;
        } else if (temperature > 35) {
            growthRate += 0.3 * Math.exp(-(temperature - 35) / 10);
        }

        // Fattore umidità (critico sopra 65%)
        if (humidity > 65) {
            growthRate *= (1 + (humidity - 65) * 0.05);
        } else if (humidity > 55) {
            growthRate *= 0.5;
        } else {
            growthRate *= 0.1; // Ambiente secco = basso rischio biologico
        }

        // Fattore qualità aria
        growthRate *= (1.1 - this.environment.airQuality);

        // Fattore materiale (pelle e pergamena più vulnerabili)
        const materialFactor = {
            'parchment': 1.5,
            'leather': 1.3,
            'rag_paper': 0.8,
            'wood_pulp': 1.0,
            'mixed': 1.1
        };
        growthRate *= materialFactor[this.bookProperties.material] || 1;

        // Calcola incremento degrado
        const increment = growthRate * deltaTime * 0.5;

        return Math.max(0, increment);
    }

    /**
     * Calcola il tasso di degrado chimico
     * Basato su equazione di Arrhenius e idrolisi acida
     */
    calculateChemicalDegradation(deltaTime) {
        const { temperature, humidity } = this.environment;
        const { paperPH, age } = this.bookProperties;
        const { activationEnergy, preExponentialFactor, gasConstant } = this.arrheniusConstants;

        // Temperatura in Kelvin
        const tempK = temperature + 273.15;

        // Tasso di reazione base (Arrhenius)
        const arrheniusRate = preExponentialFactor * Math.exp(-activationEnergy / (gasConstant * tempK));

        // Normalizza il tasso per scala pratica
        let degradationRate = arrheniusRate * 1e-10;

        // Effetto pH (carta acida degrada più velocemente)
        // Modello: tasso raddoppia per ogni unità di pH sotto 6.5
        if (paperPH < 6.5) {
            degradationRate *= Math.pow(2, (6.5 - paperPH));
        } else if (paperPH > 7.5) {
            degradationRate *= 0.7; // Carta alcalina più stabile
        }

        // Effetto umidità su idrolisi
        // L'acqua catalizza l'idrolisi della cellulosa
        const humidityFactor = 0.5 + (humidity / 100) * 0.8;
        degradationRate *= humidityFactor;

        // Effetto età (carta già degradata degrada più velocemente)
        const ageFactor = 1 + Math.log10(1 + age / 100) * 0.3;
        degradationRate *= ageFactor;

        // Tipo di carta
        const paperFactor = {
            'rag_paper': 0.6,      // Carta di stracci più stabile
            'wood_pulp': 1.5,      // Carta di pasta di legno più acida
            'parchment': 0.4,      // Pergamena molto stabile
            'mixed': 1.0
        };
        degradationRate *= paperFactor[this.bookProperties.material] || 1;

        // Tipo di inchiostro (ferro-gallico può causare corrosione)
        if (this.bookProperties.inkType === 'iron_gall') {
            degradationRate *= 1.2;
        }

        const increment = degradationRate * deltaTime * 100;

        return Math.max(0, increment);
    }

    /**
     * Calcola il tasso di degrado meccanico
     * Include usura, stress fisico, movimentazione
     */
    calculateMechanicalDegradation(deltaTime) {
        const { temperature, humidity } = this.environment;
        const { age } = this.bookProperties;

        let degradationRate = 0.01; // Tasso base molto basso (degrado passivo)

        // Fluttuazioni di temperatura/umidità causano stress
        // Simuliamo fluttuazioni casuali
        const tempFluctuation = Math.sin(Date.now() / 10000) * 2;
        const humidityFluctuation = Math.cos(Date.now() / 8000) * 5;

        // Stress da espansione/contrazione termica
        if (Math.abs(tempFluctuation) > 1) {
            degradationRate += Math.abs(tempFluctuation) * 0.01;
        }

        // Stress da variazioni umidità (carta si espande/contrae)
        if (Math.abs(humidityFluctuation) > 3) {
            degradationRate += Math.abs(humidityFluctuation) * 0.005;
        }

        // Umidità estrema causa fragilità
        if (humidity < 30) {
            degradationRate += (30 - humidity) * 0.003; // Carta secca = fragile
        } else if (humidity > 70) {
            degradationRate += (humidity - 70) * 0.002; // Carta umida = deformazioni
        }

        // Fattore età (materiali vecchi più fragili)
        const ageFactor = 1 + (age / 200) * 0.5;
        degradationRate *= ageFactor;

        // Tipo rilegatura
        const bindingFactor = {
            'leather': 0.8,
            'vellum': 0.7,
            'cloth': 1.2,
            'paper': 1.5
        };
        degradationRate *= bindingFactor[this.bookProperties.binding] || 1;

        const increment = degradationRate * deltaTime * 0.3;

        return Math.max(0, increment);
    }

    /**
     * Calcola il tasso di degrado fotochimico
     * Basato su esposizione alla luce e legge di reciprocità
     */
    calculatePhotochemicalDegradation(deltaTime) {
        const { light } = this.environment;
        const { age, material } = this.bookProperties;

        // Nessun degrado al buio
        if (light <= 0) return 0;

        // Modello dose-risposta (legge di reciprocità)
        // Danno = k * I * t (intensità * tempo)
        let degradationRate = 0;

        // Soglia di sicurezza: 50 lux per materiali sensibili
        const safeThreshold = 50;

        if (light > safeThreshold) {
            // Danno proporzionale alla luce in eccesso
            degradationRate = (light - safeThreshold) * 0.001;

            // Effetto cumulativo - materiali già esposti sono più sensibili
            const exposureFactor = 1 + (this.degradation.photochemical / 100);
            degradationRate *= exposureFactor;
        } else {
            // Anche sotto soglia c'è un minimo effetto
            degradationRate = light * 0.0001;
        }

        // Sensibilità del materiale
        const sensitivityFactor = {
            'parchment': 0.7,
            'rag_paper': 1.0,
            'wood_pulp': 1.3,    // Lignina molto fotosensibile
            'mixed': 1.1
        };
        degradationRate *= sensitivityFactor[material] || 1;

        // Inchiostri organici sbiadiscono più facilmente
        if (this.bookProperties.inkType === 'pigment') {
            degradationRate *= 0.7;
        }

        // Effetto UV (stimato, non misurato direttamente)
        // Luce naturale ha più UV di quella artificiale
        const uvFactor = 1.2;
        degradationRate *= uvFactor;

        const increment = degradationRate * deltaTime * 0.5;

        return Math.max(0, increment);
    }

    /**
     * Esegue un ciclo di simulazione
     */
    simulate(deltaTime) {
        // Calcola incrementi per ogni tipo di degrado
        const bioIncrement = this.calculateBiologicalDegradation(deltaTime);
        const chemIncrement = this.calculateChemicalDegradation(deltaTime);
        const mechIncrement = this.calculateMechanicalDegradation(deltaTime);
        const photoIncrement = this.calculatePhotochemicalDegradation(deltaTime);

        // Aggiorna livelli (max 100%)
        this.degradation.biological = Math.min(100, this.degradation.biological + bioIncrement);
        this.degradation.chemical = Math.min(100, this.degradation.chemical + chemIncrement);
        this.degradation.mechanical = Math.min(100, this.degradation.mechanical + mechIncrement);
        this.degradation.photochemical = Math.min(100, this.degradation.photochemical + photoIncrement);

        // Aggiorna tempo simulato
        this.elapsedYears += deltaTime;

        // Aggiorna storico (campiona ogni 5 anni simulati)
        const lastRecordedTime = this.history.time[this.history.time.length - 1];
        if (this.elapsedYears - lastRecordedTime >= 5) {
            this.history.time.push(Math.round(this.elapsedYears));
            this.history.biological.push(this.degradation.biological);
            this.history.chemical.push(this.degradation.chemical);
            this.history.mechanical.push(this.degradation.mechanical);
            this.history.photochemical.push(this.degradation.photochemical);
            this.history.total.push(this.getTotalDegradation());

            // Limita storico a 100 punti
            if (this.history.time.length > 100) {
                Object.keys(this.history).forEach(key => {
                    this.history[key].shift();
                });
            }
        }

        // Callback aggiornamento
        if (this.onUpdate) {
            this.onUpdate(this.getState());
        }

        // Controlla soglie critiche
        this.checkDegradationThresholds();
    }

    /**
     * Avvia la simulazione temporale
     */
    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        const fps = 30;
        const interval = 1000 / fps;

        this.simulationInterval = setInterval(() => {
            const deltaTime = this.simulationSpeed / fps;
            this.simulate(deltaTime);
        }, interval);
    }

    /**
     * Mette in pausa la simulazione
     */
    pause() {
        this.isRunning = false;
        if (this.simulationInterval) {
            clearInterval(this.simulationInterval);
            this.simulationInterval = null;
        }
    }

    /**
     * Resetta la simulazione
     */
    reset() {
        this.pause();

        this.degradation = {
            biological: 5,
            chemical: 10,
            mechanical: 5,
            photochemical: 5
        };

        this.history = {
            time: [0],
            biological: [5],
            chemical: [10],
            mechanical: [5],
            photochemical: [5],
            total: [6.25]
        };

        this.elapsedYears = 0;

        if (this.onUpdate) {
            this.onUpdate(this.getState());
        }
    }

    /**
     * Imposta la velocità di simulazione
     */
    setSpeed(yearsPerSecond) {
        this.simulationSpeed = yearsPerSecond;
    }

    /**
     * Calcola il degrado totale pesato
     */
    getTotalDegradation() {
        // Pesi basati su impatto sulla conservazione
        const weights = {
            biological: 0.25,
            chemical: 0.35,
            mechanical: 0.20,
            photochemical: 0.20
        };

        let total = 0;
        Object.keys(weights).forEach(key => {
            total += this.degradation[key] * weights[key];
        });

        return total;
    }

    /**
     * Restituisce lo stato corrente della simulazione
     */
    getState() {
        return {
            environment: { ...this.environment },
            bookProperties: { ...this.bookProperties },
            degradation: { ...this.degradation },
            totalDegradation: this.getTotalDegradation(),
            elapsedYears: this.elapsedYears,
            currentYear: this.startYear + Math.floor(this.elapsedYears),
            isRunning: this.isRunning,
            history: this.history
        };
    }

    /**
     * Verifica le soglie ambientali e genera avvisi
     */
    checkThresholds() {
        const alerts = [];
        const { temperature, humidity, light } = this.environment;
        const { paperPH } = this.bookProperties;

        // Controllo temperatura
        if (temperature < this.thresholds.temperature.acceptable.min) {
            alerts.push({
                type: 'warning',
                title: 'Temperatura troppo bassa',
                message: `${temperature}°C è sotto il minimo accettabile (${this.thresholds.temperature.acceptable.min}°C). Rischio di condensa.`
            });
        } else if (temperature > this.thresholds.temperature.acceptable.max) {
            alerts.push({
                type: 'danger',
                title: 'Temperatura troppo alta',
                message: `${temperature}°C accelera significativamente il degrado chimico e favorisce la crescita biologica.`
            });
        } else if (temperature < this.thresholds.temperature.optimal.min ||
                   temperature > this.thresholds.temperature.optimal.max) {
            alerts.push({
                type: 'info',
                title: 'Temperatura non ottimale',
                message: `Ideale: ${this.thresholds.temperature.optimal.min}-${this.thresholds.temperature.optimal.max}°C`
            });
        }

        // Controllo umidità
        if (humidity < this.thresholds.humidity.acceptable.min) {
            alerts.push({
                type: 'warning',
                title: 'Umidità troppo bassa',
                message: `${humidity}% RH causa fragilità e screpolature nei materiali.`
            });
        } else if (humidity > this.thresholds.humidity.acceptable.max) {
            alerts.push({
                type: 'danger',
                title: 'Umidità troppo alta',
                message: `${humidity}% RH favorisce muffe, batteri e deformazioni.`
            });
        } else if (humidity < this.thresholds.humidity.optimal.min ||
                   humidity > this.thresholds.humidity.optimal.max) {
            alerts.push({
                type: 'info',
                title: 'Umidità non ottimale',
                message: `Ideale: ${this.thresholds.humidity.optimal.min}-${this.thresholds.humidity.optimal.max}% RH`
            });
        }

        // Controllo luce
        if (light > this.thresholds.light.maximum) {
            alerts.push({
                type: 'danger',
                title: 'Esposizione luce eccessiva',
                message: `${light} lux supera il limite sicuro. Danno fotochimico in corso.`
            });
        } else if (light > this.thresholds.light.optimal) {
            alerts.push({
                type: 'warning',
                title: 'Luce sopra la soglia raccomandata',
                message: `Consigliato: max ${this.thresholds.light.optimal} lux per materiali sensibili.`
            });
        }

        // Controllo pH
        if (paperPH < this.thresholds.ph.critical) {
            alerts.push({
                type: 'danger',
                title: 'Carta fortemente acida',
                message: `pH ${paperPH} indica degrado chimico avanzato. Necessaria deacidificazione.`
            });
        } else if (paperPH < this.thresholds.ph.optimal.min) {
            alerts.push({
                type: 'warning',
                title: 'Carta acida',
                message: `pH ${paperPH} accelera l'idrolisi della cellulosa.`
            });
        }

        if (this.onAlert && alerts.length > 0) {
            this.onAlert(alerts);
        }

        return alerts;
    }

    /**
     * Verifica soglie di degrado critiche
     */
    checkDegradationThresholds() {
        const alerts = [];

        Object.entries(this.degradation).forEach(([type, level]) => {
            if (level >= 75) {
                alerts.push({
                    type: 'danger',
                    title: `Degrado ${this.getTypeName(type)} critico`,
                    message: `Livello ${level.toFixed(1)}%. Intervento urgente richiesto.`
                });
            } else if (level >= 50) {
                alerts.push({
                    type: 'warning',
                    title: `Degrado ${this.getTypeName(type)} significativo`,
                    message: `Livello ${level.toFixed(1)}%. Pianificare intervento conservativo.`
                });
            }
        });

        const total = this.getTotalDegradation();
        if (total >= 80) {
            alerts.push({
                type: 'danger',
                title: 'Stato conservazione critico',
                message: `Degrado complessivo ${total.toFixed(1)}%. Rischio perdita irreversibile.`
            });
        }

        if (this.onAlert && alerts.length > 0) {
            this.onAlert(alerts);
        }
    }

    getTypeName(type) {
        const names = {
            biological: 'Biologico',
            chemical: 'Chimico',
            mechanical: 'Meccanico',
            photochemical: 'Fotochimico'
        };
        return names[type] || type;
    }

    /**
     * Previsione degrado futuro basata su condizioni attuali
     */
    predictFutureDegradation(years) {
        const predictions = [];
        const currentState = { ...this.degradation };
        const step = years / 10; // 10 punti di previsione

        for (let i = 0; i <= 10; i++) {
            const time = i * step;
            const futureState = {};

            Object.keys(currentState).forEach(key => {
                // Modello previsivo semplificato (crescita lineare + fattore di accelerazione)
                let rate;
                switch (key) {
                    case 'biological':
                        rate = this.calculateBiologicalDegradation(1);
                        break;
                    case 'chemical':
                        rate = this.calculateChemicalDegradation(1);
                        break;
                    case 'mechanical':
                        rate = this.calculateMechanicalDegradation(1);
                        break;
                    case 'photochemical':
                        rate = this.calculatePhotochemicalDegradation(1);
                        break;
                }

                // Proiezione con saturazione
                const projected = currentState[key] + rate * time;
                futureState[key] = Math.min(100, projected);
            });

            predictions.push({
                year: this.startYear + this.elapsedYears + time,
                ...futureState,
                total: Object.values(futureState).reduce((a, b) => a + b, 0) / 4
            });
        }

        return predictions;
    }

    /**
     * Calcola aspettativa di vita rimanente
     */
    calculateLifeExpectancy() {
        const total = this.getTotalDegradation();
        const criticalThreshold = 90;

        if (total >= criticalThreshold) {
            return 0;
        }

        // Calcola tasso medio di degrado
        const avgRate = (
            this.calculateBiologicalDegradation(1) +
            this.calculateChemicalDegradation(1) +
            this.calculateMechanicalDegradation(1) +
            this.calculatePhotochemicalDegradation(1)
        ) / 4;

        if (avgRate <= 0) {
            return Infinity;
        }

        const yearsRemaining = (criticalThreshold - total) / avgRate;

        return Math.round(yearsRemaining);
    }

    /**
     * Suggerimenti per migliorare la conservazione
     */
    getConservationRecommendations() {
        const recommendations = [];
        const { temperature, humidity, light } = this.environment;
        const { paperPH } = this.bookProperties;

        // Temperatura
        if (temperature > 20) {
            recommendations.push({
                priority: 'alta',
                action: 'Ridurre la temperatura',
                target: '16-20°C',
                impact: 'Rallenta il degrado chimico del 50% per ogni 5°C in meno'
            });
        }

        // Umidità
        if (humidity > 55) {
            recommendations.push({
                priority: 'alta',
                action: 'Ridurre l\'umidità',
                target: '45-55% RH',
                impact: 'Previene crescita biologica e deformazioni'
            });
        } else if (humidity < 40) {
            recommendations.push({
                priority: 'media',
                action: 'Aumentare l\'umidità',
                target: '45-55% RH',
                impact: 'Previene fragilità e screpolature'
            });
        }

        // Luce
        if (light > 50) {
            recommendations.push({
                priority: light > 200 ? 'critica' : 'alta',
                action: 'Ridurre l\'esposizione alla luce',
                target: 'Max 50 lux',
                impact: 'Previene sbiadimento e degrado fotochimico'
            });
        }

        // pH
        if (paperPH < 6) {
            recommendations.push({
                priority: 'alta',
                action: 'Considerare trattamento di deacidificazione',
                target: 'pH 7-8',
                impact: 'Estende significativamente la vita del documento'
            });
        }

        // Raccomandazioni generali basate su degrado
        if (this.degradation.biological > 30) {
            recommendations.push({
                priority: 'alta',
                action: 'Trattamento antifungino e disinfestazione',
                target: 'Eliminare agenti biologici',
                impact: 'Blocca diffusione del danno'
            });
        }

        if (this.degradation.mechanical > 40) {
            recommendations.push({
                priority: 'media',
                action: 'Intervento di restauro meccanico',
                target: 'Consolidamento strutturale',
                impact: 'Previene ulteriori danni fisici'
            });
        }

        return recommendations;
    }
}

// Export per uso globale
window.DegradationSimulator = DegradationSimulator;
