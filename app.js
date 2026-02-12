// Configuration
const PIXEL_SIZE = 40;
const AUDIO_THRESHOLD = 0.3; // Threshold for loud noise detection
const TARGET_RINGS = 5; // Number of rings in the target
const COOLDOWN_TIME = 12000; // 12 seconds cooldown before next audio detection

// State
let canvas, ctx;
let targetSize = 400;
let particles = [];
let isExploding = false;
let audioContext, analyser, microphone;
let audioInitialized = false;
let lastExplosionTime = 0;
let previousAudioLevel = 0;

// Initialize on load
window.addEventListener('load', init);

function init() {
    canvas = document.getElementById('targetCanvas');
    ctx = canvas.getContext('2d');
    
    // Set initial canvas size
    resizeCanvas();
    
    // Draw the target
    drawTarget();
    
    // Event listeners
    canvas.addEventListener('click', explodeTarget);
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        explodeTarget();
    });
    
    document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);
    window.addEventListener('resize', () => {
        if (!isExploding) {
            resizeCanvas();
            drawTarget();
        }
    });
    
    // Handle fullscreen change events
    document.addEventListener('fullscreenchange', () => {
        if (!isExploding) {
            resizeCanvas();
            drawTarget();
        }
    });
    document.addEventListener('webkitfullscreenchange', () => {
        if (!isExploding) {
            resizeCanvas();
            drawTarget();
        }
    });
    document.addEventListener('mozfullscreenchange', () => {
        if (!isExploding) {
            resizeCanvas();
            drawTarget();
        }
    });
    
    // Initialize audio detection on first user interaction
    document.addEventListener('click', initAudio, { once: true });
    document.addEventListener('touchstart', initAudio, { once: true });
    
    // Start animation loop
    animate();
}

function resizeCanvas() {
    const minDimension = Math.min(window.innerWidth, window.innerHeight);
    
    // Use 100% in fullscreen, 60% otherwise
    const isFullscreen = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
    const percentage = isFullscreen ? 1.0 : 0.6;
    
    targetSize = Math.floor(minDimension * percentage);
    
    // Make sure target size is divisible by pixel size for clean pixels
    targetSize = Math.floor(targetSize / PIXEL_SIZE) * PIXEL_SIZE;
    
    canvas.width = targetSize;
    canvas.height = targetSize;
}

function drawTarget() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const maxRadius = canvas.width / 2;
    
    // Draw pixelated circles
    const pixelCount = Math.floor(canvas.width / PIXEL_SIZE);
    
    for (let py = 0; py < pixelCount; py++) {
        for (let px = 0; px < pixelCount; px++) {
            const x = px * PIXEL_SIZE;
            const y = py * PIXEL_SIZE;
            
            // Calculate distance from center
            const dx = (x + PIXEL_SIZE / 2) - centerX;
            const dy = (y + PIXEL_SIZE / 2) - centerY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // Determine which ring this pixel belongs to
            const ringSize = maxRadius / TARGET_RINGS;
            const ringIndex = Math.floor(distance / ringSize);
            
            // Only draw if within the circle
            if (distance <= maxRadius) {
                // Alternate between red and white
                ctx.fillStyle = ringIndex % 2 === 0 ? '#FF0000' : '#FFFFFF';
                ctx.fillRect(x, y, PIXEL_SIZE, PIXEL_SIZE);
            }
        }
    }
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().then(() => {
            resizeCanvas();
            drawTarget();
        }).catch(err => {
            console.error('Error attempting to enable fullscreen:', err);
        });
    } else {
        document.exitFullscreen();
    }
}

async function initAudio() {
    if (audioInitialized) return;
    
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        microphone = audioContext.createMediaStreamSource(stream);
        microphone.connect(analyser);
        
        audioInitialized = true;
        console.log('Audio detection initialized');
    } catch (err) {
        console.error('Error initializing audio:', err);
    }
}

function updateAudioLevel() {
    if (!audioInitialized || !analyser) return 0;
    
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);
    
    // Use peak volume for detecting sharp sounds like claps
    const max = Math.max(...dataArray);
    return max / 255;
}

function checkAudioSpike(currentLevel) {
    // Detect a SPIKE - sudden increase in volume
    const spike = currentLevel - previousAudioLevel;
    
    // Trigger on loud spikes (sudden loud sounds like claps)
    return spike > AUDIO_THRESHOLD;
}

function explodeTarget() {
    if (isExploding) return;
    
    isExploding = true;
    lastExplosionTime = Date.now();
    
    // Create particles from the target pixels
    const pixelCount = Math.floor(canvas.width / PIXEL_SIZE);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const maxRadius = canvas.width / 2;
    
    for (let py = 0; py < pixelCount; py++) {
        for (let px = 0; px < pixelCount; px++) {
            const x = px * PIXEL_SIZE;
            const y = py * PIXEL_SIZE;
            
            const dx = (x + PIXEL_SIZE / 2) - centerX;
            const dy = (y + PIXEL_SIZE / 2) - centerY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance <= maxRadius) {
                const ringSize = maxRadius / TARGET_RINGS;
                const ringIndex = Math.floor(distance / ringSize);
                const color = ringIndex % 2 === 0 ? '#FF0000' : '#FFFFFF';
                
                // Calculate velocity away from center
                const angle = Math.atan2(dy, dx);
                const speed = 3 + Math.random() * 5;
                
                particles.push({
                    x: x,
                    y: y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    rotation: Math.random() * Math.PI * 2,
                    rotationSpeed: (Math.random() - 0.5) * 0.2,
                    color: color,
                    size: PIXEL_SIZE,
                    life: 1.0
                });
            }
        }
    }
    
    // Show points display
    document.getElementById('pointsDisplay').classList.remove('hidden');
    
    // Clear particles after 3 seconds but keep showing points
    setTimeout(() => {
        particles = [];
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }, 3000);
    
    // Reset after showing points for 10 seconds
    setTimeout(() => {
        isExploding = false;
        document.getElementById('pointsDisplay').classList.add('hidden');
        drawTarget();
    }, 10000);
}

function animate() {
    requestAnimationFrame(animate);
    
    // ALWAYS track audio levels (prevents stale previousAudioLevel)
    const currentAudioLevel = updateAudioLevel();
    
    // Check for loud noise spike (only when target is visible and cooldown passed)
    const now = Date.now();
    const cooldownPassed = (now - lastExplosionTime) > COOLDOWN_TIME;
    
    if (!isExploding && cooldownPassed && checkAudioSpike(currentAudioLevel)) {
        lastExplosionTime = now;
        explodeTarget();
    }
    
    // Update previous audio level with decay (always, even during explosions)
    previousAudioLevel = currentAudioLevel * 0.9;
    
    // Update and draw particles
    if (isExploding && particles.length > 0) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        particles.forEach(particle => {
            // Update position
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.rotation += particle.rotationSpeed;
            
            // Apply gravity
            particle.vy += 0.2;
            
            // Fade out
            particle.life -= 0.01;
            
            // Draw particle
            ctx.save();
            ctx.translate(particle.x + particle.size / 2, particle.y + particle.size / 2);
            ctx.rotate(particle.rotation);
            ctx.globalAlpha = Math.max(0, particle.life);
            ctx.fillStyle = particle.color;
            ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
            ctx.restore();
        });
    }
}
