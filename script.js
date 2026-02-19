// Elementos del DOM
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const startCameraBtn = document.getElementById('startCamera');
const captureBtn = document.getElementById('captureBtn');
const switchCameraBtn = document.getElementById('switchCamera');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const resultDiv = document.getElementById('result');
const loadingDiv = document.getElementById('loading');

let currentStream = null;
let usingFrontCamera = true;

// Función para iniciar la cámara
async function startCamera(frontCamera = true) {
    try {
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
        }
        
        const constraints = {
            video: {
                facingMode: frontCamera ? 'user' : 'environment',
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        };
        
        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = currentStream;
        
        // Habilitar botones
        captureBtn.disabled = false;
        switchCameraBtn.disabled = false;
        startCameraBtn.disabled = true;
        
        // Para selfie, aplicar efecto espejo
        video.style.transform = frontCamera ? 'scaleX(-1)' : 'scaleX(1)';
        
    } catch (err) {
        console.error('Error al acceder a la cámara:', err);
        alert('No se pudo acceder a la cámara. Asegúrate de dar permisos.');
    }
}

// Función para capturar y escanear texto
async function captureAndScan() {
    if (!currentStream) return;
    
    // Configurar canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Dibujar frame del video en canvas
    const context = canvas.getContext('2d');
    
    // Si estamos usando cámara frontal, invertir la imagen
    if (usingFrontCamera) {
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
    }
    
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Restaurar contexto
    if (usingFrontCamera) {
        context.setTransform(1, 0, 0, 1, 0, 0);
    }
    
    // Mostrar loading
    loadingDiv.style.display = 'block';
    resultDiv.innerHTML = '<p class="placeholder">Procesando imagen...</p>';
    
    try {
        // Obtener imagen como dataURL
        const imageData = canvas.toDataURL('image/jpeg');
        
        // Usar Tesseract para OCR
        const { data: { text } } = await Tesseract.recognize(
            imageData,
            'spa+eng', // Idiomas: español e inglés
            {
                logger: m => console.log(m) // Para ver el progreso
            }
        );
        
        // Mostrar resultado
        if (text.trim()) {
            resultDiv.innerHTML = `<p>${text.replace(/\n/g, '<br>')}</p>`;
            copyBtn.disabled = false;
        } else {
            resultDiv.innerHTML = '<p class="placeholder">No se detectó texto. Intenta de nuevo.</p>';
            copyBtn.disabled = true;
        }
        
    } catch (error) {
        console.error('Error en OCR:', error);
        resultDiv.innerHTML = '<p class="placeholder">Error al procesar la imagen. Intenta de nuevo.</p>';
    } finally {
        loadingDiv.style.display = 'none';
    }
}

// Función para copiar texto
function copyText() {
    const text = resultDiv.innerText;
    if (text && text !== 'Aquí aparecerá el texto escaneado...') {
        navigator.clipboard.writeText(text).then(() => {
            alert('Texto copiado al portapapeles!');
        }).catch(err => {
            console.error('Error al copiar:', err);
            alert('No se pudo copiar el texto');
        });
    }
}

// Función para limpiar resultado
function clearResult() {
    resultDiv.innerHTML = '<p class="placeholder">Aquí aparecerá el texto escaneado...</p>';
    copyBtn.disabled = true;
}

// Event Listeners
startCameraBtn.addEventListener('click', () => {
    usingFrontCamera = true;
    startCamera(true);
});

switchCameraBtn.addEventListener('click', () => {
    usingFrontCamera = !usingFrontCamera;
    startCamera(usingFrontCamera);
});

captureBtn.addEventListener('click', captureAndScan);
copyBtn.addEventListener('click', copyText);
clearBtn.addEventListener('click', clearResult);

// Verificar soporte del navegador
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Tu navegador no soporta el acceso a la cámara');
    startCameraBtn.disabled = true;
}

// Limpiar al cerrar la página
window.addEventListener('beforeunload', () => {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
    }
});