// Importación de las librerías de Three.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* =====================================================
   1. INICIALIZACIÓN DE LA INTERFAZ GRÁFICA (UI)
   ===================================================== */
// Crear los foquitos navideños de forma dinámica
const COLORES_LUCES = ['#c8102e', '#e0a526', '#1f6b4a', '#244b8f'];
document.getElementById('lights').innerHTML = Array.from({ length: 12 }, (_, i) =>
  `<i style="color:${COLORES_LUCES[i % 4]}"></i>`).join('');


/* =====================================================
   2. CONFIGURACIÓN BÁSICA DE THREE.JS
   ===================================================== */
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
// Fondo transparente para que el CSS sea el que dé el color
scene.background = null; 

const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
camera.position.set(0, 0, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// Luces para dar volumen al modelo 3D
const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 2);
dirLight.position.set(5, 5, 5);
scene.add(dirLight);


/* =====================================================
   3. CONTROLES DE CÁMARA (Requisito del PDF)
   ===================================================== */
// OrbitControls limitado: Solo permite rotar, no hacer zoom ni paneo.
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false; 
controls.enablePan = false;  
controls.enableDamping = true; 


/* =====================================================
   4. CREACIÓN DEL MODELO 3D
   ===================================================== */
// NOTA: Aquí se usaría GLTFLoader para cargar el .glb real.
let modeloActual;
const geometry = new THREE.CylinderGeometry(1.2, 1.2, 2.5, 32);
const material = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.7 });
modeloActual = new THREE.Mesh(geometry, material);
scene.add(modeloActual);

// Función para el cambio de modelo (Preparada para expansión)
let corteSeleccionado = null;
let patronActual = 'renos';
let colorSeleccionado = null;
let nombreColorSeleccionado = null;
let colorValido = false;

function actualizarEtiquetaVistaPrevia() {
    const tag = document.getElementById('tag');
    if (!tag) return;
    const textoModelo = corteSeleccionado ? `Vista previa 3D: ${corteSeleccionado}` : 'Vista previa 3D';
    const textoColor = nombreColorSeleccionado ? ` | Color: ${nombreColorSeleccionado}` : '';
    tag.textContent = `${textoModelo}${textoColor}`;
}

// Valida que la cadena no esté vacía y sea un color hexadecimal válido (#RRGGBB)
function esColorValido(colorHex) {
    return typeof colorHex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(colorHex.trim());
}

// Algoritmo: CambioColorModelo (Sprint 2)
window.cambiarColor = function(colorHex, nombreColor, boton) {
    // 1. Seleccionar color (Leer colorSeleccionado)
    const entradaColor = colorHex;

    // 2. Validar color
    if (!entradaColor || entradaColor.trim() === '' || !esColorValido(entradaColor)) {
        colorValido = false;
        alert('Selecciona un color válido');
        return;
    }

    colorValido = true;
    colorSeleccionado = entradaColor.trim();
    nombreColorSeleccionado = nombreColor || 'Personalizado';

    // 3. Cargar color seleccionado (Three.js)
    if (patronActual) {
        // Si hay patrón activo, se mantiene material en blanco y se repinta el canvas
        modeloActual.material.color.setHex(0xffffff);
        aplicarTextura(patronActual);
    } else {
        modeloActual.material.map = null;
        modeloActual.material.color.set(colorSeleccionado);
    }

    // 4. Actualizar nuevo color (interfaz y material)
    document.querySelectorAll('#colores .opt').forEach(b => b.classList.remove('active'));
    if (boton) {
        boton.classList.add('active');
    }
    modeloActual.material.needsUpdate = true;

    // 5. Mostrar el color en el suéter (etiqueta de vista previa)
    actualizarEtiquetaVistaPrevia();
};

// Función para el cambio de modelo/corte (Sprint 1)
window.cargarModelo = function(nombre, boton) {
    // Guarda únicamente el último modelo elegido
    corteSeleccionado = nombre;

    // Resalta el botón seleccionado
    document.querySelectorAll('#modelos .opt').forEach(b => b.classList.remove('active'));
    boton.classList.add('active');

    // Actualiza la vista previa conservando talla y patrón previos
    const tag = document.getElementById('tag');
    if (tag) {
        tag.textContent = `Vista previa 3D: ${corteSeleccionado}`;
    }

    modeloActual.material.color.setHex(0xc8102e);
};

/* =====================================================
   5. MENÚ DESPLEGABLE DE TEXTURAS
   =====================================================

   ┌─ QUÉ HACE ESTA SECCIÓN ─────────────────────────────
   │ 1. Crea un menú desplegable (<select id="textura-select">)
   │    con el NOMBRE de cada textura, sin vista previa.
   │ 2. Las opciones se generan solas a partir de
   │    CATALOGO_TEXTURAS, separadas por tipo (Frente, Espalda,
   │    Brazos...).
   │ 3. Al elegir una textura, se carga el archivo desde la
   │    carpeta "texturas/" y se AGREGA a la lista
   │    `listaTexturas`. Nada más.
   │ 4. Muestra la lista en pantalla para comprobar que sí se
   │    guardó (y también la imprime en la consola del navegador).
   │
   ├─ QUÉ NO HACE (parte de la composición) ─────────────
   │ - No mezcla las texturas en una sola imagen.
   │ - No pone ninguna textura en el modelo 3D.
   │ Eso se hace en la función `alCambiarListaTexturas()`
   │ (punto 5.7), que ya se llama cada vez que la lista cambia.
   │
   ├─ CÓMO AGREGAR UNA TEXTURA NUEVA ────────────────────
   │ 1. Copia el archivo (.png) a la carpeta "texturas/".
   │ 2. Escribe su nombre de archivo en CATALOGO_TEXTURAS, en el
   │    tipo que le toque (punto 5.1). Con eso aparece sola en
   │    el menú.
   │ (Una página web no puede leer qué archivos hay dentro de
   │  una carpeta, por eso hay que listarlos aquí.)
   │
   └─ CÓMO PROBAR ───────────────────────────────────────
     Elige una textura en el menú: debe aparecer en
     "Texturas elegidas" y en la consola (F12) como
     `listaTexturas`. También puedes escribir
     `listaTexturas` directo en la consola.
   ===================================================== */
// Creamos un canvas oculto en memoria
const canvasTexturas = document.createElement("canvas");
canvasTexturas.width = 512; 
canvasTexturas.height = 512;
const ctx = canvasTexturas.getContext("2d");
let canvasTexture = new THREE.CanvasTexture(canvasTexturas);

window.aplicarTextura = async function(patron, boton) {
    // Actualizar el botón activo
    document.querySelectorAll('#patrones .opt').forEach(b => b.classList.remove('active'));
    boton.classList.add('active');

    // 1. Pintamos el fondo del lienzo
    ctx.fillStyle = patron === 'renos' ? '#c8102e' : '#1f6b4a';
    ctx.fillRect(0, 0, 512, 512);

    // 2. Dibujamos el diseño (Simulación de la textura)
    ctx.fillStyle = '#fff';
    ctx.font = "40px Arial";
    ctx.fillText(patron === 'renos' ? '🦌 RENOS' : '❄️ COPOS', 100, 256);

    // 3. Convertimos el Canvas en una textura de Three.js y la aplicamos
    canvasTexture.needsUpdate = true;
    modeloActual.material.map = canvasTexture;
    modeloActual.material.needsUpdate = true;
};


/* =====================================================
   6. VALIDACIÓN DE COMPRA (Requisito de Testing)
   ===================================================== */
window.validarCompra = function() {
    const talla = document.getElementById('talla-select').value;
    const msg = document.getElementById('msg');

    if (!corteSeleccionado) {
        msg.textContent = "Elige un modelo de suéter para continuar";
        msg.className = "err";
} else if (talla === "") {
        msg.textContent = "Elige una talla para continuar";
        msg.className = "err";

    } else if (!colorSeleccionado || !colorValido) {
        msg.textContent = "Elige un color para continuar";
        msg.className = "err";
    
    } else {
        msg.textContent = `¡Excelente! ${corteSeleccionado} color ${nombreColorSeleccionado} (Talla ${talla}) agregado al carrito.`;
        msg.className = "ok";
    }
};

/* =====================================================
   7. BUCLE DE ANIMACIÓN Y RESPONSIVIDAD
   ===================================================== */
// Ajustar la cámara si el usuario cambia el tamaño de la ventana
window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
});

// Bucle infinito de renderizado
function animate() {
    requestAnimationFrame(animate);
    controls.update(); // Necesario para el efecto de amortiguación
    renderer.render(scene, camera);
}

animate();
