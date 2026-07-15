const size = 30;
const speed = 70;

let score = 0;
let snake = [];
let idE;
let dx, dy;
let gameInterval;
let gameState = "start";
let botOn = false;

// ================= AUDIO =================
let audioCtx;
let musicGain;
let musicOn = true;
let musicInterval;
let noteIndex = 0;
const musicNotes = [261.63, 329.63, 392.00, 329.63, 392.00, 493.88, 392.00, 329.63];

function initAudio(){
    if(audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    musicGain = audioCtx.createGain();
    musicGain.gain.value = musicOn ? 0.12 : 0;
    musicGain.connect(audioCtx.destination);
}

function playTone(freq, duration, type, gainValue, dest){
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = gainValue;
    osc.connect(gain);
    gain.connect(dest);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.stop(audioCtx.currentTime + duration);
}

function eatSound(){
    if(!audioCtx) return;
    playTone(880, 0.12, "square", 0.18, audioCtx.destination);
    setTimeout(()=>playTone(1300, 0.1, "square", 0.15, audioCtx.destination), 60);
}

function loseSound(){
    if(!audioCtx) return;
    playTone(300, 0.2, "sawtooth", 0.2, audioCtx.destination);
    setTimeout(()=>playTone(200, 0.25, "sawtooth", 0.2, audioCtx.destination), 150);
    setTimeout(()=>playTone(100, 0.35, "sawtooth", 0.2, audioCtx.destination), 300);
}

function startMusic(){
    if(musicInterval || !audioCtx) return;
    noteIndex = 0;
    musicInterval = setInterval(()=>{
        const osc = audioCtx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = musicNotes[noteIndex % musicNotes.length];
        osc.connect(musicGain);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
        noteIndex++;
    }, 400);
}

function stopMusic(){
    clearInterval(musicInterval);
    musicInterval = null;
}

function toggleMusic(){
    musicOn = !musicOn;
    if(musicGain) musicGain.gain.value = musicOn ? 0.12 : 0;
    document.getElementById("musicBtn").textContent = musicOn ? "🔊" : "🔇";
}

// ================= BOARD HELPERS =================
function clearBoard(){
    document.querySelectorAll("#playGround td").forEach(td => {
        td.classList.remove("snake-head","snake-body","food-cell");
    });
}

function eat(){
    let nx, ny, id;
    do{
        nx = Math.floor(Math.random()*size);
        ny = Math.floor(Math.random()*size);
        id = "td"+nx+","+ny;
    } while(snake.some(part => part.x === nx && part.y === ny));

    document.getElementById(id).classList.add("food-cell");
    return id;
}

function setDirection(key){
    if(key === "ArrowRight" && dy != -1){ dx = 0; dy = 1; }
    if(key === "ArrowLeft"  && dy != 1) { dx = 0; dy = -1; }
    if(key === "ArrowUp"    && dx != 1) { dx = -1; dy = 0; }
    if(key === "ArrowDown"  && dx != -1){ dx = 1; dy = 0; }
}

// ================= AUTO PLAY (BOT) — BFS =================
function getNeighbors(cell){
    return [
        {x: (cell.x - 1 + size) % size, y: cell.y, key: "ArrowUp"},
        {x: (cell.x + 1) % size,        y: cell.y, key: "ArrowDown"},
        {x: cell.x, y: (cell.y - 1 + size) % size, key: "ArrowLeft"},
        {x: cell.x, y: (cell.y + 1) % size,        key: "ArrowRight"},
    ];
}

function bfsPath(start, target, obstacles){
    let visited = new Set();
    let obstacleSet = new Set(obstacles.map(o => o.x + "," + o.y));
    visited.add(start.x + "," + start.y);

    let queue = [{x: start.x, y: start.y, path: []}];

    while(queue.length > 0){
        let current = queue.shift();

        if(current.x === target.x && current.y === target.y){
            return current.path;
        }

        for(let n of getNeighbors(current)){
            let nKey = n.x + "," + n.y;
            if(visited.has(nKey) || obstacleSet.has(nKey)) continue;

            visited.add(nKey);
            queue.push({ x: n.x, y: n.y, path: [...current.path, n.key] });
        }
    }
    return null;
}

function floodFillSize(start, obstacles){
    let visited = new Set();
    let obstacleSet = new Set(obstacles.map(o => o.x + "," + o.y));
    let startKey = start.x + "," + start.y;

    if(obstacleSet.has(startKey)) return 0;

    visited.add(startKey);
    let queue = [start];
    let count = 0;

    while(queue.length > 0){
        let current = queue.shift();
        count++;

        for(let n of getNeighbors(current)){
            let nKey = n.x + "," + n.y;
            if(visited.has(nKey) || obstacleSet.has(nKey)) continue;
            visited.add(nKey);
            queue.push(n);
        }
    }
    return count;
}

function botMove(){
    let head = snake[0];

    let coords = idE.replace("td","").split(",");
    let food = { x: parseInt(coords[0]), y: parseInt(coords[1]) };

    let obstacles = snake.slice(0, -1);

    let path = bfsPath(head, food, obstacles);

    if(path && path.length > 0){
        setDirection(path[0]);
        return;
    }

    let backX = (head.x - dx + size) % size;
    let backY = (head.y - dy + size) % size;

    let neighbors = getNeighbors(head).filter(n => !(n.x === backX && n.y === backY));
    let candidates = neighbors.length > 0 ? neighbors : getNeighbors(head);

    let bestMove = null;
    let bestSpace = -1;

    for(let n of candidates){
        let isObstacle = obstacles.some(o => o.x === n.x && o.y === n.y);
        if(isObstacle) continue;

        let space = floodFillSize(n, obstacles);
        if(space > bestSpace){
            bestSpace = space;
            bestMove = n.key;
        }
    }

    if(bestMove){
        setDirection(bestMove);
    }
}

// ================= GAME LOOP =================
function tick(){

    if(botOn){
        botMove();
    }

    for(let part of snake){
        let id = "td"+part.x+","+part.y;
        document.getElementById(id).classList.remove("snake-head","snake-body");
    }

    for(let i=snake.length-1; i>0; i--){
        snake[i].x = snake[i-1].x;
        snake[i].y = snake[i-1].y;
    }

    snake[0].x = (snake[0].x + dx + size) % size;
    snake[0].y = (snake[0].y + dy + size) % size;

    for(let i=1; i<snake.length; i++){
        if(snake[i].x === snake[0].x && snake[i].y === snake[0].y){
            gameOver();
            return;
        }
    }

    let head = "td"+snake[0].x+","+snake[0].y;

    if(head === idE){
        snake.push({ x: snake[snake.length-1].x, y: snake[snake.length-1].y });
        score++;
        document.getElementById("score").value = String(score);
        eatSound();
        document.getElementById(idE).classList.remove("food-cell");
        idE = eat();
    }

    for(let i=0; i<snake.length; i++){
        let id = "td"+snake[i].x+","+snake[i].y;
        document.getElementById(id).classList.add(i === 0 ? "snake-head" : "snake-body");
    }
}

// ================= GAME STATE =================
function resetGame(){
    clearInterval(gameInterval);
    clearBoard();

    score = 0;
    document.getElementById("score").value = "0";
    dx = 1;
    dy = 0;
    snake = [{x: Math.floor(size/2), y: Math.floor(size/2)}];

    idE = eat();
}

function startGame(){
    initAudio();
    if(audioCtx.state === "suspended") audioCtx.resume();

    resetGame();
    gameState = "playing";

    document.getElementById("startScreen").classList.add("hidden");
    document.getElementById("gameOverScreen").classList.add("hidden");

    startMusic();
    gameInterval = setInterval(tick, speed);
}

function gameOver(){
    gameState = "over";
    clearInterval(gameInterval);
    stopMusic();
    loseSound();

    document.getElementById("finalScore").textContent = "Score: " + score;
    document.getElementById("gameOverScreen").classList.remove("hidden");
}

// ================= EVENTS =================
window.addEventListener("load", function(){

    document.getElementById("playBtn").addEventListener("click", startGame);
    document.getElementById("replayBtn").addEventListener("click", startGame);
    document.getElementById("musicBtn").addEventListener("click", toggleMusic);

    document.getElementById("bot").addEventListener("change", function(){
        botOn = this.checked;
    });

    document.addEventListener("keydown", function(event){
        if(gameState === "playing" && !botOn) setDirection(event.key);
    });

    let touchStartX = 0, touchStartY = 0;

    document.addEventListener("touchstart", function(event){
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
    }, false);

    document.addEventListener("touchend", function(event){
        if(gameState !== "playing" || botOn) return;
        let diffX = event.changedTouches[0].clientX - touchStartX;
        let diffY = event.changedTouches[0].clientY - touchStartY;
        if(Math.abs(diffX) < 10 && Math.abs(diffY) < 10) return;

        if(Math.abs(diffX) > Math.abs(diffY)){
            setDirection(diffX > 0 ? "ArrowRight" : "ArrowLeft");
        } else {
            setDirection(diffY > 0 ? "ArrowDown" : "ArrowUp");
        }
    }, false);

    document.getElementById("btnUp").addEventListener("click", ()=> gameState==="playing" && !botOn && setDirection("ArrowUp"));
    document.getElementById("btnDown").addEventListener("click", ()=> gameState==="playing" && !botOn && setDirection("ArrowDown"));
    document.getElementById("btnLeft").addEventListener("click", ()=> gameState==="playing" && !botOn && setDirection("ArrowLeft"));
    document.getElementById("btnRight").addEventListener("click", ()=> gameState==="playing" && !botOn && setDirection("ArrowRight"));
});