const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const drawBtn = document.getElementById('drawBtn');
const eraseBtn = document.getElementById('eraseBtn');
const undoBtn = document.getElementById('undoBtn');
const clearBtn = document.getElementById('clearBtn');
const stampBtn = document.getElementById('stampBtn');
const sizeInput = document.getElementById('sizeInput');
const colorInput = document.getElementById('colorInput');

let mode = 'draw';
const history = [];

function saveState() {
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
}

function undo() {
    if (!history.length) return;
    console.log('undo');
    ctx.putImageData(history.pop(), 0, 0);
}

function clearCanvas() {
    saveState();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function setMode(nextMode, activeBtn) {
    mode = nextMode;
    console.log('current mod',mode);
    [drawBtn, eraseBtn, stampBtn].forEach((btn) => btn.classList.remove('active'));
    activeBtn.classList.add('active');
}

function drawStamp(x, y) {
    const outer = Number(sizeInput.value) * 2 + 12;
    const inner = outer / 2.5;

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = colorInput.value;
    ctx.beginPath();

    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const sx = x + Math.cos(angle) * r;
        const sy = y + Math.sin(angle) * r;

        if (i === 0) {
            ctx.moveTo(sx, sy);
        } else {
            ctx.lineTo(sx, sy);
        }
    }

    ctx.closePath();
    ctx.fill();
}
// ші допоміг прописати алгоритм для малювання зірочки
function* canvasState(onDraw = () => {}, onIdle = () => {}, onDown = () => {}) {
    const STATE = {
        IDLE: 'idle',
        DRAW: 'draw',
    };
    let currentState = STATE.IDLE;

    while (true) {
        const event = yield;

        const rect = canvas.getBoundingClientRect();
        const xRatio = canvas.width / rect.width;
        const yRatio = canvas.height / rect.height;
        const x = (event.clientX - rect.x) * xRatio;
        const y = (event.clientY - rect.y) * yRatio;

        if (event.type === 'mousedown' && currentState === STATE.IDLE) {
            currentState = STATE.DRAW;
            onDown(x, y);
        } else if (event.type === 'mouseup' && currentState === STATE.DRAW) {
            currentState = STATE.IDLE;
            onIdle(x, y);
        } else if (event.type === 'mouseleave') {
            currentState = STATE.IDLE;
            onIdle(x, y);
        } else if (event.type === 'mousemove' && currentState === STATE.IDLE) {
            onIdle(x, y);
        } else if (event.type === 'mousemove' && currentState === STATE.DRAW) {
            onDraw(x, y);
        }
    }
}

const prev = {
    x: undefined,
    y: undefined,
};

const state = canvasState(
    (x, y) => {
        if (mode === 'stamp') return;

        ctx.beginPath();
        if (prev.x !== undefined && prev.y !== undefined) {
            ctx.moveTo(prev.x, prev.y);
        }
        ctx.lineTo(x, y);

        ctx.globalCompositeOperation = mode === 'erase' ? '#000' : 'source-over';// це допоміг ші написати
        ctx.strokeStyle = mode === 'erase' ? 'rgba(0,0,0,1)' : colorInput.value;
        ctx.lineWidth = Number(sizeInput.value);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.closePath();

        prev.x = x;
        prev.y = y;
    },
    () => {
        prev.x = undefined;
        prev.y = undefined;
    },
    (x, y) => {
        saveState();
        if (mode === 'stamp') {
            drawStamp(x, y);
        }
    }
);

canvas.addEventListener('mousedown', (e) => state.next(e));
canvas.addEventListener('mouseup', (e) => state.next(e));
canvas.addEventListener('mousemove', (e) => state.next(e));
canvas.addEventListener('mouseleave', (e) => state.next(e));

drawBtn.addEventListener('click', () => setMode('draw', drawBtn));
eraseBtn.addEventListener('click', () => setMode('erase', eraseBtn));
stampBtn.addEventListener('click', () => setMode('stamp', stampBtn));
undoBtn.addEventListener('click', undo);
clearBtn.addEventListener('click', clearCanvas);
// ші використовувався щоб знаходити баги та причину чому функції не працювали