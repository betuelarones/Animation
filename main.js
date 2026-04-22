// ==========================================
// 1. PRELOADER Y ANIMACIÓN INICIAL
// ==========================================
window.addEventListener('load', () => {
    // Simulamos carga para el efecto brutal
    let progress = 0;
    const progressText = document.getElementById('progress');
    const fillBar = document.getElementById('loader-fill');
    
    const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 10) + 5;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            
            // Ocultar preloader con Anime.js
            anime({
                targets: '#preloader',
                opacity: 0,
                duration: 800,
                easing: 'easeInOutQuad',
                complete: () => {
                    document.getElementById('preloader').style.display = 'none';
                    initScrollAnimations(); // Iniciar animaciones de revelado
                }
            });
        }
        progressText.innerText = progress + '%';
        fillBar.style.width = progress + '%';
    }, 100);
});

// ==========================================
// 2. INDICADOR DE SCROLL GLOBAl
// ==========================================
window.addEventListener('scroll', () => {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    document.getElementById("scroll-progress-bar").style.width = scrolled + "%";
});

// ==========================================
// 3. REVELADO AL SCROLL (INTERSECTION OBSERVER + ANIME.JS)
// ==========================================
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Animamos el elemento cuando entra en pantalla
                anime({
                    targets: entry.target,
                    translateY: [50, 0],
                    opacity: [0, 1],
                    duration: 1200,
                    easing: 'easeOutExpo'
                });
                // Dejamos de observar para que solo pase una vez
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    // Observar todas las zonas con clase .reveal-zone
    document.querySelectorAll('.reveal-zone').forEach((el) => {
        el.style.opacity = '0'; // Ocultar inicial
        observer.observe(el);
    });
}

// ==========================================
// 4. MOTOR 3D (THREE.JS)
// ==========================================
const canvas = document.getElementById('webgl-canvas');
const scene = new THREE.Scene();

// Configuración de Cámara y Renderizador
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 30;

const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// Variables para interactividad (LERP)
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;
const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - windowHalfX);
    mouseY = (event.clientY - windowHalfY);
});

// Crear una "Red Neuronal / Nube Constelación"
const group = new THREE.Group();
scene.add(group);

const particleCount = 150;
const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const particlesData = [];

// Posiciones aleatorias para los nodos
for (let i = 0; i < particleCount; i++) {
    const x = THREE.MathUtils.randFloatSpread(100);
    const y = THREE.MathUtils.randFloatSpread(100);
    const z = THREE.MathUtils.randFloatSpread(100);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    particlesData.push({
        velocity: new THREE.Vector3(-0.1 + Math.random() * 0.2, -0.1 + Math.random() * 0.2, -0.1 + Math.random() * 0.2),
        numConnections: 0
    });
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

// Nodos (Puntos)
const pMaterial = new THREE.PointsMaterial({
    color: 0x00ffcc,
    size: 0.5,
    blending: THREE.AdditiveBlending,
    transparent: true,
    sizeAttenuation: true
});
const particles = new THREE.Points(geometry, pMaterial);
group.add(particles);

// Conexiones (Líneas)
const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x7000ff,
    transparent: true,
    opacity: 0.15
});

// Optimización: crear un buffer grande para las líneas
const segments = particleCount * particleCount;
const linePositions = new Float32Array(segments * 3);
const lineGeometry = new THREE.BufferGeometry();
lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
const linesMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
group.add(linesMesh);

// Bucle de Renderizado Principal
function animate() {
    requestAnimationFrame(animate);

    // Suavizado del movimiento de la cámara con el mouse (Efecto Parallax)
    targetX = mouseX * 0.05;
    targetY = mouseY * 0.05;
    camera.position.x += (targetX - camera.position.x) * 0.02;
    camera.position.y += (-targetY - camera.position.y) * 0.02;
    camera.lookAt(scene.position);

    // Rotación suave del grupo
    group.rotation.y += 0.001;
    group.rotation.x += 0.0005;

    // Lógica de Constelación (Unir puntos cercanos)
    let vertexpos = 0;
    const colorNode = 0;
    const pPositions = particles.geometry.attributes.position.array;

    for (let i = 0; i < particleCount; i++) {
        particlesData[i].numConnections = 0;
    }

    for (let i = 0; i < particleCount; i++) {
        const particleData = particlesData[i];

        // Mover partículas
        pPositions[i * 3] += particleData.velocity.x;
        pPositions[i * 3 + 1] += particleData.velocity.y;
        pPositions[i * 3 + 2] += particleData.velocity.z;

        // Rebote en los bordes
        if (pPositions[i * 3] < -50 || pPositions[i * 3] > 50) particleData.velocity.x = -particleData.velocity.x;
        if (pPositions[i * 3 + 1] < -50 || pPositions[i * 3 + 1] > 50) particleData.velocity.y = -particleData.velocity.y;
        if (pPositions[i * 3 + 2] < -50 || pPositions[i * 3 + 2] > 50) particleData.velocity.z = -particleData.velocity.z;

        // Comprobar distancias para dibujar líneas
        for (let j = i + 1; j < particleCount; j++) {
            const particleDataB = particlesData[j];
            const dx = pPositions[i * 3] - pPositions[j * 3];
            const dy = pPositions[i * 3 + 1] - pPositions[j * 3 + 1];
            const dz = pPositions[i * 3 + 2] - pPositions[j * 3 + 2];
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

            if (dist < 15) {
                particleData.numConnections++;
                particleDataB.numConnections++;

                linePositions[vertexpos++] = pPositions[i * 3];
                linePositions[vertexpos++] = pPositions[i * 3 + 1];
                linePositions[vertexpos++] = pPositions[i * 3 + 2];

                linePositions[vertexpos++] = pPositions[j * 3];
                linePositions[vertexpos++] = pPositions[j * 3 + 1];
                linePositions[vertexpos++] = pPositions[j * 3 + 2];
            }
        }
    }

    linesMesh.geometry.setDrawRange(0, vertexpos / 3);
    linesMesh.geometry.attributes.position.needsUpdate = true;
    particles.geometry.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
}

// Redimensionar ventana
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();