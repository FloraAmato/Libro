/**
 * BookModel.js - Modello 3D del Libro Antico
 * Gestisce la creazione e manipolazione del modello 3D del libro
 */

class BookModel {
    constructor(canvas) {
        this.canvas = canvas;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.book = null;
        this.pages = [];
        this.cover = null;
        this.spine = null;
        this.backCover = null;

        // Materiali per diverse visualizzazioni
        this.materials = {
            normal: {},
            heatmap: {},
            damage: {},
            xray: {}
        };

        // Stato del degrado per zone
        this.degradationZones = {
            coverFront: { bio: 0, chem: 0, mech: 0, photo: 0 },
            coverBack: { bio: 0, chem: 0, mech: 0, photo: 0 },
            spine: { bio: 0, chem: 0, mech: 0, photo: 0 },
            pages: []
        };

        // Texture dinamiche per heat map
        this.heatmapTextures = {};

        this.currentVisualization = 'normal';
        this.bookAge = 200;

        this.init();
    }

    init() {
        this.setupScene();
        this.setupCamera();
        this.setupRenderer();
        this.setupLights();
        this.setupControls();
        this.createBook();
        this.animate();

        // Gestione resize
        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a2e);

        // Aggiungi nebbia per profondità
        this.scene.fog = new THREE.Fog(0x1a1a2e, 10, 50);
    }

    setupCamera() {
        const aspect = this.canvas.clientWidth / this.canvas.clientHeight;
        this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
        this.camera.position.set(5, 4, 8);
        this.camera.lookAt(0, 0, 0);
    }

    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
    }

    setupLights() {
        // Luce ambiente
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        // Luce principale (simula illuminazione museale)
        const mainLight = new THREE.DirectionalLight(0xfff5e6, 0.8);
        mainLight.position.set(5, 10, 5);
        mainLight.castShadow = true;
        mainLight.shadow.mapSize.width = 2048;
        mainLight.shadow.mapSize.height = 2048;
        mainLight.shadow.camera.near = 0.5;
        mainLight.shadow.camera.far = 50;
        this.scene.add(mainLight);
        this.mainLight = mainLight;

        // Luce di riempimento
        const fillLight = new THREE.DirectionalLight(0xe6f0ff, 0.3);
        fillLight.position.set(-5, 5, -5);
        this.scene.add(fillLight);

        // Luce spot per enfatizzare il libro
        const spotLight = new THREE.SpotLight(0xffffff, 0.5);
        spotLight.position.set(0, 10, 0);
        spotLight.angle = Math.PI / 6;
        spotLight.penumbra = 0.3;
        spotLight.castShadow = true;
        this.scene.add(spotLight);
    }

    setupControls() {
        this.controls = new THREE.OrbitControls(this.camera, this.canvas);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 3;
        this.controls.maxDistance = 20;
        this.controls.maxPolarAngle = Math.PI / 1.5;
    }

    createBook() {
        this.book = new THREE.Group();

        // Dimensioni del libro (proporzionate a un libro antico)
        const bookWidth = 3;
        const bookHeight = 4;
        const bookDepth = 0.8;
        const coverThickness = 0.08;
        const pageThickness = 0.02;

        // Crea materiali base
        this.createMaterials();

        // Copertina anteriore
        this.cover = this.createCover(bookWidth, bookHeight, coverThickness, 'front');
        this.cover.position.z = bookDepth / 2;
        this.book.add(this.cover);

        // Copertina posteriore
        this.backCover = this.createCover(bookWidth, bookHeight, coverThickness, 'back');
        this.backCover.position.z = -bookDepth / 2;
        this.book.add(this.backCover);

        // Dorso
        this.spine = this.createSpine(coverThickness * 2, bookHeight, bookDepth);
        this.spine.position.x = -bookWidth / 2;
        this.book.add(this.spine);

        // Pagine (blocco)
        const pagesBlock = this.createPagesBlock(bookWidth - 0.2, bookHeight - 0.1, bookDepth - coverThickness * 2);
        this.book.add(pagesBlock);

        // Pagine individuali per animazione
        this.createIndividualPages(bookWidth - 0.3, bookHeight - 0.2, pageThickness, 20);

        // Aggiungi dettagli decorativi
        this.addDecorations();

        // Aggiungi nervi al dorso
        this.addSpineRibs();

        // Posiziona il libro
        this.book.rotation.x = -0.1;
        this.scene.add(this.book);

        // Piedistallo
        this.createPedestal();
    }

    createMaterials() {
        // Texture procedurale per la pelle della copertina
        const leatherCanvas = document.createElement('canvas');
        leatherCanvas.width = 512;
        leatherCanvas.height = 512;
        const leatherCtx = leatherCanvas.getContext('2d');

        // Base color
        leatherCtx.fillStyle = '#5d4037';
        leatherCtx.fillRect(0, 0, 512, 512);

        // Aggiungi texture grana
        for (let i = 0; i < 5000; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const size = Math.random() * 2;
            leatherCtx.fillStyle = `rgba(0,0,0,${Math.random() * 0.2})`;
            leatherCtx.fillRect(x, y, size, size);
        }

        const leatherTexture = new THREE.CanvasTexture(leatherCanvas);
        leatherTexture.wrapS = THREE.RepeatWrapping;
        leatherTexture.wrapT = THREE.RepeatWrapping;

        // Materiale copertina (pelle invecchiata)
        this.materials.normal.cover = new THREE.MeshStandardMaterial({
            map: leatherTexture,
            color: 0x5d4037,
            roughness: 0.8,
            metalness: 0.1,
            bumpScale: 0.02
        });

        // Texture per le pagine
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = 256;
        pageCanvas.height = 256;
        const pageCtx = pageCanvas.getContext('2d');

        // Carta ingiallita
        pageCtx.fillStyle = '#f5f0e1';
        pageCtx.fillRect(0, 0, 256, 256);

        // Macchie d'età
        for (let i = 0; i < 50; i++) {
            const x = Math.random() * 256;
            const y = Math.random() * 256;
            const size = Math.random() * 20 + 5;
            pageCtx.fillStyle = `rgba(139, 119, 101, ${Math.random() * 0.1})`;
            pageCtx.beginPath();
            pageCtx.arc(x, y, size, 0, Math.PI * 2);
            pageCtx.fill();
        }

        const pageTexture = new THREE.CanvasTexture(pageCanvas);

        this.materials.normal.pages = new THREE.MeshStandardMaterial({
            map: pageTexture,
            color: 0xf5f0e1,
            roughness: 0.9,
            metalness: 0
        });

        // Materiale dorso
        this.materials.normal.spine = new THREE.MeshStandardMaterial({
            map: leatherTexture,
            color: 0x4a3728,
            roughness: 0.7,
            metalness: 0.1
        });

        // Materiale oro per decorazioni
        this.materials.normal.gold = new THREE.MeshStandardMaterial({
            color: 0xffd700,
            roughness: 0.3,
            metalness: 0.8
        });

        // Crea materiali per le altre modalità di visualizzazione
        this.createHeatmapMaterials();
        this.createDamageMaterials();
        this.createXrayMaterials();
    }

    createHeatmapMaterials() {
        // Canvas per heat map dinamica
        const heatmapCanvas = document.createElement('canvas');
        heatmapCanvas.width = 512;
        heatmapCanvas.height = 512;
        this.heatmapCanvas = heatmapCanvas;
        this.heatmapCtx = heatmapCanvas.getContext('2d');

        this.updateHeatmap(0);

        this.heatmapTexture = new THREE.CanvasTexture(heatmapCanvas);

        this.materials.heatmap.cover = new THREE.MeshBasicMaterial({
            map: this.heatmapTexture,
            transparent: true,
            opacity: 0.9
        });

        this.materials.heatmap.pages = this.materials.heatmap.cover.clone();
        this.materials.heatmap.spine = this.materials.heatmap.cover.clone();
    }

    createDamageMaterials() {
        // Materiale per visualizzazione danni
        this.materials.damage.cover = new THREE.MeshStandardMaterial({
            color: 0x666666,
            roughness: 0.9,
            metalness: 0,
            wireframe: false
        });

        this.materials.damage.pages = this.materials.damage.cover.clone();
        this.materials.damage.spine = this.materials.damage.cover.clone();
    }

    createXrayMaterials() {
        // Materiale X-Ray per vedere struttura interna
        this.materials.xray.cover = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });

        this.materials.xray.pages = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.5,
            wireframe: true
        });

        this.materials.xray.spine = new THREE.MeshBasicMaterial({
            color: 0xff00ff,
            transparent: true,
            opacity: 0.4,
            wireframe: true
        });
    }

    updateHeatmap(degradationLevel) {
        const ctx = this.heatmapCtx;
        const width = 512;
        const height = 512;

        // Crea gradiente basato sul livello di degrado
        ctx.clearRect(0, 0, width, height);

        // Genera pattern di degrado non uniforme
        for (let y = 0; y < height; y += 8) {
            for (let x = 0; x < width; x += 8) {
                // Calcola degrado locale con variazione
                const edgeFactor = this.getEdgeDegradation(x, y, width, height);
                const randomFactor = (Math.sin(x * 0.1) * Math.cos(y * 0.1) + 1) * 0.5;
                const cornerFactor = this.getCornerDegradation(x, y, width, height);

                let localDeg = degradationLevel * (0.5 + edgeFactor * 0.3 + randomFactor * 0.2 + cornerFactor * 0.3);
                localDeg = Math.min(100, Math.max(0, localDeg));

                const color = this.getDegradationColor(localDeg);
                ctx.fillStyle = color;
                ctx.fillRect(x, y, 8, 8);
            }
        }

        if (this.heatmapTexture) {
            this.heatmapTexture.needsUpdate = true;
        }
    }

    getEdgeDegradation(x, y, width, height) {
        const edgeDistance = Math.min(x, y, width - x, height - y);
        const maxDistance = Math.min(width, height) / 4;
        return 1 - Math.min(edgeDistance / maxDistance, 1);
    }

    getCornerDegradation(x, y, width, height) {
        const corners = [
            { x: 0, y: 0 },
            { x: width, y: 0 },
            { x: 0, y: height },
            { x: width, y: height }
        ];

        let minDist = Infinity;
        corners.forEach(corner => {
            const dist = Math.sqrt((x - corner.x) ** 2 + (y - corner.y) ** 2);
            minDist = Math.min(minDist, dist);
        });

        const maxDist = Math.sqrt(width ** 2 + height ** 2) / 4;
        return 1 - Math.min(minDist / maxDist, 1);
    }

    getDegradationColor(level) {
        // Scala colori: verde (buono) -> giallo -> arancione -> rosso (critico)
        if (level < 25) {
            return `rgb(${Math.round(level * 4)}, 200, 50)`;
        } else if (level < 50) {
            return `rgb(200, ${Math.round(200 - (level - 25) * 4)}, 50)`;
        } else if (level < 75) {
            return `rgb(${Math.round(200 + (level - 50) * 2)}, ${Math.round(100 - (level - 50) * 2)}, 50)`;
        } else {
            return `rgb(255, ${Math.round(50 - (level - 75) * 2)}, ${Math.round(50 - (level - 75) * 2)})`;
        }
    }

    createCover(width, height, thickness, side) {
        const coverGroup = new THREE.Group();

        // Geometria copertina con bordi arrotondati
        const coverGeometry = new THREE.BoxGeometry(width, height, thickness);
        const cover = new THREE.Mesh(coverGeometry, this.materials.normal.cover);
        cover.castShadow = true;
        cover.receiveShadow = true;
        cover.userData = { type: 'cover', side: side };
        coverGroup.add(cover);

        // Bordo decorativo
        const borderGeometry = new THREE.BoxGeometry(width - 0.2, height - 0.2, thickness + 0.01);
        const borderMaterial = new THREE.MeshStandardMaterial({
            color: 0x8b7355,
            roughness: 0.6,
            metalness: 0.2
        });
        const border = new THREE.Mesh(borderGeometry, borderMaterial);
        border.position.z = side === 'front' ? 0.01 : -0.01;
        coverGroup.add(border);

        return coverGroup;
    }

    createSpine(width, height, depth) {
        const spineGroup = new THREE.Group();

        // Corpo del dorso con curvatura
        const spineGeometry = new THREE.BoxGeometry(width, height, depth);
        const spine = new THREE.Mesh(spineGeometry, this.materials.normal.spine);
        spine.castShadow = true;
        spine.receiveShadow = true;
        spine.userData = { type: 'spine' };
        spineGroup.add(spine);

        return spineGroup;
    }

    addSpineRibs() {
        const ribCount = 5;
        const ribSpacing = 3.2 / (ribCount + 1);

        for (let i = 1; i <= ribCount; i++) {
            const ribGeometry = new THREE.BoxGeometry(0.2, 0.08, 0.85);
            const rib = new THREE.Mesh(ribGeometry, this.materials.normal.gold);
            rib.position.set(-1.5 - 0.05, 2 - i * ribSpacing - 0.4, 0);
            rib.castShadow = true;
            this.book.add(rib);
        }

        // Titolo sul dorso
        const titleGeometry = new THREE.PlaneGeometry(0.6, 0.15);
        const titleMaterial = new THREE.MeshBasicMaterial({
            color: 0xffd700,
            side: THREE.DoubleSide
        });
        const title = new THREE.Mesh(titleGeometry, titleMaterial);
        title.position.set(-1.58, 0.5, 0);
        title.rotation.y = -Math.PI / 2;
        this.book.add(title);
    }

    createPagesBlock(width, height, depth) {
        const pagesGroup = new THREE.Group();

        // Blocco principale delle pagine
        const blockGeometry = new THREE.BoxGeometry(width, height, depth);
        const block = new THREE.Mesh(blockGeometry, this.materials.normal.pages);
        block.castShadow = true;
        block.receiveShadow = true;
        block.userData = { type: 'pagesBlock' };
        block.position.x = 0.05;
        pagesGroup.add(block);

        // Aggiungi texture bordi pagine
        const edgeGeometry = new THREE.BoxGeometry(0.02, height, depth);
        const edgeMaterial = new THREE.MeshStandardMaterial({
            color: 0xe8dcc8,
            roughness: 0.95
        });

        // Bordo destro
        const rightEdge = new THREE.Mesh(edgeGeometry, edgeMaterial);
        rightEdge.position.set(width / 2 + 0.06, 0, 0);
        pagesGroup.add(rightEdge);

        return pagesGroup;
    }

    createIndividualPages(width, height, thickness, count) {
        this.pages = [];
        const spacing = 0.6 / count;

        for (let i = 0; i < count; i++) {
            const pageGeometry = new THREE.PlaneGeometry(width, height);
            const pageMaterial = new THREE.MeshStandardMaterial({
                color: 0xf5f0e1,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.9
            });

            const page = new THREE.Mesh(pageGeometry, pageMaterial);
            page.position.z = (count / 2 - i) * spacing * 0.5;
            page.position.x = 0.05;
            page.rotation.y = 0;
            page.userData = { type: 'page', index: i };
            page.visible = false; // Nascoste di default

            this.pages.push(page);
            this.book.add(page);

            // Inizializza degrado per pagina
            this.degradationZones.pages.push({
                bio: Math.random() * 5,
                chem: Math.random() * 5,
                mech: Math.random() * 3,
                photo: Math.random() * 5
            });
        }
    }

    addDecorations() {
        // Angoli decorativi in metallo
        const cornerGeometry = new THREE.BoxGeometry(0.3, 0.3, 0.12);
        const corners = [
            { x: 1.2, y: 1.7 },
            { x: -1.2, y: 1.7 },
            { x: 1.2, y: -1.7 },
            { x: -1.2, y: -1.7 }
        ];

        corners.forEach(pos => {
            const corner = new THREE.Mesh(cornerGeometry, this.materials.normal.gold);
            corner.position.set(pos.x, pos.y, 0.45);
            corner.castShadow = true;
            this.book.add(corner);
        });

        // Medaglione centrale
        const medallionGeometry = new THREE.CircleGeometry(0.4, 32);
        const medallion = new THREE.Mesh(medallionGeometry, this.materials.normal.gold);
        medallion.position.set(0, 0, 0.46);
        this.book.add(medallion);

        // Anello medaglione
        const ringGeometry = new THREE.RingGeometry(0.35, 0.45, 32);
        const ring = new THREE.Mesh(ringGeometry, this.materials.normal.gold);
        ring.position.set(0, 0, 0.465);
        this.book.add(ring);
    }

    createPedestal() {
        // Base di appoggio
        const pedestalGeometry = new THREE.CylinderGeometry(2.5, 3, 0.3, 32);
        const pedestalMaterial = new THREE.MeshStandardMaterial({
            color: 0x2c2c2c,
            roughness: 0.3,
            metalness: 0.7
        });
        const pedestal = new THREE.Mesh(pedestalGeometry, pedestalMaterial);
        pedestal.position.y = -2.3;
        pedestal.receiveShadow = true;
        this.scene.add(pedestal);

        // Piano d'appoggio
        const planeGeometry = new THREE.PlaneGeometry(20, 20);
        const planeMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a2e,
            roughness: 0.8
        });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        plane.position.y = -2.45;
        plane.receiveShadow = true;
        this.scene.add(plane);
    }

    // Metodi per cambio visualizzazione
    setVisualization(mode) {
        this.currentVisualization = mode;

        const materialSet = this.materials[mode] || this.materials.normal;

        this.book.traverse((child) => {
            if (child.isMesh) {
                const type = child.userData.type;
                if (type === 'cover' || type === 'pagesBlock') {
                    if (materialSet.cover) {
                        child.material = materialSet.cover;
                    }
                } else if (type === 'spine') {
                    if (materialSet.spine) {
                        child.material = materialSet.spine;
                    }
                } else if (type === 'page') {
                    if (materialSet.pages) {
                        child.material = materialSet.pages;
                    }
                }
            }
        });

        // Mostra/nascondi legenda
        const legend = document.getElementById('heatmap-legend');
        if (legend) {
            legend.style.display = mode === 'heatmap' ? 'block' : 'none';
        }
    }

    // Metodi per controllo camera
    setCameraView(view) {
        const duration = 1000;
        const startPos = this.camera.position.clone();
        const startTime = Date.now();

        let targetPos;
        switch (view) {
            case 'front':
                targetPos = new THREE.Vector3(0, 0, 10);
                break;
            case 'back':
                targetPos = new THREE.Vector3(0, 0, -10);
                break;
            case 'spine':
                targetPos = new THREE.Vector3(-10, 0, 0);
                break;
            case 'top':
                targetPos = new THREE.Vector3(0, 10, 0.1);
                break;
            default:
                targetPos = new THREE.Vector3(5, 4, 8);
        }

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = this.easeOutCubic(progress);

            this.camera.position.lerpVectors(startPos, targetPos, eased);
            this.camera.lookAt(0, 0, 0);

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    resetView() {
        this.setCameraView('default');
    }

    // Aggiornamento stato degrado visivo
    updateDegradationVisuals(totalDegradation) {
        // Aggiorna heat map
        this.updateHeatmap(totalDegradation);

        // Aggiorna colore materiali in base al degrado
        if (this.currentVisualization === 'normal') {
            // Ingiallimento pagine
            const yellowFactor = Math.min(totalDegradation / 100, 1);
            const pageColor = new THREE.Color().lerpColors(
                new THREE.Color(0xf5f0e1),
                new THREE.Color(0xc4a35a),
                yellowFactor * 0.5
            );
            this.materials.normal.pages.color = pageColor;

            // Sbiadimento copertina
            const coverColor = new THREE.Color().lerpColors(
                new THREE.Color(0x5d4037),
                new THREE.Color(0x8b7355),
                yellowFactor * 0.3
            );
            this.materials.normal.cover.color = coverColor;
        }

        // Aggiorna materiali damage
        if (this.currentVisualization === 'damage') {
            this.updateDamageVisualization(totalDegradation);
        }
    }

    updateDamageVisualization(degradation) {
        // Crea texture con indicatori di danno
        const damageCanvas = document.createElement('canvas');
        damageCanvas.width = 512;
        damageCanvas.height = 512;
        const ctx = damageCanvas.getContext('2d');

        // Sfondo grigio
        ctx.fillStyle = '#666666';
        ctx.fillRect(0, 0, 512, 512);

        // Aggiungi indicatori di danno
        const damageCount = Math.floor(degradation / 5);

        for (let i = 0; i < damageCount; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const size = Math.random() * 30 + 10;

            ctx.fillStyle = `rgba(255, 0, 0, ${0.3 + Math.random() * 0.4})`;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        const damageTexture = new THREE.CanvasTexture(damageCanvas);
        this.materials.damage.cover.map = damageTexture;
        this.materials.damage.cover.needsUpdate = true;
    }

    // Aggiorna l'intensità della luce ambiente per simulazione
    updateLightIntensity(luxValue) {
        const intensity = Math.min(luxValue / 200, 2);
        this.mainLight.intensity = 0.5 + intensity * 0.5;
    }

    onWindowResize() {
        const container = this.canvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        this.controls.update();

        // Leggera rotazione automatica se non c'è interazione
        if (!this.controls.enabled) {
            this.book.rotation.y += 0.002;
        }

        this.renderer.render(this.scene, this.camera);
    }

    // Metodo per ottenere informazioni sulla parte del libro cliccata
    getClickedPart(event) {
        const rect = this.canvas.getBoundingClientRect();
        const mouse = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.camera);

        const intersects = raycaster.intersectObjects(this.book.children, true);

        if (intersects.length > 0) {
            return intersects[0].object.userData;
        }

        return null;
    }
}

// Export per uso globale
window.BookModel = BookModel;
