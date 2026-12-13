const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d');
let currentTab = 'tab3d';
const modeSelect = document.getElementById('artMode');
let firstGridPoint = null;
let particles = [];
let windTime = 0;
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let hue = 0;

function resizeCanvas() {
    if (window.innerWidth <= 768) {
        const sidebarH = document.querySelector('.sidebar').offsetHeight;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight - sidebarH;
    } else {
        canvas.width = window.innerWidth - 310;
        canvas.height = window.innerHeight;
    }
    if (currentTab === 'tabRaster') {
        drawGrid();
    }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        currentTab = btn.dataset.tab;
        document.getElementById(currentTab).classList.add('active');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (currentTab === 'tabRaster') {
            firstGridPoint = null;
            drawGrid();
        }
    });
});

const shapes3D = {
    cube: {
        vertices: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
        edges: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],
        faces: [[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[0,3,7,4],[1,2,6,5]]
    },
    pyramid: {
        vertices: [[0,-1.3,0],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],
        edges: [[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]],
        faces: [[1,2,3,4],[0,1,2],[0,2,3],[0,3,4],[0,4,1]]
    },
    octahedron: {
        vertices: [[0,-1.4,0],[0,1.4,0],[-1.2,0,0],[1.2,0,0],[0,0,-1.2],[0,0,1.2]],
        edges: [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]],
        faces: [[0,2,4],[0,4,3],[0,3,5],[0,5,2],[1,2,4],[1,4,3],[1,3,5],[1,5,2]]
    }
};

function project3D(v, rx, ry, scale) {
    const x = v[0], y = v[1], z = v[2];
    const y1 = y * Math.cos(rx) - z * Math.sin(rx);
    const z1 = y * Math.sin(rx) + z * Math.cos(rx);
    const x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
    const z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
    const fov = 4 / (4 + z2);
    return {
        x: canvas.width / 2 + x2 * scale * fov,
        y: canvas.height / 2 + y1 * scale * fov
    };
}

function render3D() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rotXEl = document.getElementById('rotX');
    const rotYEl = document.getElementById('rotY');
    if (document.getElementById('autoRotate3d').checked) {
        rotXEl.value = (parseFloat(rotXEl.value) + 0.6) % 360;
        rotYEl.value = (parseFloat(rotYEl.value) + 0.9) % 360;
    }
    document.getElementById('rotXVal').innerText = Math.round(rotXEl.value);
    document.getElementById('rotYVal').innerText = Math.round(rotYEl.value);
    const scale = parseFloat(document.getElementById('zoom3d').value);
    document.getElementById('zoomVal').innerText = scale;

    const rx = (rotXEl.value * Math.PI) / 180;
    const ry = (rotYEl.value * Math.PI) / 180;
    const obj = shapes3D[document.getElementById('shape3d').value];
    const projected = obj.vertices.map(v => project3D(v, rx, ry, scale));

    if (document.getElementById('render3dStyle').value === 'solid') {
        obj.faces.forEach((f, idx) => {
            ctx.beginPath();
            ctx.moveTo(projected[f[0]].x, projected[f[0]].y);
            for (let i = 1; i < f.length; i++) {
                ctx.lineTo(projected[f[i]].x, projected[f[i]].y);
            }
            ctx.closePath();
            ctx.fillStyle = 'hsla(' + (idx * 50 + 190) + ', 85%, 50%, 0.25)';
            ctx.fill();
        });
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#38bdf8';
    obj.edges.forEach(edge => {
        const a = edge[0], b = edge[1];
        ctx.beginPath();
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
        ctx.stroke();
    });

    ctx.fillStyle = '#fbbf24';
    projected.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.shadowBlur = 0;
}

const cellSize = 24;

function drawGrid() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += cellSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += cellSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

function plotPixel(gx, gy, color) {
    ctx.fillStyle = color || '#38bdf8';
    ctx.fillRect(gx * cellSize + 1, gy * cellSize + 1, cellSize - 2, cellSize - 2);
}

function animatePixels(pixels, algoName) {
    const log = document.getElementById('pixelLog');
    log.innerHTML = '<b>' + algoName + ' (' + pixels.length + ' pixels):</b><br>';
    let i = 0;
    const timer = setInterval(() => {
        if (i >= pixels.length) {
            clearInterval(timer);
            return;
        }
        const px = pixels[i].x;
        const py = pixels[i].y;
        plotPixel(px, py, (i === 0 || i === pixels.length - 1) ? '#fbbf24' : '#38bdf8');
        log.innerHTML += 'Step ' + (i + 1) + ': (' + px + ', ' + py + ')<br>';
        log.scrollTop = log.scrollHeight;
        i++;
    }, 60);
}

function runRasterAlgo(p1, p2) {
    const algo = document.getElementById('algoSelect').value;
    const pixels = [];
    let x1 = p1.x, y1 = p1.y, x2 = p2.x, y2 = p2.y;

    if (algo === 'dda') {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const steps = Math.max(Math.abs(dx), Math.abs(dy));
        if (steps === 0) {
            pixels.push({ x: x1, y: y1 });
            animatePixels(pixels, 'DDA Line');
            return;
        }
        const xInc = dx / steps;
        const yInc = dy / steps;
        let x = x1, y = y1;
        for (let k = 0; k <= steps; k++) {
            pixels.push({ x: Math.round(x), y: Math.round(y) });
            x += xInc;
            y += yInc;
        }
        animatePixels(pixels, 'DDA Line');
    } else if (algo === 'bresenham') {
        const dx = Math.abs(x2 - x1);
        const dy = Math.abs(y2 - y1);
        const sx = x1 < x2 ? 1 : -1;
        const sy = y1 < y2 ? 1 : -1;
        let err = dx - dy;
        while (true) {
            pixels.push({ x: x1, y: y1 });
            if (x1 === x2 && y1 === y2) break;
            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x1 += sx;
            }
            if (e2 < dx) {
                err += dx;
                y1 += sy;
            }
        }
        animatePixels(pixels, 'Bresenham Line');
    } else if (algo === 'circle') {
        const r = Math.round(Math.hypot(x2 - x1, y2 - y1));
        let x = 0, y = r, p = 1 - r;
        while (x <= y) {
            pixels.push(
                { x: x1 + x, y: y1 + y }, { x: x1 - x, y: y1 + y },
                { x: x1 + x, y: y1 - y }, { x: x1 - x, y: y1 - y },
                { x: x1 + y, y: y1 + x }, { x: x1 - y, y: y1 + x },
                { x: x1 + y, y: y1 - x }, { x: x1 - y, y: y1 - x }
            );
            x++;
            if (p < 0) {
                p += 2 * x + 1;
            } else {
                y--;
                p += 2 * (x - y) + 1;
            }
        }
        animatePixels(pixels, 'Midpoint Circle (R=' + r + ')');
    }
}

document.getElementById('resetGridBtn').addEventListener('click', () => {
    firstGridPoint = null;
    drawGrid();
    document.getElementById('pixelLog').innerHTML = 'Grid cleared. Click 2 points...';
});

function spawnParticles(x, y) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.8) * 10,
            r: Math.random() * 8 + 6,
            color: 'hsl(' + (Math.random() * 360) + ', 90%, 60%)'
        });
    }
}

function renderPhysics() {
    ctx.fillStyle = 'rgba(9, 11, 18, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const grav = parseFloat(document.getElementById('gravSlider').value);
    const bounce = parseFloat(document.getElementById('bounceSlider').value);
    document.getElementById('gravVal').innerText = grav;
    document.getElementById('bounceVal').innerText = bounce;

    particles.forEach(p => {
        p.vy += grav;
        p.x += p.vx;
        p.y += p.vy;
        if (p.y + p.r > canvas.height) {
            p.y = canvas.height - p.r;
            p.vy *= -bounce;
        }
        if (p.x + p.r > canvas.width) {
            p.x = canvas.width - p.r;
            p.vx *= -bounce;
        }
        if (p.x - p.r < 0) {
            p.x = p.r;
            p.vx *= -bounce;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
    });
}

document.getElementById('clearParticlesBtn').addEventListener('click', () => {
    particles = [];
});

function drawBranch(len, angle, depth, sway) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -len);
    ctx.strokeStyle = 'hsl(' + (120 + depth * 18) + ', 90%, 55%)';
    ctx.lineWidth = depth * 0.8;
    ctx.stroke();
    if (depth <= 1) return;
    ctx.translate(0, -len);

    ctx.save();
    ctx.rotate(((angle + sway) * Math.PI) / 180);
    drawBranch(len * 0.76, angle, depth - 1, sway);
    ctx.restore();

    ctx.save();
ctx.rotate(((-angle + sway) * Math.PI) / 180);
drawBranch(len * 0.76, angle, depth - 1, sway);
ctx.restore();
}
function renderArt() {
const param = parseInt(document.getElementById('artParam').value);
document.getElementById('artParamVal').innerText = param;
if (modeSelect.value === 'fractal') {
ctx.clearRect(0, 0, canvas.width, canvas.height);
windTime += 0.03;
const sway = Math.sin(windTime) * 4;
ctx.save();
ctx.translate(canvas.width / 2, canvas.height - 20);
drawBranch(canvas.height * 0.23, 25, Math.min(param, 11), sway);
ctx.restore();
}
}
function drawMandala(x1, y1, x2, y2) {
const cx = canvas.width / 2;
const cy = canvas.height / 2;
const folds = parseInt(document.getElementById('artParam').value);
const step = (Math.PI * 2) / folds;
ctx.lineWidth = 3;
ctx.lineCap = 'round';
ctx.strokeStyle = 'hsl(' + (hue % 360) + ', 100%, 60%)';
for (let i = 0; i < folds; i++) {
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(i * step);
ctx.beginPath();
ctx.moveTo(x1 - cx, y1 - cy);
ctx.lineTo(x2 - cx, y2 - cy);
ctx.stroke();
ctx.scale(1, -1);
ctx.beginPath();
ctx.moveTo(x1 - cx, y1 - cy);
ctx.lineTo(x2 - cx, y2 - cy);
ctx.stroke();
ctx.restore();
}
hue += 3;
}
document.getElementById('clearArtBtn').addEventListener('click', () => {
ctx.clearRect(0, 0, canvas.width, canvas.height);
});
modeSelect.addEventListener('change', () => {
ctx.clearRect(0, 0, canvas.width, canvas.height);
});
function handlePointerDown(x, y) {
if (currentTab === 'tabRaster') {
const gx = Math.floor(x / cellSize);
const gy = Math.floor(y / cellSize);
plotPixel(gx, gy, '#fbbf24');
if (!firstGridPoint) {
firstGridPoint = { x: gx, y: gy };
document.getElementById('pixelLog').innerHTML = 'Start Point: (' + gx + ', ' + gy + '). Click second point...';
} else {
runRasterAlgo(firstGridPoint, { x: gx, y: gy });
firstGridPoint = null;
}
} else if (currentTab === 'tabPhysics') {
spawnParticles(x, y);
} else if (currentTab === 'tabArt' && modeSelect.value === 'mandala') {
isDrawing = true;
lastX = x;
lastY = y;
}
}
canvas.addEventListener('mousedown', e => handlePointerDown(e.offsetX, e.offsetY));
canvas.addEventListener('mousemove', e => {
if (isDrawing && currentTab === 'tabArt') {
drawMandala(lastX, lastY, e.offsetX, e.offsetY);
lastX = e.offsetX;
lastY = e.offsetY;
}
});
canvas.addEventListener('mouseup', () => {
isDrawing = false;
});
canvas.addEventListener('touchstart', e => {
e.preventDefault();
const r = canvas.getBoundingClientRect();
const t = e.touches.item(0);
handlePointerDown(t.clientX - r.left, t.clientY - r.top);
}, { passive: false });
canvas.addEventListener('touchmove', e => {
if (!isDrawing || currentTab !== 'tabArt') return;
e.preventDefault();
const r = canvas.getBoundingClientRect();
const t = e.touches.item(0);
const cx = t.clientX - r.left;
const cy = t.clientY - r.top;
drawMandala(lastX, lastY, cx, cy);
lastX = cx;
lastY = cy;
}, { passive: false });
canvas.addEventListener('touchend', () => {
isDrawing = false;
});
document.getElementById('saveBtn').addEventListener('click', () => {
const link = document.createElement('a');
link.download = 'cg-lab-' + currentTab + '.png';
link.href = canvas.toDataURL();
link.click();
});
function loop() {
if (currentTab === 'tab3d') {
render3D();
} else if (currentTab === 'tabPhysics') {
renderPhysics();
} else if (currentTab === 'tabArt') {
renderArt();
}
requestAnimationFrame(loop);
}
loop();