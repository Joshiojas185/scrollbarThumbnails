const BACKEND_URL = 'http://localhost:3000';
// const socket = io(BACKEND_URL);
const socket = io("http://localhost:3000");

const video = document.getElementById('video');
const progressBar = document.getElementById('progress-bar');
const bufferedBar = document.getElementById('buffered-bar');
const preview = document.getElementById('thumbnail-preview');

const timeDisplay = document.getElementById('time-display');

let cues = [];
let spriteBasePath = '';
let isMetadataLoaded = false;

window.onload = () => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('video');
    const t = params.get('vtt');
    if (v && t) loadVideo(v, t);
};

function uploadVideo() {
    const file = document.getElementById('fileInput').files[0];
    if(!file) return alert("Select a file");
    const fd = new FormData();
    fd.append('video', file);
    document.getElementById('status').textContent = 'Uploading and Processing...';
    fetch('/api/upload', { method: 'POST', body: fd });
}

socket.on('completed', (data) => {
    document.getElementById('status').textContent = 'Processing Complete!';
    loadVideo(data.video, data.vtt);
});

function loadVideo(videoFile, vttPath) {
    isMetadataLoaded = false;
    spriteBasePath = vttPath.substring(0, vttPath.lastIndexOf('/'));
    
    // Set Video Source (Standard Stream for demo stability)
    // video.src = `${BACKEND_URL}/uploads/${videoFile}`;
    video.src = `/uploads/${videoFile}`;


    // Load Metadata Track
    const oldTrack = video.querySelector('track');
    if(oldTrack) video.removeChild(oldTrack);

    const track = document.createElement('track');
    track.kind = 'metadata';
    // track.src = `${BACKEND_URL}/uploads/${vttPath}`;
    track.src = `/uploads/${vttPath}`;

    track.default = true;
    track.onload = () => {
        cues = Array.from(track.track.cues);
    };
    video.appendChild(track);
    video.load();
}

video.addEventListener('loadedmetadata', () => {
    isMetadataLoaded = true;
});

function handleHover(e) {
    if (!cues.length || !video.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const seekTime = percent * video.duration;

    const cue = cues.find(c => seekTime >= c.startTime && seekTime < c.endTime);
    if (cue) {
        const [file, coords] = cue.text.split('#xywh=');
        const [x, y, w, h] = coords.split(',').map(Number);

        // Visual width of the preview window in CSS
        const visualWidth = 200; 
        // Calculate the scale factor (Visual / Original)
        const scale = visualWidth / w;

        preview.style.display = 'block';
        // preview.style.backgroundImage = `url('${BACKEND_URL}/uploads/${spriteBasePath}/${file}')`;
        preview.style.backgroundImage = `url('/uploads/${spriteBasePath}/${file}')`;

        
        // Multiply the coordinates by the scale factor
        preview.style.backgroundPosition = `-${x * scale}px -${y * scale}px`;
        
        // Center the preview window on the cursor
        preview.style.left = `${e.clientX - rect.left - (visualWidth / 2)}px`;
    }
}

function handleSeek(e) {
    if (!isMetadataLoaded || !video.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    video.currentTime = percent * video.duration;
}

video.ontimeupdate = () => {
    if (!video.duration) return;
    const pc = (video.currentTime / video.duration) * 100;
    progressBar.style.width = pc + '%';
    timeDisplay.innerText = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
    
    // Update Buffer
    if (video.buffered.length > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
        bufferedBar.style.width = (bufferedEnd / video.duration) * 100 + "%";
    }
};

function hideThumbnail() { preview.style.display = 'none'; }

function togglePlay() { 
    if(!isMetadataLoaded) return;
    video.paused ? video.play() : video.pause(); 
}

function fmt(s) {
    if(isNaN(s) || !Number.isFinite(s)) return "00:00";
    return new Date(s * 1000).toISOString().substr(14, 5);
}