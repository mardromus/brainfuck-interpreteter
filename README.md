# 🧠 Mathematical Matrix Brainfuck Interpreter(Memory Tape Visualization)

A highly stylized, hyper-performant, single-page web application that interprets Brainfuck code with a visual aesthetic heavily inspired by classical cyber-punk and "The Matrix". Designed to look sleek, responsive, and incredibly mathematical.

## ✨ Features

-   **Cinematic Matrix Environment:** A 4K-quality background `<canvas>` animation pumping out glowing, mathematical digital "rain" at silky smooth frame rates.
-   **Glassmorphic Terminal:** The primary interface floats gracefully over the background utilizing modern CSS properties (`backdrop-filter`) and is bathed in neon-green and deep cyan glows. 
-   **Zero-Delay Array Tape Visualization:** Visually track the execution of your Brainfuck instructions. The exact memory cells being mutated highlight, pop-out (scale), pulse with a bright aura, and report ASCII character rendering in real-time.
-   **Burst Yield Turbo Engine:** Employs a non-blocking "Turbo" mode. Rather than freezing the JS single thread when executing thousands of consecutive Brainfuck instructions (an issue that usually plagues web interpreters), it utilizes burst-time slicing. It computes exactly 30ms of commands and then sequentially yields to the DOM to allow real-time repainting and prevents memory starvation.
-   **Copy & Share:** A discrete, integrated clipboard output duplicator.

## 🚀 Running the Interpreter

This interpreter has **zero external dependencies** outside of an optional local web server. It uses 100% vanilla Web Technologies (HTML, CSS, JS Canvas Canvas2D).

### Option 1: Browser Direct
Simply clone this repository and double click the `index.html` file to open it in any modern browser!

### Option 2: Local Web Server
If you'd like to test via a local hotrod environment:
```bash
git clone https://github.com/mardromus/brainfuck-interpreter.git
cd brainfuck-interpreteter
npx serve -p 5000 .
```
Then navigate your browser to `http://localhost:5000`.

## 📜 Usage Instructions

1.  Find the `Source Code` text area.
2.  Input standard `><+-.,[]` symbols. (Note: Everything else counts as a comment).
3.  Click right on the big `Run` button!
4.  Adjust the `Speed` via the slider. Pushing it all the way to the right engages real-time Turbo bursts!
     
---
*Wake up, Neo...*
