
// ============================================
// MIDNIGHT AMUSEMENT PARK - GAME VERSION 2
// ============================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const keys = {};

let started = false;
let horrorMode = false;
let gameOver = false;
let won = false;
let modalOpen = false;

let points = 0;
let prizes = [];
let clock = 60;
let lastTime = 0;

let courseStarted = false;
let courseFinished = false;
let endingIndex = 0;
let soundContext = null;

const player = {
    x: 90,
    y: 300,
    speed: 3.2,
    size: 20
};

const clown = {
    x: 850,
    y: 300,
    size: 43,
    normalSpeed: 0.23,
    chaseSpeed: 0.55
};

const attractions = [
    { name: "Ferris Wheel", x: 180, y: 120, done: false },
    { name: "Carousel", x: 440, y: 120, done: false },
    { name: "Roller Coaster", x: 730, y: 120, done: false }
];

const miniGames = [
    { name: "Balloon Pop", x: 180, y: 420 },
    { name: "Ring Toss", x: 440, y: 420 },
    { name: "Mini Bowling", x: 730, y: 420 }
];

const shop = { x: 870, y: 480 };
const course = { x: 820, y: 300, finishX: 80, finishY: 530 };

const obstacles = [
    { x: 650, y: 220, w: 35, h: 115 },
    { x: 500, y: 365, w: 120, h: 30 },
    { x: 350, y: 220, w: 35, h: 115 },
    { x: 200, y: 365, w: 120, h: 30 }
];

const prizeList = [
    { name: "Small Teddy Bear 🧸", price: 100 },
    { name: "Rubber Duck 🦆", price: 150 },
    { name: "Clown Plush 🤡", price: 250 },
    { name: "Giant Teddy Bear 🐻", price: 400 }
];

// ============================================
// KEYBOARD
// ============================================

window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        e.preventDefault();
    }

    keys[key] = true;

    if (key === "e" && started && !modalOpen && !gameOver && !won) {
        interact();
    }
});

window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

// ============================================
// BUTTONS
// ============================================
$("startButton").onclick = startGame;
$("restartButton").onclick = restartGame;
$("endingRestartButton").onclick = restartGame;
$("closeModal").onclick = closeModal;

$("shopButton").onclick = () => {
    if (started && !modalOpen && !gameOver && !won) {
        openShop();
    }
};

$("nextSceneButton").onclick = nextEndingScene;

// ============================================
// START GAME
// ============================================

function startGame() {
    $("startScreen").classList.add("hidden");

    started = true;
    lastTime = performance.now();

    requestAnimationFrame(gameLoop);

    message("Welcome! Explore the park before the clock strikes midnight.");
}

function restartGame() {
    points = 0;
    prizes = [];
    clock = 60;

    horrorMode = false;
    gameOver = false;
    won = false;
    modalOpen = false;

    courseStarted = false;
    courseFinished = false;

    endingIndex = 0;

    player.x = 90;
    player.y = 300;

    clown.x = 850;
    clown.y = 300;

    attractions.forEach(ride => ride.done = false);

    $("startScreen").classList.add("hidden");
    $("gameOverScreen").classList.add("hidden");
    $("winScreen")?.classList.add("hidden");
    $("endingScreen").classList.add("hidden");
    $("modal").classList.add("hidden");

    started = true;
    lastTime = performance.now();

    updateHUD();

    requestAnimationFrame(gameLoop);
}

// ============================================
// MESSAGE
// ============================================

function message(text) {
    $("message").textContent = text;
}

// ============================================
// SOUND
// ============================================

function playSound(frequency = 150, duration = 0.3) {
    try {
        if (!soundContext) {
            soundContext = new (
                window.AudioContext || window.webkitAudioContext
            )();
        }

        if (soundContext.state === "suspended") {
            soundContext.resume();
        }

        const oscillator = soundContext.createOscillator();
        const gain = soundContext.createGain();

        oscillator.type = "sawtooth";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.06, soundContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            soundContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(soundContext.destination);

        oscillator.start();
        oscillator.stop(soundContext.currentTime + duration);
    } catch (error) {
        console.log("Sound unavailable.");
    }
}

// ============================================
// DRAW PARK
// ============================================

function drawPark() {
    ctx.fillStyle = horrorMode ? "#171714" : "#31583c";
    ctx.fillRect(0, 0, 960, 600);

    // Grass and ground
    for (let i = 0; i < 45; i++) {
        let x = (i * 137) % 950;
        let y = (i * 79) % 590;

        ctx.fillStyle = horrorMode ? "#34312d" : "#416e45";
        ctx.fillRect(x, y, 8, 8);
    }

    // Paths
    ctx.fillStyle = horrorMode ? "#39332c" : "#b5a27c";

    ctx.fillRect(0, 260, 960, 100);
    ctx.fillRect(110, 0, 80, 600);
    ctx.fillRect(400, 0, 80, 600);
    ctx.fillRect(690, 0, 80, 600);

    // Border
    ctx.strokeStyle = horrorMode ? "#6e3c2b" : "#e0d2a5";
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 950, 590);

    drawClockTower();

    attractions.forEach(drawAttraction);
    miniGames.forEach(drawMiniGame);

    drawShop();
    drawCourse();

    if (courseStarted) {
        drawObstacles();
    }

    if (courseStarted || courseFinished) {
        ctx.fillStyle = "#43df69";
        ctx.fillRect(course.finishX - 15, course.finishY - 20, 45, 45);

        ctx.fillStyle = "#07180b";
        ctx.font = "12px Arial";
        ctx.fillText("FINISH", course.finishX - 18, course.finishY + 40);
    }
}

// ============================================
// CLOCK TOWER
// ============================================

function drawClockTower() {
    ctx.fillStyle = horrorMode ? "#49342c" : "#79583c";
    ctx.fillRect(835, 15, 80, 105);

    ctx.fillStyle = "#111";

    ctx.beginPath();
    ctx.arc(875, 45, 23, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#e5c76b";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(875, 45);
    ctx.lineTo(875, 30);
    ctx.moveTo(875, 45);
    ctx.lineTo(887, 50);
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = "12px Arial";
    ctx.fillText("CLOCK TOWER", 823, 135);
}

// ============================================
// ATTRACTIONS
// ============================================

function drawAttraction(ride) {
    ctx.save();

    if (ride.name === "Ferris Wheel") {
        ctx.strokeStyle = horrorMode ? "#88604b" : "#f8d76b";
        ctx.lineWidth = 7;

        ctx.beginPath();
        ctx.arc(ride.x, ride.y, 43, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < 8; i++) {
            const angle = i * Math.PI / 4;

            ctx.beginPath();
            ctx.moveTo(ride.x, ride.y);
            ctx.lineTo(
                ride.x + Math.cos(angle) * 43,
                ride.y + Math.sin(angle) * 43
            );
            ctx.stroke();
        }

        ctx.fillStyle = "#e7c35b";

        for (let i = 0; i < 8; i++) {
            const angle = i * Math.PI / 4;
            const x = ride.x + Math.cos(angle) * 43;
            const y = ride.y + Math.sin(angle) * 43;

            ctx.fillRect(x - 6, y - 5, 12, 12);
        }

    } else if (ride.name === "Carousel") {
        ctx.fillStyle = "#e8a3ca";

        ctx.beginPath();
        ctx.ellipse(ride.x, ride.y, 48, 32, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f3cf73";
        ctx.fillRect(ride.x - 4, ride.y - 40, 8, 80);

        ctx.beginPath();
        ctx.arc(ride.x, ride.y - 40, 14, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = i % 2 ? "#fff" : "#c54c65";
            ctx.fillRect(ride.x - 35 + i * 22, ride.y - 12, 10, 24);
        }

    } else {
        ctx.strokeStyle = horrorMode ? "#9b5941" : "#4fc4e3";
        ctx.lineWidth = 8;

        ctx.beginPath();
        ctx.moveTo(ride.x - 45, ride.y + 35);
        ctx.lineTo(ride.x - 25, ride.y - 35);
        ctx.lineTo(ride.x + 5, ride.y + 35);
        ctx.lineTo(ride.x + 25, ride.y - 35);
        ctx.lineTo(ride.x + 45, ride.y + 35);
        ctx.stroke();

        ctx.fillStyle = "#df4444";
        ctx.fillRect(ride.x - 40, ride.y + 20, 20, 10);
        ctx.fillStyle = "#e6c04d";
        ctx.fillRect(ride.x - 12, ride.y + 20, 20, 10);
    }

    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "13px Arial";
    ctx.fillText(ride.name, ride.x, ride.y + 75);

    if (ride.done) {
        ctx.fillStyle = "#51e779";
        ctx.fillText("✓ COMPLETED", ride.x, ride.y + 91);
    }

    ctx.restore();
}

// ============================================
// MINI-GAME BOOTHS
// ============================================

function drawMiniGame(game) {
    ctx.fillStyle = horrorMode ? "#614034" : "#ad3434";
    ctx.fillRect(game.x - 50, game.y - 30, 100, 60);

    ctx.fillStyle = "#f5d35d";
    ctx.fillRect(game.x - 43, game.y - 22, 86, 12);

    ctx.fillStyle = "#fff";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(game.name, game.x, game.y + 48);
    ctx.textAlign = "left";
}

function drawShop() {
    ctx.fillStyle = horrorMode ? "#4c3027" : "#d5a83c";
    ctx.fillRect(shop.x - 42, shop.y - 30, 84, 60);

    ctx.fillStyle = "#21160c";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText("PRIZES", shop.x, shop.y + 5);
    ctx.textAlign = "left";
}

function drawCourse() {
    ctx.fillStyle = horrorMode ? "#765044" : "#704f99";
    ctx.fillRect(course.x - 45, course.y - 35, 90, 70);

    ctx.fillStyle = "#fff";
    ctx.font = "11px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        courseFinished ? "COURSE DONE" : "OBSTACLE COURSE",
        course.x,
        course.y + 5
    );

    ctx.textAlign = "left";
}

function drawObstacles() {
    ctx.fillStyle = "#7b3d2d";

    obstacles.forEach(o => {
        ctx.fillRect(o.x, o.y, o.w, o.h);
    });
}

// ============================================
// PLAYER
// ============================================

function drawPlayer() {
    ctx.fillStyle = "#57baff";
    ctx.fillRect(player.x - 10, player.y - 10, 20, 20);

    ctx.fillStyle = "#fff";
    ctx.fillRect(player.x - 5, player.y - 6, 4, 4);
    ctx.fillRect(player.x + 2, player.y - 6, 4, 4);
}

// ============================================
// RUSTED CLOWN
// ============================================

function drawClown() {
    if (!horrorMode) return;

    ctx.fillStyle = "rgba(0,0,0,0.4)";

    ctx.beginPath();
    ctx.ellipse(clown.x, clown.y + 35, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = "#623c30";
    ctx.fillRect(clown.x - 20, clown.y + 15, 15, 36);
    ctx.fillRect(clown.x + 5, clown.y + 15, 15, 36);

    // Body
    ctx.fillStyle = "#754c3a";
    ctx.fillRect(clown.x - 29, clown.y - 30, 58, 65);

    // Arms
    ctx.strokeStyle = "#754c3a";
    ctx.lineWidth = 13;

    ctx.beginPath();
    ctx.moveTo(clown.x - 20, clown.y - 20);
    ctx.lineTo(clown.x - 43, clown.y + 20);

    ctx.moveTo(clown.x + 20, clown.y - 20);
    ctx.lineTo(clown.x + 43, clown.y + 20);
    ctx.stroke();

    // Faceless head
    ctx.fillStyle = "#a17a5d";

    ctx.beginPath();
    ctx.arc(clown.x, clown.y - 48, 28, 0, Math.PI * 2);
    ctx.fill();

    // Rust
    ctx.fillStyle = "#4c3025";

    ctx.beginPath();
    ctx.arc(clown.x - 13, clown.y - 52, 7, 0, Math.PI * 2);
    ctx.arc(clown.x + 15, clown.y - 35, 8, 0, Math.PI * 2);
    ctx.arc(clown.x + 8, clown.y - 61, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#35251f";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(clown.x - 18, clown.y - 30);
    ctx.lineTo(clown.x + 18, clown.y - 30);
    ctx.stroke();
}

// ============================================
// DARKNESS EFFECT
// ============================================

function drawDarkness() {
    if (!horrorMode) return;

    const gradient = ctx.createRadialGradient(
        player.x, player.y, 55,
        player.x, player.y, 260
    );

    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0.93)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 960, 600);
}

// ============================================
// MOVEMENT
// ============================================

function movePlayer() {
    if (modalOpen || gameOver || won) return;

    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy -= player.speed;
    if (keys["s"] || keys["arrowdown"]) dy += player.speed;
    if (keys["a"] || keys["arrowleft"]) dx -= player.speed;
    if (keys["d"] || keys["arrowright"]) dx += player.speed;

    if (dx && dy) {
        dx *= 0.707;
        dy *= 0.707;
    }

    let newX = Math.max(15, Math.min(945, player.x + dx));
    let newY = Math.max(15, Math.min(585, player.y + dy));

    if (courseStarted && !courseFinished) {
        obstacles.forEach(o => {
            const insideX =
                newX + 10 > o.x && newX - 10 < o.x + o.w;

            const insideY =
                newY + 10 > o.y && newY - 10 < o.y + o.h;

            if (insideX && insideY) {
                newX = player.x;
                newY = player.y;
            }
        });
    }

    player.x = newX;
    player.y = newY;
}

// ============================================
// DISTANCE
// ============================================

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// ============================================
// INTERACTIONS
// ============================================

function interact() {
    if (!started || modalOpen) return;

    for (const ride of attractions) {
        if (distance(player, ride) < 75) {
            if (ride.done) {
                message("You already rode this attraction!");
            } else {
                openRide(ride);
            }
            return;
        }
    }

    for (const game of miniGames) {
        if (distance(player, game) < 70) {
            openMiniGame(game.name);
            return;
        }
    }

    if (distance(player, shop) < 70) {
        openShop();
        return;
    }

    if (horrorMode && distance(player, course) < 75) {
        if (!courseStarted && !courseFinished) {
            courseStarted = true;

            clown.x = player.x + 170;
            clown.y = player.y;

            message("THE CLOWN IS CHASING YOU! REACH THE GREEN FINISH!");
            playSound(80, 0.7);
        }

        return;
    }

    message("Move closer to an attraction and press E!");
}

// ============================================
// MODAL
// ============================================

function openModal(title, description) {
    modalOpen = true;
    $("modal").classList.remove("hidden");

    $("modalTitle").textContent = title;
    $("modalDescription").textContent = description;

    $("modalBody").innerHTML = "";
}

function closeModal() {
    modalOpen = false;
    $("modal").classList.add("hidden");
}

// ============================================
// INTERACTIVE RIDES
// ============================================

function openRide(ride) {
    openModal(
        ride.name,
        "Enjoy your ride! Watch the action, then finish the attraction."
    );

    const stage = document.createElement("div");
    stage.className = "ride-stage";

    if (ride.name === "Roller Coaster") {
        stage.innerHTML = `
            <div class="ride-track"></div>
            <div class="roller-car">🎢</div>
            <p style="position:absolute;bottom:8px;width:100%;color:white">
                CLIMBING... TURNING... DROPPING!
            </p>
        `;
    }

    if (ride.name === "Ferris Wheel") {
        stage.innerHTML = `
            <div class="ferris-animation">🎡</div>
            <p style="color:white">Enjoy the view from the top!</p>
        `;
    }

    if (ride.name === "Carousel") {
        stage.innerHTML = `
            <div class="carousel-animation">🎠</div>
            <p style="color:white">Round and round we go...</p>
        `;
    }

    $("modalBody").appendChild(stage);

    const finishButton = document.createElement("button");
    finishButton.textContent = "FINISH RIDE (+50 POINTS)";

    finishButton.onclick = () => {
        ride.done = true;
        points += 50;

        closeModal();

        updateHUD();
        message("You completed the " + ride.name + "! +50 points");

        playSound(450, 0.2);
    };

    $("modalBody").appendChild(finishButton);
}

// ============================================
// BALLOON POP
// ============================================

function openBalloonGame() {
    openModal(
        "🎈 BALLOON POP",
        "Click the balloons to pop them! Each balloon earns 10 points."
    );

    const board = document.createElement("div");
    board.className = "balloon-board";

    for (let i = 0; i < 5; i++) {
        const balloon = document.createElement("button");
        balloon.className = "balloon";
        balloon.textContent = "🎈";

        balloon.onclick = () => {
            if (balloon.classList.contains("popped")) return;

            balloon.classList.add("popped");
            balloon.textContent = "💥";

            points += 10;
            updateHUD();
            playSound(550, 0.1);

            message("Balloon popped! +10 points");
        };

        board.appendChild(balloon);
    }

    $("modalBody").appendChild(board);

    addFinishButton("FINISH BALLOON GAME");
}

// ============================================
// MINI BOWLING
// ============================================

function openBowlingGame() {
    openModal(
        "🎳 MINI BOWLING",
        "Click each bowling pin to knock it down. Every pin earns 10 points!"
    );

    const board = document.createElement("div");
    board.className = "bowling-board";

    let knocked = 0;

    for (let i = 0; i < 10; i++) {
        const pin = document.createElement("button");

        pin.className = "bowling-pin";
        pin.textContent = "🎳";

        pin.onclick = () => {
            if (pin.classList.contains("knocked")) return;

            pin.classList.add("knocked");

            knocked++;
            points += 10;

            updateHUD();
            playSound(200, 0.15);

            message("Pin knocked down! +" + 10 + " points");

            if (knocked === 10) {
                points += 50;
                updateHUD();

                message("STRIKE! Bonus 50 points!");
            }
        };

        board.appendChild(pin);
    }

    $("modalBody").appendChild(board);

    addFinishButton("FINISH BOWLING");
}

// ============================================
// RING TOSS
// ============================================

function openRingGame() {
    openModal(
        "🎯 RING TOSS",
        "Click the targets to throw rings. Each successful toss earns 50 points!"
    );

    const board = document.createElement("div");
    board.className = "ring-board";

    for (let i = 0; i < 3; i++) {
        const target = document.createElement("button");

        target.className = "ring-target";
        target.textContent = "⭕";

        target.onclick = () => {
            if (target.classList.contains("hit")) return;

            target.classList.add("hit");
            target.textContent = "🎯";

            points += 50;
            updateHUD();

            playSound(400, 0.2);
            message("Great throw! +50 points");
        };

        board.appendChild(target);
    }

    $("modalBody").appendChild(board);

    addFinishButton("FINISH RING TOSS");
}

function addFinishButton(label) {
    const button = document.createElement("button");

    button.textContent = label;
    button.style.display = "block";
    button.style.margin = "20px auto 0";

    button.onclick = closeModal;

    $("modalBody").appendChild(button);
}

// ============================================
// MINI-GAME SELECTOR
// ============================================

function openMiniGame(name) {
    if (name === "Balloon Pop") {
        openBalloonGame();
    }

    if (name === "Mini Bowling") {
        openBowlingGame();
    }

    if (name === "Ring Toss") {
        openRingGame();
    }
}

// ============================================
// PRIZE SHOP
// ============================================

function openShop() {
    openModal(
        "🎁 PRIZE SHOP",
        "Spend your points to collect prizes. You need two different prizes."
    );

    prizeList.forEach(prize => {
        const button = document.createElement("button");

        button.textContent =
            prize.name + " - " + prize.price + " points";

        button.style.display = "block";
        button.style.margin = "10px auto";

        if (prizes.includes(prize.name)) {
            button.disabled = true;
            button.textContent += " (OWNED)";
        }

        button.onclick = () => {
            if (prizes.includes(prize.name)) return;

            if (points >= prize.price) {
                points -= prize.price;
                prizes.push(prize.name);

                updateHUD();

                message("You won " + prize.name + "!");

                openShop();
                playSound(600, 0.2);
            } else {
                message("You need more points for that prize!");
            }
        };

        $("modalBody").appendChild(button);
    });

    addFinishButton("CLOSE SHOP");
}

// ============================================
// CLOCK TOWER
// ============================================

function updateClock(dt) {
    if (horrorMode || gameOver || won) return;

    clock -= dt;

    if (clock <= 0) {
        clock = 0;
        activateHorrorMode();
    }

    const seconds = Math.ceil(clock);

    $("timer").textContent =
        "🕰️ " +
        String(Math.floor(seconds / 60)).padStart(2, "0") +
        ":" +
        String(seconds % 60).padStart(2, "0");
}

function activateHorrorMode() {
    horrorMode = true;

    player.x = 90;
    player.y = 300;

    clown.x = 850;
    clown.y = 300;

    $("timer").textContent = "🤡 HORROR MODE";
    $("status").textContent = "SURVIVE THE HORROR!";

    message("THE CLOCK STRIKES! THE PARK HAS CHANGED!");

    playSound(75, 1.2);

    $("gameCanvas").style.borderColor = "#a52b2b";
}

// ============================================
// CLOWN MOVEMENT
// ============================================

function updateClown(dt) {
    if (!horrorMode || gameOver || won || modalOpen) return;

    let speed = clown.normalSpeed;

    if (courseStarted) {
        speed = clown.chaseSpeed;
    }

    const dx = player.x - clown.x;
    const dy = player.y - clown.y;

    const dist = Math.hypot(dx, dy);

    if (dist > 0) {
        clown.x += (dx / dist) * speed * dt * 60;
        clown.y += (dy / dist) * speed * dt * 60;
    }

    if (dist < 27) {
        endGame();
    }
}

// ============================================
// OBSTACLE COURSE
// ============================================

function updateCourse() {
    if (!courseStarted || courseFinished) return;

    if (distance(player, {
        x: course.finishX,
        y: course.finishY
    }) < 40) {

        courseFinished = true;
        courseStarted = false;

        points += 200;

        updateHUD();

        message("YOU COMPLETED THE OBSTACLE COURSE! +200 POINTS");

        playSound(600, 0.4);
    }
}

// ============================================
// HUD AND MISSIONS
// ============================================

function updateHUD() {
    $("points").textContent = points;
    $("prizes").textContent = prizes.length + "/2";

    $("inventory").textContent =
        prizes.length ? prizes.join(", ") : "No prizes yet";

    const allRides = attractions.every(ride => ride.done);
    const enoughPrizes = prizes.length >= 2;

    $("rideMission").textContent =
        allRides ? "✅ Ride every attraction" : "⬜ Ride every attraction";

    $("prizeMission").textContent =
        enoughPrizes ? "✅ Win at least 2 prizes" : "⬜ Win at least 2 prizes";

    $("courseMission").textContent =
        courseFinished ? "✅ Finish obstacle course" : "⬜ Finish obstacle course";

    if (allRides && enoughPrizes && courseFinished) {
        winGame();
    }
}

// ============================================
// GAME OVER
// ============================================

function endGame() {
    if (gameOver || won) return;

    gameOver = true;

    $("gameOverScreen").classList.remove("hidden");

    playSound(65, 1);
}

// ============================================
// POLICE ENDING CUTSCENE
// ============================================

const endingScenes = [
    {
        title: "THE INVESTIGATION",
        text: "The next morning, several police cars arrive at Midnight Amusement Park. Officers enter through the gates to investigate the strange events that happened overnight."
    },
    {
        title: "SOMETHING IS WRONG",
        text: "The officers search the attractions. They discover damaged rides, broken booths, and strange rusty footprints leading toward the clock tower."
    },
    {
        title: "THE CLOCK TOWER",
        text: "One officer examines the old clock tower. Its hands have stopped. But from somewhere inside, a quiet ticking sound can still be heard."
    },
    {
        title: "PARK CLOSED",
        text: "After investigating, the police order the amusement park to close temporarily. Warning signs are placed on the gates. Nobody is allowed inside until further notice."
    },
    {
        title: "EVERYTHING IS QUIET",
        text: "Days pass. The police leave. The amusement park sits abandoned once again. Nobody visits. Nobody hears anything. Everyone believes the mystery is over."
    },
    {
        title: "HE WILL RETURN...",
        text: "Deep inside the abandoned park, the clock tower suddenly ticks once. A giant rusty figure slowly appears behind the old carousel. The faceless clown is still there. And this time... he is waiting."
    }
];

function winGame() {
    if (won) return;

    won = true;
    started = false;
    modalOpen = false;

    $("modal").classList.add("hidden");
    $("endingScreen").classList.remove("hidden");

    endingIndex = 0;

    showEndingScene();

    playSound(100, 1);
}

function showEndingScene() {
    const scene = endingScenes[endingIndex];

    $("endingTitle").textContent = scene.title;
    $("endingText").textContent = scene.text;

    const endingScene = $("endingScene");

    if (endingIndex === 0) {
        endingScene.style.background =
            "linear-gradient(#242424,#080808)";
    } else if (endingIndex === 3) {
        endingScene.style.background =
            "linear-gradient(#343434,#111)";
    } else if (endingIndex === 5) {
        endingScene.style.background =
            "radial-gradient(circle,#49251c,#080808 75%)";
    } else {
        endingScene.style.background =
            "linear-gradient(#191919,#080808)";
    }

    $("nextSceneButton").classList.remove("hidden");
    $("endingRestartButton").classList.add("hidden");

    if (endingIndex === endingScenes.length - 1) {
        $("nextSceneButton").classList.add("hidden");
        $("endingRestartButton").classList.remove("hidden");
    }
}

function nextEndingScene() {
    if (endingIndex >= endingScenes.length - 1) return;

    endingIndex++;

    showEndingScene();

    if (endingIndex === 5) {
        playSound(55, 1.5);
    } else {
        playSound(130, 0.3);
    }
}

// ============================================
// MAIN GAME LOOP
// ============================================

function gameLoop(timestamp) {
    if (!started || gameOver || won) return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);

    lastTime = timestamp;

    movePlayer();
    updateClock(dt);
    updateClown(dt);
    updateCourse();

    drawPark();
    drawPlayer();
    drawClown();
    drawDarkness();

    requestAnimationFrame(gameLoop);
}