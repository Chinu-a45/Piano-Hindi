const audioCtx = new (window.AudioContext)();
const sampleMap = {};

const notesOrder = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const notes = ["C", "D", "E", "F", "G", "A", "B"];
const sharpNotes = ["C#", "D#", "F#", "G#", "A#"];
const whiteKeys = "asdfghjkl;vbnm"
const blackKeys = "qwertyuiop"
const piano = document.querySelector(".piano");
let groupNumber = 3
let keyPressColor = "rgb(1, 199, 127)"
const mappedTone = {};
const right = document.querySelector(".piano-wrapper .right")
const left = document.querySelector(".piano-wrapper .left")

// ---------------------------
//  MASTER GAIN FIX (NO CLIPPING)
// ---------------------------
const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.25; // lower volume to prevent distortion
masterGain.connect(audioCtx.destination);


// ---------------------------
//  RENDER KEYS
// ---------------------------
function renderGroup(n, grpno) {
    let localBlackKey = "";
    let localWhiteKey = "";

    if (grpno === 1) {
        localWhiteKey = whiteKeys.slice(0, whiteKeys.length / 2);
        localBlackKey = blackKeys.slice(0, blackKeys.length / 2);
    } else {
        localWhiteKey = whiteKeys.slice(whiteKeys.length / 2);
        localBlackKey = blackKeys.slice(blackKeys.length / 2);
    }

    let keys = "";
    let index = 0;

    notes.forEach((dets, i) => {

        keys += `<div class="white-key" data-note="${dets + n}">
                    <div class="details">
                        <p>${dets + n}</p>
                        <p>${localWhiteKey[i]}</p>
                    </div>`;

        mappedTone[localWhiteKey[i]] = dets + n;

        if (sharpNotes.includes(`${dets}#`)) {
            keys += `<div class="black-key" data-note="${dets + "#" + n}">
                        <p>${dets}#${n}</p>
                        <p>${localBlackKey[index]}<p/>
                    </div>`;

            mappedTone[localBlackKey[index]] = dets + "#" + n;
            index++;
        }

        keys += "</div>";
    });

    return keys;
}


// ---------------------------
//  SAFE SAMPLE LOADING (# fix)
// ---------------------------
async function loadSample(note) {
    const safe = note.replace("#", "%23");

    const res = await fetch(`piano/${safe}.wav`);
    const arrayBuffer = await res.arrayBuffer();

    sampleMap[note] = await audioCtx.decodeAudioData(arrayBuffer);
}


// ---------------------------
//  PLAY NOTE (NO BURSTING)
// ---------------------------
function playNote(note) {
    const buffer = sampleMap[note];
    if (!buffer) return;

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;

    // FILTER TO REMOVE DC OFFSET
    const filter = audioCtx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 30;

    // PER-NOTE GAIN (FADE IN + FADE OUT)
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    // smooth fade-in
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + 0.003);

    // smooth fade-out (fix tail clipping)
    gain.gain.setValueAtTime(1, now + buffer.duration - 0.01);
    gain.gain.linearRampToValueAtTime(0, now + buffer.duration);

    // chain connecting
    source.connect(gain);
    gain.connect(filter);
    filter.connect(masterGain);

    source.start(now);
}


async function loadAllSamples() {
    const tasks = [];

    for (let oct = 1; oct <= 7; oct++) {
        for (let note of notesOrder) {
            const full = note + oct;
            tasks.push(loadSample(full));
        }
    }

    await Promise.all(tasks);
    console.log("ALL samples loaded!");
}

loadAllSamples().then(() => {
    visibleGroup(groupNumber);
});



function visibleGroup(n) {
    piano.innerHTML = renderGroup(n, 1) + renderGroup(n + 1, 2);
    
}

visibleGroup(groupNumber);

(function(){
    let keyDownState = {};
    window.addEventListener("keydown", ev => {
        if (keyDownState[ev.key]) return;

        keyDownState[ev.key] = true;

        if (mappedTone[ev.key]) {
            const htmlKey = document.querySelector(`[data-note="${mappedTone[ev.key]}"]`)
            htmlKey.style.backgroundColor = keyPressColor
            playNote(mappedTone[ev.key]);

        }
    });

    window.addEventListener("keyup", ev => {
        
        if(mappedTone[ev.key]){
            keyDownState[ev.key] = false;

            const htmlKey = document.querySelector(`[data-note="${mappedTone[ev.key]}"]`)

            if(mappedTone[ev.key].includes("#")){
                htmlKey.style.backgroundColor = "black"
            }
            else htmlKey.style.backgroundColor = "white"
        }
    });


    let sliding = false;
    let lastPlayedNote = null;

    piano.addEventListener("mousedown", (e) => {
        const note = e.target.closest("[data-note]").dataset.note;
        if (!note) return;

        sliding = true;
        lastPlayedNote = note;
        playNote(note);
    });

    piano.addEventListener("mouseup", (e) => {
        const note = e.target.closest("[data-note]").dataset.note;
        if (!note) return;

        sliding = false;

    });

    piano.addEventListener("pointermove", (e) => {
        if (!sliding) return;

        if (!e.target.closest("[data-note]")) return;

        const note = e.target.closest("[data-note]").dataset.note;
        if (note !== lastPlayedNote) {
            lastPlayedNote = note;
            playNote(note);
        }
    });


    window.addEventListener("keydown", dets=>{
    if(dets.key === "ArrowRight"){
        if(groupNumber < 4){
        groupNumber++
        visibleGroup(groupNumber);
    }
    }
})
window.addEventListener("keydown", dets=>{
    if(dets.key === "ArrowLeft"){
        if(groupNumber > 1){
        groupNumber--
        visibleGroup(groupNumber);
    }
    }
})

right.addEventListener("click", dets=>{
    if(groupNumber < 4){
        groupNumber++
        visibleGroup(groupNumber);
    }
})
left.addEventListener("click", dets=>{
    if(groupNumber > 1){
        groupNumber--
        visibleGroup(groupNumber);
    }
})
})()



