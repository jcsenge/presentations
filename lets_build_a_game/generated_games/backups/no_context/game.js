const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 0, 750);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(50, 100, 50);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.width = 2048;
directionalLight.shadow.mapSize.height = 2048;
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 500;
directionalLight.shadow.camera.left = -100;
directionalLight.shadow.camera.right = 100;
directionalLight.shadow.camera.top = 100;
directionalLight.shadow.camera.bottom = -100;
scene.add(directionalLight);

const groundGeometry = new THREE.PlaneGeometry(200, 200, 50, 50);
const groundMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x228b22,
    roughness: 0.8,
    metalness: 0.2
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

for (let i = 0; i < groundGeometry.attributes.position.count; i++) {
    const x = groundGeometry.attributes.position.getX(i);
    const y = groundGeometry.attributes.position.getY(i);
    const noise = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 2;
    groundGeometry.attributes.position.setZ(i, noise);
}
groundGeometry.computeVertexNormals();

scene.add(ground);

const playerGeometry = new THREE.BoxGeometry(1, 2, 1);
const playerMaterial = new THREE.MeshStandardMaterial({ color: 0xff4444 });
const player = new THREE.Mesh(playerGeometry, playerMaterial);
player.position.y = 1;
player.castShadow = true;
scene.add(player);

camera.position.set(0, 5, 10);

const keys = {
    w: false,
    a: false,
    s: false,
    d: false,
    space: false
};

let mouseX = 0;
let mouseY = 0;
let isPointerLocked = false;

document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) keys[key] = true;
    if (key === ' ') keys.space = true;
});

document.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) keys[key] = false;
    if (key === ' ') keys.space = false;
});

renderer.domElement.addEventListener('click', () => {
    renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
    isPointerLocked = document.pointerLockElement === renderer.domElement;
});

document.addEventListener('mousemove', (e) => {
    if (isPointerLocked) {
        mouseX += e.movementX * 0.002;
        mouseY -= e.movementY * 0.002;
        mouseY = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, mouseY));
    }
});

const playerVelocity = { x: 0, y: 0, z: 0 };
const moveSpeed = 0.15;
const jumpStrength = 0.3;
const gravity = -0.015;
let isOnGround = false;

const collectibles = [];
let score = 0;

function createCollectible() {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0xffd700,
        emissive: 0xffaa00,
        metalness: 0.8,
        roughness: 0.2
    });
    const sphere = new THREE.Mesh(geometry, material);
    
    const angle = Math.random() * Math.PI * 2;
    const distance = 20 + Math.random() * 60;
    sphere.position.x = Math.cos(angle) * distance;
    sphere.position.z = Math.sin(angle) * distance;
    sphere.position.y = 2;
    sphere.castShadow = true;
    
    scene.add(sphere);
    collectibles.push(sphere);
}

for (let i = 0; i < 15; i++) {
    createCollectible();
}

const obstacles = [];
function createObstacles() {
    for (let i = 0; i < 20; i++) {
        const size = 2 + Math.random() * 4;
        const geometry = new THREE.BoxGeometry(size, size, size);
        const material = new THREE.MeshStandardMaterial({ 
            color: Math.random() * 0xffffff,
            roughness: 0.7
        });
        const obstacle = new THREE.Mesh(geometry, material);
        
        const angle = Math.random() * Math.PI * 2;
        const distance = 15 + Math.random() * 70;
        obstacle.position.x = Math.cos(angle) * distance;
        obstacle.position.z = Math.sin(angle) * distance;
        obstacle.position.y = size / 2;
        obstacle.castShadow = true;
        obstacle.receiveShadow = true;
        
        scene.add(obstacle);
        obstacles.push(obstacle);
    }
}
createObstacles();

function updatePlayer() {
    const forward = new THREE.Vector3(
        Math.sin(mouseX),
        0,
        Math.cos(mouseX)
    );
    const right = new THREE.Vector3(
        Math.sin(mouseX + Math.PI / 2),
        0,
        Math.cos(mouseX + Math.PI / 2)
    );

    if (keys.w) {
        playerVelocity.x += forward.x * moveSpeed;
        playerVelocity.z += forward.z * moveSpeed;
    }
    if (keys.s) {
        playerVelocity.x -= forward.x * moveSpeed;
        playerVelocity.z -= forward.z * moveSpeed;
    }
    if (keys.a) {
        playerVelocity.x -= right.x * moveSpeed;
        playerVelocity.z -= right.z * moveSpeed;
    }
    if (keys.d) {
        playerVelocity.x += right.x * moveSpeed;
        playerVelocity.z += right.z * moveSpeed;
    }

    if (keys.space && isOnGround) {
        playerVelocity.y = jumpStrength;
        isOnGround = false;
    }

    playerVelocity.y += gravity;
    
    playerVelocity.x *= 0.85;
    playerVelocity.z *= 0.85;

    player.position.x += playerVelocity.x;
    player.position.y += playerVelocity.y;
    player.position.z += playerVelocity.z;

    if (player.position.y <= 1) {
        player.position.y = 1;
        playerVelocity.y = 0;
        isOnGround = true;
    }

    const boundary = 95;
    player.position.x = Math.max(-boundary, Math.min(boundary, player.position.x));
    player.position.z = Math.max(-boundary, Math.min(boundary, player.position.z));
}

function updateCamera() {
    const cameraDistance = 10;
    const cameraHeight = 5;
    
    camera.position.x = player.position.x - Math.sin(mouseX) * cameraDistance;
    camera.position.z = player.position.z - Math.cos(mouseX) * cameraDistance;
    camera.position.y = player.position.y + cameraHeight + Math.sin(mouseY) * 5;
    
    camera.lookAt(
        player.position.x + Math.sin(mouseX) * 5,
        player.position.y + 1,
        player.position.z + Math.cos(mouseX) * 5
    );
}

function checkCollectibles() {
    for (let i = collectibles.length - 1; i >= 0; i--) {
        const collectible = collectibles[i];
        const distance = player.position.distanceTo(collectible.position);
        
        collectible.rotation.y += 0.05;
        
        if (distance < 2) {
            scene.remove(collectible);
            collectibles.splice(i, 1);
            score++;
            document.getElementById('score').textContent = `Score: ${score}`;
            
            if (collectibles.length < 5) {
                createCollectible();
            }
        }
    }
}

function animate() {
    requestAnimationFrame(animate);
    
    updatePlayer();
    updateCamera();
    checkCollectibles();
    
    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
