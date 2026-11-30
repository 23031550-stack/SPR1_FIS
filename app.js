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

let sweater_cardigan;
let sweater_classic;
let sweater_turtleneck;
let sweater_zip;
precargarModelos();

let modeloActual = sweater_classic;
let escala = 3.5;

let corteSeleccionado = null;

/* ---------- COLOR DEL SUÉTER (Sprint 2, de tu compañero) ----------
   Adaptado a los modelos .glb: un modelo cargado es un grupo con varias
   partes (mallas), así que el color se aplica a cada una con traverse().
   Si el usuario elige color antes que corte, se guarda y se aplica
   cuando elija el corte. Al cambiar de corte se vuelve a aplicar. */
let colorSeleccionado = '#FFFFFF';
let nombreColorSeleccionado = null;
let colorValido = false;

function actualizarEtiquetaVistaPrevia() {
    const tag = document.getElementById('tag');
    if (!tag) return;
    const textoModelo = corteSeleccionado ? `Vista previa 3D: ${corteSeleccionado}` : 'Vista previa 3D';
    const textoColor = nombreColorSeleccionado ? ` | Color: ${nombreColorSeleccionado}` : '';
    tag.textContent = `${textoModelo}${textoColor}`;
}

// Valida que sea un color hexadecimal válido (#RRGGBB)
function esColorValido(colorHex) {
    return typeof colorHex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(colorHex.trim());
}

// Algoritmo: CambioColorModelo (Sprint 2)
window.cambiarColor = function(colorHex, nombreColor, boton) {
    // 1. Seleccionar color
    // 2. Validar color
    if (!colorHex || colorHex.trim() === '' || !esColorValido(colorHex)) {
        colorValido = false;
        alert('Selecciona un color válido');
        return;
    }

    colorValido = true;
    colorSeleccionado = colorHex.trim();
    nombreColorSeleccionado = nombreColor || 'Personalizado';

    /*MODIFICACIÓN: en lugar de agregar el color directamente al modelo se guarda el hex y
    se recompone la textura, dibujando el fondo con el color seleccionado. Esto hace que 
    solo el fondo tenga el color, en lugar de modificar el color de todas las texturas.*/
    alCambiarListaTexturas();

    // 4. Marcar el botón elegido
    document.querySelectorAll('#colores .opt').forEach(b => b.classList.remove('active'));
    if (boton) boton.classList.add('active');

    // 5. Actualizar la vista previa
    actualizarEtiquetaVistaPrevia();
};

window.cargarModelo = function(nombre, boton) {
    try {
        // Guarda únicamente el último modelo elegido
        corteSeleccionado = nombre;

        // Resalta el botón seleccionado
        document.querySelectorAll('#modelos .opt').forEach(b => b.classList.remove('active'));
        boton.classList.add('active');

        scene.remove(modeloActual);

        switch(nombre) {
            case 'Suéter Clásico':
                modeloActual = sweater_classic;
                break;

            case 'Cuello Alto':
                modeloActual = sweater_turtleneck;
                break;

            case 'Cárdigan':
                modeloActual = sweater_cardigan;
                break;

            case 'Con Cierre':
                modeloActual = sweater_zip;
                break;
        }

        modeloActual.scale.set(escala, escala, escala);
        scene.add(modeloActual);

        // mostrar nombre del corte (y color, si ya hay uno elegido)
        actualizarEtiquetaVistaPrevia();

        //cargar la textura
        dibujarTexturas();

    } catch (error) {
        const tag = document.getElementById('tag');
        if (tag) {
            tag.textContent = `Vista previa 3D`;
        }

        alert("No se pudo cargar el modelo.");
    }
};


function precargarModelos() {
    const loader = new GLTFLoader();
    
    loader.load('modelos/sweater_cardigan.glb', (gltf) => {
        sweater_cardigan = gltf.scene;
    });

    loader.load('modelos/sweater_classic.glb', (gltf) => {
        sweater_classic = gltf.scene;
    });

    loader.load('modelos/sweater_turtleneck.glb', (gltf) => {
        sweater_turtleneck = gltf.scene;
    });

    loader.load('modelos/sweater_zip.glb', (gltf) => {
        sweater_zip = gltf.scene;
    });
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

// 5.1 CATÁLOGO DE TEXTURAS --------------------------------
// Carpeta donde están los archivos de textura.
const CARPETA_TEXTURAS = 'texturas/';

// Tipo de textura -> archivos que hay en la carpeta.
// Los tipos vacíos [] no salen en el menú hasta que tengan archivos.
const CATALOGO_TEXTURAS = {
    'Cuerpo completo': ['arboles completo.png', 'bastones.png', 'copos completo.png', 'nordico.png'],
    'Frente':  ['reno.png', 'copos.png' , 'arboles.png'],
    'Espalda': ['reno.png', 'copos.png' ,'arboles.png'],
    'Brazos':  ['franjas.png']
};

// 5.2 LISTA DE TEXTURAS ELEGIDAS ---------------------------
// Aquí se van guardando las texturas que elige el usuario, en el
// orden en que las eligió. Cada elemento tiene esta forma:
//   {
//     tipo:    'Frente',            // grupo del catálogo
//     nombre:  'plantilla',         // nombre legible (el del menú)
//     archivo: 'plantilla.png',     // archivo dentro de texturas/
//     textura: THREE.Texture        // ya cargada; textura.image es la
//   }                               // imagen (sirve para dibujarla en un canvas)
let listaTexturas = [];
window.listaTexturas = listaTexturas; // solo para poder revisarla desde la consola

// 5.3 NOMBRE LEGIBLE ---------------------------------------
// 'renos_rojos.png' -> 'renos rojos'
function nombreLegible(archivo) {
    return archivo.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
}

// 5.4 CREAR EL MENÚ DESPLEGABLE ----------------------------
// Recorre el catálogo y crea las opciones agrupadas por tipo.
function crearMenuTexturas() {
    const menu = document.getElementById('textura-select');
    if (!menu) return;

    menu.innerHTML = '<option value="">-- Elige una textura --</option>';

    for (const [tipo, archivos] of Object.entries(CATALOGO_TEXTURAS)) {
        if (archivos.length === 0) continue;   // tipo sin archivos: no se muestra

        const grupo = document.createElement('optgroup');
        grupo.label = tipo;

        archivos.forEach(archivo => {
            const opcion = document.createElement('option');
            opcion.value = `${tipo}|${archivo}`;        // guarda tipo y archivo
            opcion.textContent = nombreLegible(archivo);
            grupo.appendChild(opcion);
        });

        menu.appendChild(grupo);
    }

    menu.addEventListener('change', alElegirTextura);
}

// 5.5 CUANDO EL USUARIO ELIGE UNA TEXTURA ------------------
function alElegirTextura(evento) {
    const menu = evento.target;
    if (menu.value === '') return;

    const [tipo, archivo] = menu.value.split('|');
    menu.value = '';   // regresa a "Elige una textura" para poder elegir otra enseguida

    agregarTextura(tipo, archivo);
}

// Carga el archivo de la carpeta y, si todo sale bien, lo agrega a la lista.
function agregarTextura(tipo, archivo) {
    const nombre = nombreLegible(archivo);

    //Eliminar la textura si se volvió a seleccionar
    if (listaTexturas.some(t => t.tipo === tipo && t.archivo === archivo)) {
        listaTexturas = listaTexturas.filter(t => !(t.tipo === tipo && t.archivo === archivo));
        mostrarMensajeTextura(`"${nombre}" fue eliminado.`, 'err');
        mostrarListaTexturas();
        alCambiarListaTexturas();
        return;
    }

    new THREE.TextureLoader().load(
        CARPETA_TEXTURAS + archivo,

        // Se cargó bien -> se agrega a la lista
        (textura) => {
            textura.colorSpace = THREE.SRGBColorSpace;
            listaTexturas.push({ tipo, nombre, archivo, textura });

            mostrarListaTexturas();
            mostrarMensajeTextura(`Textura agregada: ${nombre}`, 'ok');
            console.log('listaTexturas:', listaTexturas);

            alCambiarListaTexturas();
        },

        undefined,   // (progreso: no se usa)

        // No se pudo cargar -> NO se agrega y se avisa
        () => mostrarMensajeTextura(
            `No se pudo cargar "${archivo}". Revisa que esté en la carpeta ${CARPETA_TEXTURAS}`, 'err')
    );
}

// 5.6 MOSTRAR LA LISTA Y LOS MENSAJES EN PANTALLA -----------
function mostrarListaTexturas() {
    const ul = document.getElementById('lista-texturas');
    if (!ul) return;

    ul.innerHTML = '';

    if (listaTexturas.length === 0) {
        ul.innerHTML = '<li class="vacia">Ninguna todavía</li>';
        return;
    }

    listaTexturas.forEach(t => {
        const li = document.createElement('li');
        li.textContent = `${t.tipo}: ${t.nombre}`;
        ul.appendChild(li);
    });
}

function mostrarMensajeTextura(texto, tipo) {
    const msg = document.getElementById('msg-textura');
    if (!msg) return;
    msg.textContent = texto;
    msg.className = tipo;   // 'ok' (verde) o 'err' (rojo)
}

// 5.7 ★ PUNTO DE ENGANCHE PARA LA COMPOSICIÓN ★ -------------
// Esta función se ejecuta CADA VEZ que se agrega una textura a la
// lista (la lista ya viene actualizada en `listaTexturas`).
//
// Aquí empieza la parte de la composición:
//   1. Crear una base TRANSPARENTE (un canvas sin pintar el fondo).
//   2. Mezclar sobre ella, en orden, todas las texturas de la lista.
//   3. Guardar el resultado como la textura final única.
//   4. Ponerla en el modelo 3D (tarjeta "carga de la textura final").
//
// Idea para empezar (NO está implementada, es solo una guía):
//
//   const canvas = document.createElement('canvas');
//   canvas.width = canvas.height = 512;
//   const ctx = canvas.getContext('2d');          // sin fillRect = base transparente
//   listaTexturas.forEach(t => ctx.drawImage(t.textura.image, 0, 0, 512, 512));
//   const compuesta = new THREE.CanvasTexture(canvas);
//   modeloActual.traverse(obj => {
//       if (obj.isMesh) { obj.material.map = compuesta; obj.material.needsUpdate = true; }
//   });


let texturaFinal = null;

const T_WIDTH = 2048;
const T_HEIGHT = 2048;

//textura base para colorear los botones y cierres
const imgBase = new Image();
imgBase.addEventListener('load', () => alCambiarListaTexturas());  // redibuja al terminar de cargar
imgBase.src = 'texturas/base.png';

function alCambiarListaTexturas() {
    const canvas = document.createElement('canvas');
    canvas.width = T_WIDTH;
    canvas.height = T_HEIGHT;

    const ctx = canvas.getContext('2d');
    
    // Dibuja el color como fondo
    ctx.fillStyle = colorSeleccionado;
    ctx.fillRect(0, 0, T_WIDTH, T_HEIGHT);

    // Dibuja cada textura en Frente (x=1024) o Espalda (x=0 / x=2048)
    const mitad = T_WIDTH / 2;
    listaTexturas.forEach(t => {
        const esBaseEspalda = t.archivo.toLowerCase().includes('arbol');
        const invertirLado =
            (t.tipo === 'Espalda' && !esBaseEspalda) ||
            (t.tipo === 'Frente' && esBaseEspalda);

        if (invertirLado) {
            ctx.drawImage(t.textura.image, -mitad, 0, T_WIDTH, T_HEIGHT);
            ctx.drawImage(t.textura.image, mitad, 0, T_WIDTH, T_HEIGHT);
        } else {
            ctx.drawImage(t.textura.image, 0, 0, T_WIDTH, T_HEIGHT);
        }
    });

    // Dibuja la textura base para colorear botones y cierres
    ctx.drawImage(imgBase, 0, 0, T_WIDTH, T_HEIGHT);

    // Obtener la textura final
    texturaFinal = new THREE.CanvasTexture(canvas);
    texturaFinal.flipY = false;
    texturaFinal.colorSpace = THREE.SRGBColorSpace;

    dibujarTexturas();
}

// Arranque del menú
crearMenuTexturas();
mostrarListaTexturas();


//IMPLEMENTAR EN LA TARJETA DEL ALGORITMO DE CARGA DE TEXTURA FINAL
function dibujarTexturas() {
    // Si todavía no se elige corte 3D, espera a que cargarModelo() la llame
    if (!modeloActual) return;

    // Si texturaFinal aún no se genera, la construye primero
    if (!texturaFinal) {
        alCambiarListaTexturas();
        return;
    }

    // Validación de textura compuesta
    if (!texturaFinal.image) {
        mostrarMensajeTextura('No se pudo cargar la textura final compuesta.', 'err');
        alert('No se pudo cargar la textura final.');
        return;
    }

    // Asignar texturaFinal a cada malla del modelo 3D activo
    texturaFinal.needsUpdate = true;
    modeloActual.traverse((child) => {
        if (child.isMesh && child.material) {
            child.material.color.setHex(0xffffff);
            child.material.map = texturaFinal;
            child.material.needsUpdate = true;
        }
    });
}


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
