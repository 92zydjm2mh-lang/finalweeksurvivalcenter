
const squishy = document.getElementById("squishy");

squishy.addEventListener("pointerdown", function (event) {
    event.preventDefault();
    squishy.setPointerCapture(event.pointerId);
    squishy.classList.add("pressed");
    playGameSound("squish");
});

function releaseSquishy() {
    squishy.classList.remove("pressed");
}

squishy.addEventListener("pointerup", releaseSquishy);
squishy.addEventListener("pointercancel", releaseSquishy);
squishy.addEventListener("lostpointercapture", releaseSquishy);


// ===== GAME 02: BUBBLE WRAP =====

const bubbleArea = document.getElementById("bubble-area");
const poppedCount = document.getElementById("popped-count");
const bubbleMessage = document.getElementById("bubble-message");
const bubbleReset = document.getElementById("bubble-reset");

const totalBubbles = 36;

// 建立泡泡
function renderBubbles(number) {
    bubbleArea.innerHTML = "";

    for (let i = 0; i < number; i++) {
        const bubble = document.createElement("button");

        bubble.classList.add("bubble");
        bubble.setAttribute("aria-label", "戳破泡泡");

        bubble.addEventListener("click", async function () {
            if (bubble.disabled) return;

            bubble.disabled = true;
            playGameSound("pop");

            try {
                const response = await fetch("/api/bubble/pop", {
                    method: "POST"
                });

                const data = await response.json();

                bubble.classList.add("popped");
                poppedCount.textContent = data.popped;

                if (data.remaining === 0) {
                    bubbleMessage.textContent =
                        "戳完了！重新補滿吧！";
                } else {
                    bubbleMessage.textContent =
                        `還剩下 ${data.remaining} 顆泡泡！`;
                }

            } catch (error) {
                bubble.disabled = false;
                alert("連線失敗，請重新整理網頁。");
            }
        });

        bubbleArea.appendChild(bubble);
    }
}

// 從 Python 讀取目前進度
async function loadBubbles() {
    try {
        const response = await fetch("/api/bubble/status");
        const data = await response.json();

        poppedCount.textContent = data.popped;

        if (data.remaining === 0) {
            bubbleMessage.textContent =
                "戳完了！重新補滿吧！";
        } else {
            bubbleMessage.textContent =
                `還剩下 ${data.remaining} 顆泡泡！`;
        }

        renderBubbles(data.remaining);

    } catch (error) {
        alert("讀取泡泡紙失敗，請重新整理網頁。");
    }
}

// 重新補滿泡泡紙
bubbleReset.addEventListener("click", async function () {
    try {
        const response = await fetch("/api/bubble/reset", {
            method: "POST"
        });

        const data = await response.json();

        poppedCount.textContent = data.popped;
        bubbleMessage.textContent = "36顆泡泡已經補滿！";

        renderBubbles(data.remaining);

    } catch (error) {
        alert("補滿失敗，請重新整理網頁。");
    }
});

loadBubbles();


// ===== GAME 03: DISAPPEAR PLAN =====

const personInput = document.getElementById("person-name");
const summonPersonButton = document.getElementById("summon-person");
const personArea = document.getElementById("person-area");
const personMessage = document.getElementById("person-message");

const personColors = [
    "#F5BFCB",
    "#AFCFEF",
    "#C9B9EB",
    "#BFE0B0",
    "#F5D49D"
];

// 召喚人物
summonPersonButton.addEventListener("click", async function () {
    const name = personInput.value.trim();

    if (!name) {
        alert("請輸入名字！");
        return;
    }

    try {
        const response = await fetch("/api/person/summon", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name: name })
        });

        const person = await response.json();

        if (!response.ok) {
            alert(person.error);
            return;
        }

        playGameSound("summon");

        createPerson(person);
        personInput.value = "";

    } catch (error) {
        alert("召喚失敗，請重新整理網頁。");
    }
});

// 建立人物
function createPerson(person) {
    const character = document.createElement("div");
    character.classList.add("person-character");
    character.dataset.id = person.id;

    const color = personColors[
        Math.floor(Math.random() * personColors.length)
    ];

    const figure = document.createElement("div");
    figure.classList.add("person-figure");

    figure.innerHTML = `
        <div class="person-hair"></div>
        <div class="person-head"></div>
        <div class="person-neck"></div>
        <div class="person-arm left"></div>
        <div class="person-arm right"></div>
        <div class="person-torso"></div>
        <div class="person-leg left"></div>
        <div class="person-leg right"></div>
        <div class="person-foot left"></div>
        <div class="person-foot right"></div>
    `;

    figure.querySelector(".person-torso").style.background = color;
    figure.querySelector(".person-arm.left").style.background = color;
    figure.querySelector(".person-arm.right").style.background = color;

    const label = document.createElement("span");
    label.classList.add("person-name");
    label.textContent = person.name;

    character.appendChild(figure);
    character.appendChild(label);

    // 點擊人物後消失
    character.addEventListener("click", async function () {
        if (character.classList.contains("disappearing")) return;

        character.classList.add("disappearing");

        try {
            const response = await fetch("/api/person/disappear", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ id: person.id })
            });

            if (!response.ok) {
                throw new Error("消失紀錄失敗");
            }
            playGameSound("disappear");

            setTimeout(() => {
                character.remove();
                personMessage.textContent =
                    `${person.name} 已經消失了！`;
            }, 800);

        } catch (error) {
            character.classList.remove("disappearing");
            alert("操作失敗，請再試一次。");
        }
    });

    personArea.appendChild(character);
    personMessage.textContent = `目前已召喚：${person.name}`;
}

// Enter 也可以召喚
personInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        summonPersonButton.click();
    }
});

// ===== GAME 04: SLIME LAB =====

const slime = document.getElementById("slime");
const slimeCount = document.getElementById("slime-count");
const slimeMessage = document.getElementById("slime-message");

let slimeDragging = false;
let slimeStartX = 0;
let slimeStartY = 0;

async function loadSlimeCount() {
    const response = await fetch("/api/slime/status");
    const data = await response.json();
    slimeCount.textContent = data.count;
}

async function recordSlimeSquish() {
    const response = await fetch("/api/slime/squish", {
        method: "POST"
    });

    const data = await response.json();
    slimeCount.textContent = data.count;
}

slime.addEventListener("pointerdown", function(event) {
    event.preventDefault();

    slimeDragging = true;
    slimeStartX = event.clientX;
    slimeStartY = event.clientY;

    slime.setPointerCapture(event.pointerId);
    slime.classList.add("pressed");
    playGameSound("slime");

    slimeMessage.textContent = "捏！";

    recordSlimeSquish();
});

slime.addEventListener("pointermove", function(event) {
    if (!slimeDragging) return;

    const moveX = event.clientX - slimeStartX;
    const moveY = event.clientY - slimeStartY;

    const scaleX = Math.max(0.7, Math.min(1.5, 1 + moveX / 250));
    const scaleY = Math.max(0.65, Math.min(1.3, 1 - moveY / 250));

    slime.style.transform = `scale(${scaleX}, ${scaleY})`;
});

function releaseSlime() {
    if (!slimeDragging) return;

    slimeDragging = false;
    slime.classList.remove("pressed");
    slime.style.transform = "";

    slimeMessage.textContent = "史萊姆變回原樣了";
}

slime.addEventListener("pointerup", releaseSlime);
slime.addEventListener("pointercancel", releaseSlime);
slime.addEventListener("lostpointercapture", releaseSlime);

loadSlimeCount();

//====soundcontrol=====
const soundToggle = document.getElementById("sound-toggle");

let soundEnabled = soundToggle ? soundToggle.checked : true;

const gameSounds = {
    squish: new Audio("/static/sounds/squish.mp3"),
    pop: new Audio("/static/sounds/pop.mp3"),
    summon: new Audio("/static/sounds/summon.mp3"),
    disappear: new Audio("/static/sounds/disappear.mp3"),
    slime: new Audio("/static/sounds/slime.mp3")
};

gameSounds.summon.addEventListener("loadedmetadata", function(){
        this.currentTime = 0;
    });

Object.values(gameSounds).forEach(sound => {
    sound.preload = "auto";
    sound.volume = 0.5;
});

if (soundToggle) {
    soundToggle.addEventListener("change", function () {
        soundEnabled = this.checked;
    });
}

function playGameSound(name) {
    if (!soundEnabled || !gameSounds[name]) return;

    const sound = gameSounds[name].cloneNode();
    sound.volume = 0.5;

    if (name === "summon") {
        sound.addEventListener("timeupdate", function () {
            if (sound.currentTime >= 1 ) {
                sound.pause();
            }
        });
    }

    sound.play().catch(error => {
        console.log("音效播放失敗：", error);
    });
}



