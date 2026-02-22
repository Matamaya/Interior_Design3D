<template>
    <div ref="canvasContainer" class="scene-container" @dragover.prevent @drop="onDrop" @pointerdown="onSelectObject"
        @dblclick="onDoubleClick">
    </div>
</template>

<script setup>

import { onMounted, onUnmounted, ref, shallowRef, toRaw, watch } from 'vue';
import { useRoomStore } from '@/stores/roomStore';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// --- STORE & REFS ---
const store = useRoomStore();
const canvasContainer = ref(null);

// --- VARIABLES GLOBALES ---
const transformControl = shallowRef(null);

// Variables Three.js
let scene, camera, renderer, controls, animationId;
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();
let gltfLoader = new GLTFLoader();

// ¡AQUÍ FALTABA ESTA VARIABLE! (Caja de selección)
let selectionBox;

// Array para guardar objetos chocables (Suelo y Paredes)
let roomMeshes = [];

// Variables lógica Drag (Mover con mouse)
let isDragging = false;
let dragPlane = new THREE.Plane();
let dragOffset = new THREE.Vector3();
let intersectionPoint = new THREE.Vector3();

// --- INICIALIZACIÓN ---
const initScene = () => {
    // 1. Escena
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);

    // 2. Cámara
    const w = canvasContainer.value.clientWidth;
    const h = canvasContainer.value.clientHeight;
    camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 1000);
    camera.position.set(8, 8, 8);
    camera.lookAt(0, 0, 0);

    // 3. Renderizador
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasContainer.value.appendChild(renderer.domElement);

    // 4. Orbit Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2;

    // 5. Transform Controls
    addTransformControl();

    // 6. Caja de Selección (BoxHelper)
    // Inicializamos una caja vacía amarilla
    selectionBox = new THREE.BoxHelper(undefined, 0xffff00);
    selectionBox.visible = false;
    scene.add(selectionBox);

    // 7. Luces y Habitación
    addLights();
    addRoomBase();

    // 8. Loop
    animate();
};

const addTransformControl = () => {
    transformControl.value = new TransformControls(camera, renderer.domElement);

    transformControl.value.addEventListener('dragging-changed', (event) => {
        controls.enabled = !event.value;
    });

    scene.add(toRaw(transformControl.value));
};

const addLights = () => {
    // 1. Luz Hemisférica (Cielo/Suelo) - Da una base agradable y natural
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    // 2. Luz Direccional (Sol principal)
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 7); // Posición más diagonal
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.bias = -0.0001; // Reducir artefactos de sombra
    scene.add(dirLight);

    // 3. Luz ambiental suave extra
    const ambient = new THREE.AmbientLight(0xffffff, 0.2);
    scene.add(ambient);
};

const addRoomBase = () => {
    const group = new THREE.Group();
    roomMeshes = [];

    const floorMat = new THREE.MeshStandardMaterial({ color: 0xe0e0e0 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide });

    const size = 10;
    const wallH = 4;

    // Suelo
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = "floor";
    group.add(floor);
    roomMeshes.push(floor);

    // Paredes
    const createWall = (w, h, x, y, z, rotY, name) => {
        const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat.clone());
        wall.position.set(x, y, z);
        if (rotY) wall.rotation.y = rotY;
        wall.receiveShadow = true;
        wall.name = name;
        group.add(wall);
        roomMeshes.push(wall);
    };

    createWall(size, wallH, 0, wallH / 2, -size / 2, 0, "wall"); // Trasera
    createWall(size, wallH, -size / 2, wallH / 2, 0, Math.PI / 2, "wall"); // Izquierda
    createWall(size, wallH, size / 2, wallH / 2, 0, -Math.PI / 2, "wall"); // Derecha

    scene.add(group);
    scene.add(new THREE.GridHelper(size, 10));
};

// --- DRAG AND DROP ---
const onDrop = (event) => {
    event.preventDefault();
    const dataString = event.dataTransfer.getData('application/json');
    if (!dataString) return;

    const itemData = JSON.parse(dataString);
    const rect = canvasContainer.value.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    // A: MUEBLES
    if (itemData.type === 'furniture') {
        const floorObj = roomMeshes.filter(m => m.name === 'floor');
        const intersects = raycaster.intersectObjects(floorObj);
        if (intersects.length > 0) loadGLBModel(intersects[0].point, itemData);
    }
    // B: PINTURA
    else if (itemData.type === 'texture') {
        const intersects = raycaster.intersectObjects(roomMeshes);
        if (intersects.length > 0) applyTexture(intersects[0].object, itemData.color);
    }
};

const loadGLBModel = (position, itemData) => {
    store.setLoading(true);
    gltfLoader.load(itemData.modelUrl, (gltf) => {
        const model = gltf.scene;
        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.userData.parentModel = model;
            }
        });

        const s = itemData.scale || 1;
        model.scale.set(s, s, s);
        model.position.copy(position);

        model.userData.isFurniture = true;
        model.userData.id = itemData.id;

        scene.add(model);

        // Seleccionar automáticamente al crear
        selectObject(model);

        store.setLoading(false);
    }, undefined, (err) => {
        console.error(err);
        store.setLoading(false);
        alert('Error cargando modelo.');
    });
};

const applyTexture = (mesh, colorHex) => {
    mesh.material = mesh.material.clone();
    mesh.material.color.set(colorHex);
    mesh.material.needsUpdate = true;
};

// --- SELECCIÓN Y LOGICA ---
// --- SELECCIÓN Y LOGICA ---
const onSelectObject = (event) => {
    // Si estamos en modo arrastre libre (tras doble click), este click es para SOLTAR
    if (isDragging) {
        isDragging = false;
        controls.enabled = true;
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp); // No necesitamos pointerup global si usas click para soltar, pero limpiamos por si acaso

        // Revisar si hemos hecho click fuera para deseleccionar
        // Pero el usuario dice: "Luego se deselecciona al hacer clic en otro rincon"
        // Si hago click para soltar, ¿se deselecciona?
        // Asumiremos: Click para soltar el mueble. Mueble queda seleccionado.
        // Si haces click OTRA VEZ en otro rincón, se deselecciona.
        return;
    }

    // Si estamos arrastrando o usando el gizmo, no hacer nada más
    if (transformControl.value) {
        if (transformControl.value.dragging) return;
        if (transformControl.value.axis) return;
    }

    const rect = canvasContainer.value.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(scene.children, true);

    const hit = intersects.find(intersect => {
        if (intersect.object.type === 'GridHelper') return false;
        if (intersect.object.type === 'LineSegments') return false;
        return true;
    });

    if (hit) {
        let selected = hit.object;

        if (selected.userData.parentModel) selected = selected.userData.parentModel;
        else if (selected.parent?.userData?.isFurniture) selected = selected.parent;

        while (selected.parent && selected.parent !== scene && !selected.userData.isFurniture) {
            selected = selected.parent;
        }

        if (selected.userData.isFurniture) {
            selectObject(selected);
            // YA NO INICIAMOS DRAG AQUÍ (Solo seleccionamos)
        } else if (selected.name === 'floor' || selected.name === 'wall') {
            deselectObject();
        }
    } else {
        deselectObject();
    }
};

const onDoubleClick = (event) => {
    // Doble Click: Iniciar movimiento libre
    const rect = canvasContainer.value.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);

    // Buscar si hicimos doble click en un mueble
    const hit = intersects.find(intersect => {
        if (intersect.object.type === 'GridHelper') return false;
        if (intersect.object.type === 'LineSegments') return false;
        return true;
    });

    if (hit) {
        let selected = hit.object;
        if (selected.userData.parentModel) selected = selected.userData.parentModel;
        else if (selected.parent?.userData?.isFurniture) selected = selected.parent;
        while (selected.parent && selected.parent !== scene && !selected.userData.isFurniture) {
            selected = selected.parent;
        }

        if (selected.userData.isFurniture) {
            selectObject(selected); // Asegurar selección

            // INICIAR MODO ARRASTRE LIBRE
            isDragging = true;
            controls.enabled = false; // Desactivar órbita

            // Plano horizontal (Suelo, Y constante)
            dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), hit.point);
            dragOffset.subVectors(selected.position, hit.point);

            window.addEventListener('pointermove', onPointerMove);
            // No añadimos pointerup para detener, porque queremos "Click to Drop"
            // Pero mantenemos pointerup vacío o lo quitamos de la logica anterior
        }
    }
};

const onPointerMove = (event) => {
    if (!isDragging) return;

    const rect = canvasContainer.value.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    if (raycaster.ray.intersectPlane(dragPlane, intersectionPoint)) {
        if (transformControl.value?.object) {
            transformControl.value.object.position.copy(intersectionPoint.add(dragOffset));
        }
    }
};

const onPointerUp = () => {
    // Ya no paramos en pointerup (soltar botón), paramos en el siguiente click (onSelectObject)
    // Pero dejamos esto por si acaso queremos compatibilidad o limpieza
};

const selectObject = (object) => {
    transformControl.value.attach(object);
    // Modo por defecto: Mover
    transformControl.value.setMode('translate');
    // Habilitar TODOS los ejes por defecto
    transformControl.value.showY = true;
    transformControl.value.showX = true;
    transformControl.value.showZ = true;

    // Activar caja amarilla
    selectionBox.setFromObject(object);
    selectionBox.visible = true;
};

const deselectObject = () => {
    transformControl.value.detach();
    selectionBox.visible = false;
};

// --- TECLADO ---
const handleKeyDown = (event) => {
    if (!transformControl.value?.object) return;
    const obj = transformControl.value.object;
    const step = 0.5;

    switch (event.key.toLowerCase()) {
        case 'arrowup': obj.position.z -= step; break;
        case 'arrowdown': obj.position.z += step; break;
        case 'arrowleft': obj.position.x -= step; break;
        case 'arrowright': obj.position.x += step; break;

        // Subir/Bajar con teclas también
        case 'pageup': obj.position.y += step; break;
        case 'pagedown': obj.position.y -= step; break;

        case 'r': // Rotar Y
            obj.rotation.y += Math.PI / 2;
            break;
        case 'f': // Flip (Rotar X)
            obj.rotation.x += Math.PI / 2;
            break;

        case 'm': // Modo Mover
        case 't': // Translate
            transformControl.value.setMode('translate');
            transformControl.value.showY = true; // Mantener Y visible
            break;
        case 'e': // Modo Rotar (Gizmo)
            transformControl.value.setMode('rotate');
            transformControl.value.showY = true;
            break;
        case 's': // Modo Escalar
            transformControl.value.setMode('scale');
            transformControl.value.showY = true;
            break;

        case 'delete':
        case 'backspace':
            deselectObject();
            scene.remove(obj);
            break;
    }
};

// --- WATCHER STORE ---
watch(() => store.clearTrigger, () => {
    for (let i = scene.children.length - 1; i >= 0; i--) {
        if (scene.children[i].userData.isFurniture) scene.remove(scene.children[i]);
    }
    deselectObject();
});

// --- LIFECYCLE ---
const animate = () => {
    animationId = requestAnimationFrame(animate);
    controls.update();

    // Actualizar caja amarilla si es visible
    if (selectionBox && selectionBox.visible) {
        selectionBox.update();
    }

    renderer.render(scene, camera);
};

const onWindowResize = () => {
    if (!canvasContainer.value) return;
    const w = canvasContainer.value.clientWidth;
    const h = canvasContainer.value.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
};

onMounted(() => {
    initScene();
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
    window.removeEventListener('resize', onWindowResize);
    window.removeEventListener('keydown', handleKeyDown);

    // Limpieza extra
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);

    cancelAnimationFrame(animationId);
    renderer.dispose();
    controls.dispose();
    if (transformControl.value) transformControl.value.dispose();
});
</script>

<style scoped>
.scene-container {
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
}
</style>