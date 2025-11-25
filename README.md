# Digital Twin - Stato di Conservazione Libro Antico

Sistema di simulazione e monitoraggio interattivo per la conservazione di libri antichi, basato su modelli matematici di degrado e standard internazionali di conservazione (ISO 11799, IFLA/UNESCO).

## Caratteristiche

### Visualizzazione 3D Interattiva
- Modello 3D dettagliato del libro con Three.js
- Rotazione e zoom con OrbitControls
- Viste predefinite (fronte, retro, dorso, alto)
- Dettagli realistici: rilegatura in pelle, nervi, decorazioni dorate

### Modalita di Visualizzazione
1. **Normale**: Aspetto realistico del libro
2. **Heat Map**: Mappa termica del degrado per zone
3. **Danni**: Evidenzia aree danneggiate con marcatori
4. **X-Ray**: Vista strutturale interna

### Simulazione del Degrado
Quattro tipi di degrado simulati con modelli matematici:

- **Biologico**: Crescita di funghi/batteri basata su temperatura e umidita
- **Chimico**: Idrolisi acida della cellulosa (equazione di Arrhenius)
- **Meccanico**: Stress da variazioni termo-igrometriche
- **Fotochimico**: Sbiadimento da esposizione luminosa

### Parametri Controllabili
- Temperatura (0-50 C)
- Umidita relativa (0-100%)
- Esposizione luminosa (0-1000 lux)
- pH della carta (3-9)
- Eta del libro (50-600 anni)

### Analisi e Previsioni
- Grafici evoluzione degrado nel tempo
- Distribuzione radar dei fattori di rischio
- Previsione conservazione futura
- Calcolo aspettativa di vita rimanente
- Sistema di avvisi e raccomandazioni

## Installazione

Nessuna installazione richiesta. Il progetto utilizza CDN per le dipendenze:
- Three.js r128
- Chart.js

### Avvio

Aprire `index.html` in un browser moderno (Chrome, Firefox, Edge, Safari).

Per sviluppo locale con server:
```bash
# Con Python
python -m http.server 8000

# Con Node.js
npx serve .
```

## Utilizzo

### Controlli 3D
- **Mouse sinistro + trascinamento**: Ruota vista
- **Mouse destro + trascinamento**: Panning
- **Scroll**: Zoom
- **Pulsanti vista**: Viste predefinite

### Tastiera
- `Spazio`: Play/Pausa simulazione
- `R`: Reset simulazione
- `1-4`: Cambia modalita visualizzazione

### Simulazione
1. Regolare i parametri ambientali con gli slider
2. Premere "Avvia" per iniziare la simulazione temporale
3. Osservare l'evoluzione del degrado nei grafici
4. Monitorare avvisi e raccomandazioni

## Architettura

```
src/
  js/
    BookModel.js          # Modello 3D Three.js
    DegradationSimulator.js  # Logica simulazione
    VisualizationManager.js  # Gestione viste
    ChartManager.js       # Grafici Chart.js
    AlertSystem.js        # Sistema avvisi
    main.js              # Controller principale
  css/
    style.css            # Stili UI
```

## Modelli Matematici

### Degrado Chimico (Arrhenius)
```
k = A * exp(-Ea / RT)
```
Dove:
- k: costante di velocita
- A: fattore pre-esponenziale
- Ea: energia di attivazione
- R: costante dei gas
- T: temperatura assoluta

### Fattori di Rischio Biologico
- Temperatura > 20C: aumento esponenziale
- Umidita > 65%: condizioni critiche per muffe
- Materiali organici (pelle, pergamena) piu vulnerabili

### Degrado Fotochimico
Basato sulla legge di reciprocita:
```
Danno = k * Intensita * Tempo
```
Soglia sicura: 50 lux per materiali sensibili

## Standard di Riferimento

- ISO 11799: Requisiti per conservazione archivi/biblioteche
- IFLA Principles for Care and Handling of Library Material
- Studi di Zou et al. sulla degradazione della carta

## Valori Ottimali di Conservazione

| Parametro | Range Ottimale | Accettabile |
|-----------|---------------|-------------|
| Temperatura | 16-20 C | 14-24 C |
| Umidita RH | 45-55% | 30-65% |
| Luce | < 50 lux | < 200 lux |
| pH carta | 6.5-8.5 | > 5.0 |

## Esportazione Dati

- **Report JSON**: Stato completo conservazione
- **Dati CSV**: Serie storica degrado
- **Screenshot**: Snapshot visualizzazione 3D

## Tecnologie Utilizzate

- **Three.js**: Rendering 3D WebGL
- **Chart.js**: Grafici interattivi
- **HTML5 Canvas**: Texture procedurali
- **CSS Grid/Flexbox**: Layout responsive

## Licenza

MIT License

## Autore

Digital Twin System - Conservazione Patrimonio Culturale
