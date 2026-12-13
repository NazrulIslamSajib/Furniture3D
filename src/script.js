import * as THREE from "three";
import GUI from "lil-gui";
import {
  GLTFLoader,
  OrbitControls,
  LineMaterial,
  LineSegments2,
  LineSegmentsGeometry,
} from "three/examples/jsm/Addons.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";


///const gui = new GUI(); 


///gui.addColor(parameters, "materialColor");

/* loading manager */
const loaderEl = document.getElementById("loader");
const loaderText = document.getElementById("loader-text");
const loaderFill = document.getElementById("loader-fill");

const loadingManager = new THREE.LoadingManager();

loadingManager.onProgress = (url, loaded, total) => {
  const percent = Math.round((loaded / total) * 100);
  loaderText.textContent = `Loading... ${percent}%`;
  loaderFill.style.width = percent + "%";
};

loadingManager.onLoad = () => {
  loaderEl.classList.add("hidden");
};

loadingManager.onError = (url) => {
  console.error("Failed to load:", url);
  loaderText.textContent = "Error loading some files";
};



const canvas = document.querySelector("canvas.webgl");

// Scene
const scene = new THREE.Scene();


const textureLoader = new THREE.TextureLoader(loadingManager);
const gltfLoader = new GLTFLoader(loadingManager);


const textures = [
  { name: "Texture 1", path: "/textures/1.jpg" },
  { name: "Texture 2", path: "/textures/2.jpg" },
  { name: "Texture 3", path: "/textures/3.jpg" },
  { name: "Texture 4", path: "/textures/4.jpg" },
];


const models = [
  {
    name: "Model 1",
    path: "/model1.glb",
    position: { x: -1.5, y: -1.5, z: 0 },
    scale: 1,
    onLoad: (model) => {
     
      const colorTexture = textureLoader.load("/textures/1.jpg");
      const object4 = model.getObjectByName("Object_46");

      if (object4) {
        object4.material.map = colorTexture;
        object4.material.needsUpdate = true;
      }
    },
  },
  {
    name: "Model 2",
    path: "/model2.glb",
    position: { x: 1, y: -1, z: 0 },
    scale: 1,
    onLoad: (model) => {
      model.rotation.y = 2;
    },
  },
  {
    name: "Model 3",
    path: "/model3.glb",
    position: { x: 0, y: -1, z: 0 },
    scale: 1,
  },
  {
    name: "Model 4",
    path: "/model4.glb",
    position: { x: -1, y: -1, z: 0 },
    scale: 8,
  },
];


let currentModel = null; 
let mixer = null; 
let requestedIndex = -1; 


const cache = {};


let currentIndex = -1;


const removedByModel = {};

const showModel = (index) => {

  deselect();


  if (currentModel) {
    scene.remove(currentModel);
  }

  const data = cache[index];
  currentModel = data.model;
  mixer = data.mixer;
  currentIndex = index;

  scene.add(currentModel);

  updateRestoreButton();
};

const loadModel = (index) => {
  requestedIndex = index;

  if (cache[index]) {
    showModel(index);
    return;
  }

  const config = models[index];

  gltfLoader.load(
    config.path,

    (gltf) => {
      const model = gltf.scene;

      model.position.set(
        config.position.x,
        config.position.y,
        config.position.z
      );

      if (config.scale) {
        model.scale.setScalar(config.scale);
      }

     
      if (config.onLoad) config.onLoad(model);

  
      let modelMixer = null;
      if (gltf.animations.length > 0) {
        modelMixer = new THREE.AnimationMixer(model);
        modelMixer.clipAction(gltf.animations[0]).play();
      }

      cache[index] = { model, mixer: modelMixer };

      if (requestedIndex === index) {
        showModel(index);
      }
    },

    (progress) => {
      if (progress.total) {
        console.log(
          `${config.name}: ${((progress.loaded / progress.total) * 100).toFixed(0)}%`
        );
      }
    },

    (error) => {
      console.error(`${config.name} load hoyni:`, error);
    }
  );
};


const tabs = document.querySelectorAll(".tab");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const index = Number(tab.dataset.index);

    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    loadModel(index);
  });
});


loadModel(0);


const ambientLight = new THREE.AmbientLight("white", 2);
// scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight("white", 3);
directionalLight.position.set(5, 10, 5);
scene.add(directionalLight);

/**
 * Sizes
 */
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

window.addEventListener("resize", () => {
  // Update sizes
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  // Update camera
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  // Update renderer
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  
  selectionMaterial.resolution.set(sizes.width, sizes.height);
});

/**
 * Camera
 */
const camera = new THREE.PerspectiveCamera(
  35,
  sizes.width / sizes.height,
  0.1,
  100
);
camera.position.z = 5;
scene.add(camera);

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  alpha: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/**
 * Controls
 */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
// controls.autoRotate = true;


const rgbeLoader = new RGBELoader(loadingManager);

rgbeLoader.load("/warm_restaurant_night_4k.hdr", (texture) => {
  texture.mapping = THREE.EquirectangularReflectionMapping;

  scene.environment = texture;
  scene.background = texture;
});


const panel = document.getElementById("panel");
const panelTitle = document.getElementById("panelTitle");
const swatchesBox = document.getElementById("swatches");
const resetBtn = document.getElementById("resetBtn");
const removeBtn = document.getElementById("removeBtn");
const restoreBtn = document.getElementById("restoreBtn");

let selectedMesh = null; 


const SELECTION_COLOR = "#B4C1FF";
const SELECTION_WIDTH = 4; 

const selectionMaterial = new LineMaterial({
  color: SELECTION_COLOR,
  linewidth: SELECTION_WIDTH,
});
selectionMaterial.resolution.set(sizes.width, sizes.height);


const half = 0.5;
const edges = [

  -half, -half, -half,  half, -half, -half,
   half, -half, -half,  half, -half,  half,
   half, -half,  half, -half, -half,  half,
  -half, -half,  half, -half, -half, -half,
  
  -half,  half, -half,  half,  half, -half,
   half,  half, -half,  half,  half,  half,
   half,  half,  half, -half,  half,  half,
  -half,  half,  half, -half,  half, -half,

  -half, -half, -half, -half,  half, -half,
   half, -half, -half,  half,  half, -half,
   half, -half,  half,  half,  half,  half,
  -half, -half,  half, -half,  half,  half,
];

const selectionGeometry = new LineSegmentsGeometry();
selectionGeometry.setPositions(edges);

const selectionBox = new LineSegments2(selectionGeometry, selectionMaterial);
selectionBox.frustumCulled = false;

const selectionBounds = new THREE.Box3();


const updateSelectionBox = () => {
  if (!selectedMesh) return;

  selectionBounds.setFromObject(selectedMesh);
  selectionBounds.getCenter(selectionBox.position);
  selectionBounds.getSize(selectionBox.scale);
};


const textureCache = {};

const getTexture = (path) => {
  if (!textureCache[path]) { 

    const texture = textureLoader.load(path);
    texture.flipY = false; 
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    textureCache[path] = texture;
  }
  return textureCache[path];
};


const forEachMaterial = (mesh, callback) => {
  const materials = Array.isArray(mesh.material)
    ? mesh.material
    : [mesh.material];
  materials.forEach(callback);
};


const prepareMaterial = (mesh) => {
  if (mesh.userData.materialReady) return;

  const cloneMaterial = (material) => {
    const cloned = material.clone();
    cloned.userData.originalMap = material.map;
    cloned.userData.originalColor = material.color.clone();
    cloned.userData.originalMetalness = material.metalness;
    cloned.userData.originalRoughness = material.roughness;
    return cloned;
  };

  mesh.material = Array.isArray(mesh.material)
    ? mesh.material.map(cloneMaterial)
    : cloneMaterial(mesh.material);

  mesh.userData.materialReady = true;
};

const clearActiveSwatch = () => {
  swatchesBox
    .querySelectorAll(".swatch")
    .forEach((s) => s.classList.remove("active"));
};

const removeSelectionBox = () => {
  scene.remove(selectionBox);
};

const selectMesh = (mesh) => {
  removeSelectionBox();

  selectedMesh = mesh;
  prepareMaterial(mesh);

  
  const box = new THREE.Box3().setFromObject(selectedMesh);
  const size = new THREE.Vector3();
  box.getSize(size);
  console.log("Width:", size.x * 100);
  console.log("Height:", size.y * 100);
  console.log("Depth:", size.z * 100);

  updateSelectionBox();
  scene.add(selectionBox);

  panelTitle.textContent = mesh.name || "Selected object";
  panel.classList.remove("hidden");
  clearActiveSwatch();
};

function deselect() {
  removeSelectionBox();
  selectedMesh = null;
  panel.classList.add("hidden");
  clearActiveSwatch();
}

const applyTexture = (path) => {
  if (!selectedMesh) return;

  const texture = getTexture(path);

  forEachMaterial(selectedMesh, (material) => {
    material.map = texture;
    material.color.set("#ffffff"); 


    if ("metalness" in material) {
      material.metalness = 0;
      material.roughness = 1;
    }

    material.needsUpdate = true;
  });
};


textures.forEach((item) => {
  const button = document.createElement("button");
  button.className = "swatch";
  button.title = item.name;
  button.innerHTML = `<img src="${item.path}" alt="${item.name}"><span>${item.name}</span>`;

  button.addEventListener("click", () => {
    applyTexture(item.path);
    clearActiveSwatch();
    button.classList.add("active");
  });

  swatchesBox.appendChild(button);
});


resetBtn.addEventListener("click", () => {
  if (!selectedMesh) return;

  forEachMaterial(selectedMesh, (material) => {
    material.map = material.userData.originalMap || null;
    material.color.copy(material.userData.originalColor);

    if ("metalness" in material) {
      material.metalness = material.userData.originalMetalness;
      material.roughness = material.userData.originalRoughness;
    }

    material.needsUpdate = true;
  });

  clearActiveSwatch();
});


const updateRestoreButton = () => {
  const list = removedByModel[currentIndex] || [];

  restoreBtn.classList.toggle("hidden", list.length === 0);
  restoreBtn.textContent = `↩ Undo remove (${list.length})`;
};


removeBtn.addEventListener("click", () => {
  if (!selectedMesh) return;

  const mesh = selectedMesh;
  const parent = mesh.parent;
  if (!parent) return;

 
  parent.remove(mesh);

  if (!removedByModel[currentIndex]) removedByModel[currentIndex] = [];
  removedByModel[currentIndex].push({ mesh, parent });

  deselect();
  updateRestoreButton();
});


restoreBtn.addEventListener("click", () => {
  const list = removedByModel[currentIndex];
  if (!list || list.length === 0) return;

  const { mesh, parent } = list.pop();
  parent.add(mesh);

  updateRestoreButton();
});



const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const downPosition = { x: 0, y: 0 };

canvas.addEventListener("pointerdown", (event) => {
  downPosition.x = event.clientX;
  downPosition.y = event.clientY;
});

canvas.addEventListener("pointerup", (event) => {

  const moved = Math.hypot(
    event.clientX - downPosition.x,
    event.clientY - downPosition.y
  );
  if (moved > 5) return;

  if (!currentModel) return;

  // mouse-er position -> -1 theke 1 range-e
  pointer.x = (event.clientX / sizes.width) * 2 - 1;
  pointer.y = -(event.clientY / sizes.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObject(currentModel, true);
  const hit = hits.find((h) => h.object.isMesh);

  if (hit) {
    selectMesh(hit.object);
  } else {
    deselect();
  }
});


const clock = new THREE.Clock();

const tick = () => {
  const deltaTime = clock.getDelta();


  if (mixer) mixer.update(deltaTime);


  updateSelectionBox();

  controls.update();

  renderer.render(scene, camera);

  window.requestAnimationFrame(tick);
};

tick();