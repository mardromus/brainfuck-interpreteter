/**
 * MATRIX BACKGROUND ANIMATION
 */
const canvas = document.getElementById('matrix-canvas');
const ctx = canvas.getContext('2d');

let width, height;
let columns;
const fontSize = 16;
let drops = [];

// Chars to display (Mathematical + Katakana mix for matrix feel)
const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ∑∫∮∞∇∆∂√∛∜∝∠∡∢∤∦≈≉≡≠≤≥⊂⊃⊆⊇⊕⊗⊥'.split('');

function initMatrix() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    
    columns = Math.floor(width / fontSize);
    drops = [];
    for (let x = 0; x < columns; x++) {
        drops[x] = 1;
    }
}

function drawMatrix() {
    // Translucent black background to create trail
    ctx.fillStyle = 'rgba(5, 5, 16, 0.05)';
    ctx.fillRect(0, 0, width, height);
    
    ctx.font = fontSize + 'px "Space Mono", monospace';
    
    for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        
        // Randomize color slightly between primary and accent
        if (Math.random() > 0.98) {
            ctx.fillStyle = '#0ff0fc'; // Accent glow
            ctx.shadowColor = '#0ff0fc';
            ctx.shadowBlur = 10;
        } else {
            ctx.fillStyle = '#00ff41'; // Primary green
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
        }
        
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);
        
        if (drops[i] * fontSize > height && Math.random() > 0.975) {
            drops[i] = 0;
        }
        drops[i]++;
    }
    requestAnimationFrame(drawMatrix);
}

window.addEventListener('resize', initMatrix);
initMatrix();
drawMatrix();


/**
 * BRAINFUCK INTERPRETER LOGIC & UI
 */
const DOM = {
    code: document.getElementById('code-editor'),
    input: document.getElementById('stdin-editor'),
    output: document.getElementById('stdout-console'),
    tape: document.getElementById('memory-tape'),
    tapeStats: document.getElementById('tape-stats'),
    btnRun: document.getElementById('btn-run'),
    btnStep: document.getElementById('btn-step'),
    btnStop: document.getElementById('btn-stop'),
    btnCopy: document.getElementById('btn-copy'),
    delaySlider: document.getElementById('delay-slider')
};

const TAPE_SIZE = 300; // Display a reasonable number, BF officially is 30k but DOM would lag
let memory = new Array(TAPE_SIZE).fill(0);
let ptr = 0;
let instPtr = 0;
let inputPtr = 0;
let isRunning = false;
let isPaused = false;
let timeoutId = null;
let loops = {};
let codeStr = "";
let inputStr = "";
let outputStr = "";
let stepsCount = 0;

// Initialize Memory Tape DOM
function initTapeDOM() {
    DOM.tape.innerHTML = '';
    for (let i = 0; i < Math.min(TAPE_SIZE, 100); i++) { // Render 100 cells for performance
        const cell = document.createElement('div');
        cell.className = 'tape-cell';
        cell.id = `cell-${i}`;
        
        cell.innerHTML = `
            <div class="cell-index">${i}</div>
            <div class="cell-value">0</div>
            <div class="cell-char">\\0</div>
        `;
        DOM.tape.appendChild(cell);
    }
    updateTapeDOM();
}

function updateTapeDOM(modified = false) {
    // Reset previous active cell visually
    document.querySelectorAll('.tape-cell.active').forEach(el => el.classList.remove('active'));
    
    // Only update within visible bounds
    if (ptr < 100) {
        const activeCell = document.getElementById(`cell-${ptr}`);
        if (activeCell) {
            activeCell.classList.add('active');
            activeCell.querySelector('.cell-value').innerText = memory[ptr];
            
            // Render visible ASCII if possible
            let charCode = memory[ptr];
            let charDisp = "\\0";
            if (charCode > 32 && charCode < 127) {
                charDisp = String.fromCharCode(charCode);
            } else if (charCode === 32) {
                charDisp = "SPC";
            }
            activeCell.querySelector('.cell-char').innerText = charDisp;

            if (modified) {
                activeCell.classList.remove('modified');
                void activeCell.offsetWidth; // Trigger reflow
                activeCell.classList.add('modified');
            }

            // Scroll tape to keep pointer in view
            const container = DOM.tape.parentElement;
            const cellLeft = activeCell.offsetLeft;
            container.scrollTo({
                left: cellLeft - container.offsetWidth / 2 + 30,
                behavior: 'smooth'
            });
        }
    }
    
    DOM.tapeStats.innerText = `Ptr: ${ptr} | Steps: ${stepsCount}`;
}

function parseLoops(code) {
    let stack = [];
    let loopMap = {};
    for (let i = 0; i < code.length; i++) {
        if (code[i] === '[') stack.push(i);
        else if (code[i] === ']') {
            if (stack.length === 0) throw new Error("Unmatched ']' at position " + i);
            let start = stack.pop();
            loopMap[start] = i;
            loopMap[i] = start;
        }
    }
    if (stack.length > 0) throw new Error("Unmatched '[' at position " + stack[0]);
    return loopMap;
}

function resetInterpreter() {
    clearTimeout(timeoutId);
    isRunning = false;
    isPaused = false;
    memory.fill(0);
    ptr = 0;
    instPtr = 0;
    inputPtr = 0;
    stepsCount = 0;
    outputStr = "";
    DOM.output.innerHTML = '<span class="blinking-cursor">_</span>';
    
    DOM.btnRun.innerHTML = '<i class="fas fa-play"></i> Run';
    DOM.btnRun.classList.remove('btn-danger');
    DOM.btnRun.classList.add('btn-primary');
    
    initTapeDOM();
}

function appendOutput(str) {
    outputStr += str;
    DOM.output.innerHTML = outputStr + '<span class="blinking-cursor">_</span>';
    DOM.output.scrollTop = DOM.output.scrollHeight;
}

function executeStep() {
    if (instPtr >= codeStr.length) {
        finishExecution(true);
        return;
    }

    let isTurbo = parseInt(DOM.delaySlider.value) === 1000;
    let burstStart = performance.now();
    let stepsInBurst = 0;
    let tapeModified = false;

    while (instPtr < codeStr.length) {
        let cmd = codeStr[instPtr];
        let currentModified = false;

        switch (cmd) {
            case '>': ptr = (ptr + 1) % TAPE_SIZE; break;
            case '<': ptr = (ptr - 1 + TAPE_SIZE) % TAPE_SIZE; break;
            case '+': memory[ptr] = (memory[ptr] + 1) % 256; currentModified = true; break;
            case '-': memory[ptr] = (memory[ptr] - 1 + 256) % 256; currentModified = true; break;
            case '.': appendOutput(String.fromCharCode(memory[ptr])); break;
            case ',': memory[ptr] = inputPtr < inputStr.length ? inputStr.charCodeAt(inputPtr++) : 0; currentModified = true; break;
            case '[': if (memory[ptr] === 0) instPtr = loops[instPtr]; break;
            case ']': if (memory[ptr] !== 0) instPtr = loops[instPtr]; break;
        }

        instPtr++;
        stepsCount++;
        if ("><+-.,[]".includes(cmd)) tapeModified = tapeModified || currentModified;

        if (!isTurbo) {
            // Only execute one valid command, or skip if invalid
            if ("><+-.,[]".includes(cmd)) break;
        } else {
            // In Turbo mode, execute many commands
            stepsInBurst++;
            if (stepsInBurst % 50000 === 0) { // Check time periodically
                if (performance.now() - burstStart > 30) { // Limit to 30ms bursts
                    break;
                }
            }
        }
    }

    updateTapeDOM(tapeModified);

    if (instPtr >= codeStr.length) {
        finishExecution(true);
        return;
    }

    if (isRunning && !isPaused) {
        let delay = isTurbo ? 0 : 1001 - parseInt(DOM.delaySlider.value);
        timeoutId = setTimeout(executeStep, delay);
    }
}

function finishExecution(success = true) {
    isRunning = false;
    isPaused = false;
    DOM.btnRun.innerHTML = '<i class="fas fa-play"></i> Run';
    DOM.btnRun.classList.remove('btn-danger');
    DOM.btnRun.classList.add('btn-primary');
    if (success) appendOutput("\n\n[Process completed]");
}

// Event Listeners
DOM.btnRun.addEventListener('click', () => {
    if (isRunning) {
        // Pause logic
        isPaused = true;
        isRunning = false;
        clearTimeout(timeoutId);
        DOM.btnRun.innerHTML = '<i class="fas fa-play"></i> Resume';
        DOM.btnRun.classList.remove('btn-danger');
        DOM.btnRun.classList.add('btn-primary');
    } else {
        if (instPtr === 0 || instPtr >= codeStr.length) {
            // New execution
            resetInterpreter();
            codeStr = DOM.code.value.trim();
            if (codeStr === "") {
                alert("Please enter some Brainfuck code to run.");
                return;
            }
            inputStr = DOM.input.value;
            try {
                loops = parseLoops(codeStr);
            } catch (e) {
                alert("Syntax Error: " + e.message);
                return;
            }
        }
        
        isRunning = true;
        isPaused = false;
        DOM.btnRun.innerHTML = '<i class="fas fa-pause"></i> Pause';
        DOM.btnRun.classList.remove('btn-primary');
        DOM.btnRun.classList.add('btn-danger');
        
        executeStep();
    }
});

DOM.btnStep.addEventListener('click', () => {
    if (instPtr === 0 || instPtr >= codeStr.length) {
        resetInterpreter();
        codeStr = DOM.code.value;
        inputStr = DOM.input.value;
        try { loops = parseLoops(codeStr); } catch (e) { alert(e.message); return; }
    }
    
    isRunning = false;
    isPaused = true;
    clearTimeout(timeoutId);
    
    // UI Update
    DOM.btnRun.innerHTML = '<i class="fas fa-play"></i> Resume';
    DOM.btnRun.classList.remove('btn-danger');
    DOM.btnRun.classList.add('btn-primary');
    
    executeStep();
});

DOM.btnStop.addEventListener('click', () => {
    resetInterpreter();
    appendOutput("\n[Process terminated]");
});

DOM.btnCopy.addEventListener('click', () => {
    navigator.clipboard.writeText(outputStr).then(() => {
        const icon = DOM.btnCopy.querySelector('i');
        icon.className = 'fas fa-check';
        DOM.btnCopy.style.color = 'var(--primary-color)';
        setTimeout(() => {
            icon.className = 'fas fa-copy';
            DOM.btnCopy.style.color = '';
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
});

// Initialize
initTapeDOM();
