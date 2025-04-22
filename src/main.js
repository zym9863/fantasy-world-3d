import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

// 场景初始化
let scene, camera, renderer, controls;
let water, sun, sky;
let terrainMesh, floatingIslands = [];
let mixer, clock;
let loadingManager, loadingProgress = 0;
let isSceneReady = false;

// 初始化函数
function init() {
  // 创建场景
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x88ccee, 0.002);
  
  // 创建相机
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
  camera.position.set(0, 10, 30);
  
  // 创建渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.5;
  renderer.shadowMap.enabled = true;
  document.getElementById('app').appendChild(renderer.domElement);
  
  // 创建控制器
  controls = new OrbitControls(camera, renderer.domElement);
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 5;
  controls.maxDistance = 100;
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  
  // 创建时钟
  clock = new THREE.Clock();
  
  // 创建加载管理器
  setupLoadingManager();
  
  // 添加光源
  setupLights();
  
  // 创建天空和水面
  setupSkyAndWater();
  
  // 创建地形
  createTerrain();
  
  // 创建浮岛
  createFloatingIslands();
  
  // 添加环境装饰
  addEnvironmentDecorations();
  
  // 添加事件监听
  window.addEventListener('resize', onWindowResize);
  
  // 开始动画循环
  animate();
}

// 设置加载管理器
function setupLoadingManager() {
  loadingManager = new THREE.LoadingManager();
  
  loadingManager.onProgress = function(url, itemsLoaded, itemsTotal) {
    loadingProgress = itemsLoaded / itemsTotal;
    document.getElementById('loading-progress').style.width = `${loadingProgress * 100}%`;
    document.getElementById('loading-text').textContent = `加载中... ${Math.floor(loadingProgress * 100)}%`;
  };
  
  loadingManager.onLoad = function() {
    setTimeout(() => {
      document.getElementById('loading-screen').style.opacity = '0';
      setTimeout(() => {
        document.getElementById('loading-screen').style.display = 'none';
      }, 1000);
      isSceneReady = true;
    }, 500);
  };
}

// 设置光源
function setupLights() {
  // 环境光
  const ambientLight = new THREE.AmbientLight(0x404040, 1.5);
  scene.add(ambientLight);
  
  // 方向光（太阳光）
  sun = new THREE.Vector3();
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(100, 100, -100);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.near = 10;
  directionalLight.shadow.camera.far = 500;
  directionalLight.shadow.camera.left = -100;
  directionalLight.shadow.camera.right = 100;
  directionalLight.shadow.camera.top = 100;
  directionalLight.shadow.camera.bottom = -100;
  scene.add(directionalLight);
  
  // 添加几个点光源模拟魔法光芒
  const colors = [0x9933ff, 0x00ffcc, 0xff6633];
  for (let i = 0; i < 3; i++) {
    const pointLight = new THREE.PointLight(colors[i], 1, 50);
    pointLight.position.set(
      Math.random() * 40 - 20,
      Math.random() * 10 + 5,
      Math.random() * 40 - 20
    );
    scene.add(pointLight);
    
    // 添加光源辅助对象（调试用）
    // const pointLightHelper = new THREE.PointLightHelper(pointLight, 1);
    // scene.add(pointLightHelper);
  }
}

// 设置天空和水面
function setupSkyAndWater() {
  // 创建天空
  sky = new Sky();
  sky.scale.setScalar(10000);
  scene.add(sky);
  
  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 10;
  skyUniforms['rayleigh'].value = 2;
  skyUniforms['mieCoefficient'].value = 0.005;
  skyUniforms['mieDirectionalG'].value = 0.8;
  
  const parameters = {
    elevation: 3,
    azimuth: 115
  };
  
  const phi = THREE.MathUtils.degToRad(90 - parameters.elevation);
  const theta = THREE.MathUtils.degToRad(parameters.azimuth);
  
  sun.setFromSphericalCoords(1, phi, theta);
  
  skyUniforms['sunPosition'].value.copy(sun);
  
  // 创建水面
  const waterGeometry = new THREE.PlaneGeometry(10000, 10000);
  water = new Water(
    waterGeometry,
    {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: new THREE.TextureLoader(loadingManager).load('https://threejs.org/examples/textures/waternormals.jpg', function(texture) {
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      }),
      sunDirection: new THREE.Vector3(),
      sunColor: 0xffffff,
      waterColor: 0x001e0f,
      distortionScale: 3.7,
      fog: scene.fog !== undefined
    }
  );
  
  water.rotation.x = -Math.PI / 2;
  water.position.y = -5;
  scene.add(water);
}

// 创建地形
function createTerrain() {
  // 使用噪声生成地形高度图
  const terrainSize = 100;
  const terrainSegments = 128;
  const terrainGeometry = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegments, terrainSegments);
  terrainGeometry.rotateX(-Math.PI / 2);
  
  // 设置顶点高度
  const vertices = terrainGeometry.attributes.position.array;
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i];
    const z = vertices[i + 2];
    // 使用简化的噪声函数模拟地形
    vertices[i + 1] = Math.sin(x * 0.1) * Math.sin(z * 0.1) * 5;
  }
  
  terrainGeometry.computeVertexNormals();
  
  // 创建地形材质
  const terrainMaterial = new THREE.MeshStandardMaterial({
    color: 0x3d6e4a,
    metalness: 0.1,
    roughness: 0.8,
    flatShading: false
  });
  
  terrainMesh = new THREE.Mesh(terrainGeometry, terrainMaterial);
  terrainMesh.receiveShadow = true;
  terrainMesh.position.y = -5;
  scene.add(terrainMesh);
}

// 创建浮岛
function createFloatingIslands() {
  // 创建几个浮岛
  const islandCount = 5;
  
  for (let i = 0; i < islandCount; i++) {
    // 创建不规则的浮岛形状
    const islandRadius = Math.random() * 5 + 3;
    const islandGeometry = new THREE.CylinderGeometry(islandRadius, islandRadius * 1.2, Math.random() * 3 + 2, 8, 1);
    
    // 扭曲几何体使其看起来更自然
    const vertices = islandGeometry.attributes.position.array;
    for (let j = 0; j < vertices.length; j += 3) {
      const x = vertices[j];
      const y = vertices[j + 1];
      const z = vertices[j + 2];
      const distance = Math.sqrt(x * x + z * z);
      
      // 添加一些随机扭曲
      vertices[j] += Math.sin(y * 0.5) * 0.5;
      vertices[j + 2] += Math.cos(y * 0.5) * 0.5;
      
      // 使底部更尖锐
      if (y < 0) {
        vertices[j] *= 1 - Math.abs(y / 2) * 0.5;
        vertices[j + 2] *= 1 - Math.abs(y / 2) * 0.5;
      }
    }
    
    islandGeometry.computeVertexNormals();
    
    // 创建材质
    const islandMaterial = new THREE.MeshStandardMaterial({
      color: 0x5d4037,
      metalness: 0.1,
      roughness: 0.8,
      flatShading: true
    });
    
    const island = new THREE.Mesh(islandGeometry, islandMaterial);
    island.castShadow = true;
    island.receiveShadow = true;
    
    // 随机位置
    island.position.set(
      Math.random() * 60 - 30,
      Math.random() * 20 + 10,
      Math.random() * 60 - 30
    );
    
    // 随机旋转
    island.rotation.y = Math.random() * Math.PI * 2;
    
    // 添加到场景
    scene.add(island);
    floatingIslands.push({
      mesh: island,
      initialY: island.position.y,
      phase: Math.random() * Math.PI * 2
    });
    
    // 在岛上添加一些植被
    addVegetationToIsland(island, islandRadius);
  }
}

// 在浮岛上添加植被
function addVegetationToIsland(island, radius) {
  // 添加一些简单的树
  const treeCount = Math.floor(Math.random() * 5) + 1;
  
  for (let i = 0; i < treeCount; i++) {
    // 树干
    const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 1.5, 5);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x5d4037 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    
    // 树冠
    const foliageGeometry = new THREE.ConeGeometry(1, 2, 6);
    const foliageMaterial = new THREE.MeshStandardMaterial({ 
      color: Math.random() > 0.5 ? 0x2e7d32 : 0x1b5e20,
      flatShading: true 
    });
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.position.y = 1.5;
    
    // 组合树干和树冠
    const tree = new THREE.Group();
    tree.add(trunk);
    tree.add(foliage);
    
    // 设置树的位置（在岛的顶部随机位置）
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * (radius * 0.7);
    tree.position.set(
      Math.cos(angle) * distance,
      island.geometry.parameters.height / 2 + 0.1,
      Math.sin(angle) * distance
    );
    
    // 随机旋转和缩放
    tree.rotation.y = Math.random() * Math.PI * 2;
    const scale = Math.random() * 0.5 + 0.8;
    tree.scale.set(scale, scale, scale);
    
    tree.castShadow = true;
    tree.receiveShadow = true;
    
    // 添加到岛上
    island.add(tree);
  }
  
  // 添加一些岩石
  const rockCount = Math.floor(Math.random() * 4) + 2;
  
  for (let i = 0; i < rockCount; i++) {
    const rockGeometry = new THREE.DodecahedronGeometry(Math.random() * 0.5 + 0.3, 0);
    const rockMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x7e7e7e,
      roughness: 0.9,
      metalness: 0.1,
      flatShading: true
    });
    
    const rock = new THREE.Mesh(rockGeometry, rockMaterial);
    
    // 设置岩石的位置
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * (radius * 0.8);
    rock.position.set(
      Math.cos(angle) * distance,
      island.geometry.parameters.height / 2 - 0.2,
      Math.sin(angle) * distance
    );
    
    // 随机旋转和缩放
    rock.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
    
    const scale = Math.random() * 0.5 + 0.5;
    rock.scale.set(scale, scale, scale);
    
    rock.castShadow = true;
    rock.receiveShadow = true;
    
    // 添加到岛上
    island.add(rock);
  }
}

// 添加环境装饰
function addEnvironmentDecorations() {
  // 添加魔法粒子效果
  addMagicParticles();
  
  // 添加神秘建筑
  addMysticalStructures();
}

// 添加魔法粒子效果
function addMagicParticles() {
  // 创建粒子系统
  const particleCount = 1000;
  const particles = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  
  // 设置粒子位置和颜色
  for (let i = 0; i < particleCount; i++) {
    // 随机位置
    const x = Math.random() * 100 - 50;
    const y = Math.random() * 50;
    const z = Math.random() * 100 - 50;
    
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    
    // 随机颜色
    const r = Math.random() * 0.5 + 0.5; // 偏向亮色
    const g = Math.random() * 0.5;
    const b = Math.random() * 0.8 + 0.2;
    
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  
  particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particles.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  
  // 创建粒子材质
  const particleMaterial = new THREE.PointsMaterial({
    size: 0.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
  });
  
  // 创建粒子系统
  const particleSystem = new THREE.Points(particles, particleMaterial);
  scene.add(particleSystem);
}

// 添加神秘建筑
function addMysticalStructures() {
  // 创建一个神秘的浮空塔
  const towerHeight = 15;
  const towerRadius = 3;
  
  // 塔基
  const baseGeometry = new THREE.CylinderGeometry(towerRadius * 1.2, towerRadius * 1.5, 2, 6);
  const baseMaterial = new THREE.MeshStandardMaterial({
    color: 0x3c2f2f,
    metalness: 0.2,
    roughness: 0.8
  });
  const base = new THREE.Mesh(baseGeometry, baseMaterial);
  
  // 塔身
  const towerGeometry = new THREE.CylinderGeometry(towerRadius, towerRadius * 1.2, towerHeight - 4, 6);
  const towerMaterial = new THREE.MeshStandardMaterial({
    color: 0x5d4037,
    metalness: 0.3,
    roughness: 0.7
  });
  const tower = new THREE.Mesh(towerGeometry, towerMaterial);
  tower.position.y = towerHeight / 2 - 1;
  
  // 塔顶
  const topGeometry = new THREE.ConeGeometry(towerRadius * 1.1, 3, 6);
  const topMaterial = new THREE.MeshStandardMaterial({
    color: 0x8d6e63,
    metalness: 0.5,
    roughness: 0.5
  });
  const top = new THREE.Mesh(topGeometry, topMaterial);
  top.position.y = towerHeight - 1;
  
  // 组合成塔
  const mysticalTower = new THREE.Group();
  mysticalTower.add(base);
  mysticalTower.add(tower);
  mysticalTower.add(top);
  
  // 添加一些窗户
  for (let i = 0; i < 3; i++) {
    const windowGeometry = new THREE.BoxGeometry(1, 1.5, 0.1);
    const windowMaterial = new THREE.MeshStandardMaterial({
      color: 0x90caf9,
      emissive: 0x90caf9,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.8
    });
    const window = new THREE.Mesh(windowGeometry, windowMaterial);
    
    // 设置窗户位置
    const angle = (i * Math.PI * 2) / 3;
    window.position.set(
      Math.cos(angle) * (towerRadius - 0.1),
      5 + i * 3,
      Math.sin(angle) * (towerRadius - 0.1)
    );
    window.lookAt(window.position.clone().add(new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))));
    
    mysticalTower.add(window);
  }
  
  // 设置塔的位置
  mysticalTower.position.set(0, 5, -20);
  mysticalTower.castShadow = true;
  mysticalTower.receiveShadow = true;
  
  scene.add(mysticalTower);
}

// 窗口大小调整函数
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// 动画循环
function animate() {
  requestAnimationFrame(animate);
  
  const delta = clock.getDelta();
  
  // 更新水面
  if (water) {
    water.material.uniforms['time'].value += delta * 0.5;
  }
  
  // 更新浮岛位置（使其上下浮动）
  if (isSceneReady) {
    for (let i = 0; i < floatingIslands.length; i++) {
      const island = floatingIslands[i];
      island.mesh.position.y = island.initialY + Math.sin(clock.elapsedTime * 0.3 + island.phase) * 1.5;
      island.mesh.rotation.y += delta * 0.05;
    }
  }
  
  // 更新控制器
  controls.update();
  
  // 渲染场景
  renderer.render(scene, camera);
}

// 启动应用
init();