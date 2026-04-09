const TAPE_SIZE = 300;
let memory = new Array(TAPE_SIZE).fill(0);
let ptr = 0;
let instPtr = 0;
let inputPtr = 0;
let loops = {};
let codeStr = "++++++++++[>+++++++>++++++++++>+++>+<<<<-]>++.>+.+++++++..+++.>++.<<+++++++++++++++.>.+++.------.--------.>+.>.";
let inputStr = "";
let outputStr = "";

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

loops = parseLoops(codeStr);

while (instPtr < codeStr.length) {
    let cmd = codeStr[instPtr];

    switch (cmd) {
        case '>': ptr = (ptr + 1) % TAPE_SIZE; break;
        case '<': ptr = (ptr - 1 + TAPE_SIZE) % TAPE_SIZE; break;
        case '+': memory[ptr] = (memory[ptr] + 1) % 256; break;
        case '-': memory[ptr] = (memory[ptr] - 1 + 256) % 256; break;
        case '.': outputStr += String.fromCharCode(memory[ptr]); break;
        case ',': memory[ptr] = inputPtr < inputStr.length ? inputStr.charCodeAt(inputPtr++) : 0; break;
        case '[': if (memory[ptr] === 0) instPtr = loops[instPtr]; break;
        case ']': if (memory[ptr] !== 0) instPtr = loops[instPtr]; break;
    }

    instPtr++;
}

console.log("Output:");
console.log(outputStr);
