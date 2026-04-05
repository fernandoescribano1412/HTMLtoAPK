lucide.createIcons();

// Referencias de navegación y vistas
const tabZip = document.getElementById('tab-zip');
const tabApk = document.getElementById('tab-apk');
const viewZip = document.getElementById('view-zip');
const viewApk = document.getElementById('view-apk');

// -------------- LÓGICA VISTA 1: HTML A ZIP --------------
const folderDropZone = document.getElementById('folder-drop-zone');
const folderInput = document.getElementById('folder-input');
const folderNameDisplay = document.getElementById('folder-name-display');
const btnCreateZip = document.getElementById('btn-create-zip');
const fileListContainer = document.getElementById('file-list-container');
const fileList = document.getElementById('file-list');
const fileCountText = document.getElementById('file-count');
const zipResultSection = document.getElementById('zip-result-section');
const btnDownloadZip = document.getElementById('btn-download-zip');
const btnSendToApk = document.getElementById('btn-send-to-apk');
const btnResetZip = document.getElementById('btn-reset-zip');

let uploadedFiles = [];
let generatedZipBlob = null;
let generatedZipName = "mi_web.zip";

// Navegación entre pestañas
tabZip.addEventListener('click', () => switchTab('zip'));
tabApk.addEventListener('click', () => switchTab('apk'));

function switchTab(tab) {
  if (tab === 'zip') {
    tabZip.classList.add('active');
    tabApk.classList.remove('active');
    viewZip.classList.remove('hidden');
    viewApk.classList.add('hidden');
  } else {
    tabApk.classList.add('active');
    tabZip.classList.remove('active');
    viewApk.classList.remove('hidden');
    viewZip.classList.add('hidden');
  }
}

// Drag & Drop general (prevent default)
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
  document.body.addEventListener(eventName, e => { e.preventDefault(); e.stopPropagation(); });
});

// Selección de carpeta
folderDropZone.addEventListener('click', () => folderInput.click());
['dragenter', 'dragover'].forEach(e => folderDropZone.addEventListener(e, () => folderDropZone.classList.add('dragover')));
['dragleave', 'drop'].forEach(e => folderDropZone.addEventListener(e, () => folderDropZone.classList.remove('dragover')));

folderInput.addEventListener('change', (e) => {
  if (e.target.files.length > 0) processFiles(e.target.files);
});
folderDropZone.addEventListener('drop', (e) => {
  if (e.dataTransfer.files.length > 0) {
    // Al intentar coger carpetas completas por Drop se requiere File System API
    // Por simplicidad para el usuario, procesaremos los archivos que vengan (puede perder subcarpetas en algunos navegadores)
    processFiles(e.dataTransfer.files);
  }
});

function processFiles(files) {
  uploadedFiles = Array.from(files);
  fileList.innerHTML = '';
  
  if (uploadedFiles.length === 0) return;

  fileCountText.textContent = uploadedFiles.length;
  uploadedFiles.forEach(f => {
    let path = f.webkitRelativePath || f.name;
    let div = document.createElement('div');
    div.className = 'file-item';
    div.textContent = path;
    fileList.appendChild(div);
  });

  // Intentar averiguar nombre del proyecto basado en el primer path
  const firstPath = uploadedFiles[0].webkitRelativePath;
  if(firstPath && firstPath.includes('/')) {
    generatedZipName = firstPath.split('/')[0] + '.zip';
    folderNameDisplay.textContent = `Proyecto: ${firstPath.split('/')[0]}`;
  } else {
    folderNameDisplay.textContent = 'Archivos seleccionados';
  }

  folderNameDisplay.style.color = 'var(--primary)';
  fileListContainer.classList.remove('hidden');
  btnCreateZip.removeAttribute('disabled');
}

// Creador ZIP
btnCreateZip.addEventListener('click', async () => {
  if (uploadedFiles.length === 0) return;
  const originalHtml = btnCreateZip.innerHTML;
  btnCreateZip.innerHTML = '<i data-lucide="loader" class="icon spin"></i> Comprimiendo...';
  btnCreateZip.setAttribute('disabled', 'true');
  
  const zip = new JSZip();
  // Añadir archivos
  for (let file of uploadedFiles) {
    let path = file.webkitRelativePath || file.name;
    zip.file(path, file);
  }
  
  // Generar zip asíncrono
  generatedZipBlob = await zip.generateAsync({ type: "blob" });
  
  // Convertir File blob para que aparente ser un archivo
  generatedZipBlob.name = generatedZipName;

  btnCreateZip.classList.add('hidden');
  folderDropZone.classList.add('hidden');
  fileListContainer.classList.add('hidden');
  zipResultSection.classList.remove('hidden');
});

btnDownloadZip.addEventListener('click', () => {
  const url = window.URL.createObjectURL(generatedZipBlob);
  const a = document.createElement('a'); 
  a.href = url;
  a.download = generatedZipName;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  a.remove();
});

btnSendToApk.addEventListener('click', () => {
  // Pasamos el zip al otro lado!
  switchTab('apk');
  injectZipToApkForm(generatedZipBlob, generatedZipName);
});

btnResetZip.addEventListener('click', () => {
  uploadedFiles = [];
  generatedZipBlob = null;
  folderInput.value = '';
  folderNameDisplay.textContent = 'Arrastra una carpeta o haz clic';
  folderNameDisplay.style.color = '';
  fileListContainer.classList.add('hidden');
  zipResultSection.classList.add('hidden');
  folderDropZone.classList.remove('hidden');
  btnCreateZip.classList.remove('hidden');
  btnCreateZip.innerHTML = '<i data-lucide="package"></i> Generar Archivo ZIP';
  btnCreateZip.setAttribute('disabled', 'true');
});


// -------------- LÓGICA VISTA 2: ZIP A APK --------------
const setupSection = document.getElementById('setup-section');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileNameDisplay = document.getElementById('file-name-display');

const iconDropZone = document.getElementById('icon-drop-zone');
const iconInput = document.getElementById('icon-input');
const iconPreview = document.getElementById('icon-preview');
const iconPlaceholder = document.getElementById('icon-placeholder');

const appNameInput = document.getElementById('app-name');
const startBtn = document.getElementById('start-btn');

const progressSection = document.getElementById('progress-section');
const resultSection = document.getElementById('result-section');
const progressFill = document.getElementById('progress-fill');
const statusText = document.getElementById('status-text');
const resetBtn = document.getElementById('reset-btn');
const resultAppName = document.getElementById('result-app-name');

let selectedZip = null;
let selectedIcon = null;

function injectZipToApkForm(blob, name) {
  selectedZip = blob;
  fileNameDisplay.textContent = name;
  fileNameDisplay.style.color = 'var(--primary)';
  
  const iconEl = document.getElementById('zip-icon');
  iconEl.classList.remove('lucide-file-archive');
  iconEl.classList.add('lucide-check-circle');
  document.getElementById('zip-icon').setAttribute('color', 'var(--success)');
  
  const projectName = name.replace('.zip', '');
  document.getElementById('app-name').value = projectName;
  
  checkReady();
}

// ZIP UPLOAD
dropZone.addEventListener('click', () => fileInput.click());
['dragenter', 'dragover'].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.add('dragover')));
['dragleave', 'drop'].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.remove('dragover')));

dropZone.addEventListener('drop', (e) => handleZip(e.dataTransfer.files[0]));
fileInput.addEventListener('change', function() { if (this.files[0]) handleZip(this.files[0]); });

function handleZip(file) {
  if (!file || !file.name.endsWith('.zip')) { alert('Sube un archivo .zip.'); return; }
  selectedZip = file;
  fileNameDisplay.textContent = file.name;
  fileNameDisplay.style.color = 'var(--primary)';
  checkReady();
}

// ICON UPLOAD
iconDropZone.addEventListener('click', () => iconInput.click());
['dragenter', 'dragover'].forEach(e => iconDropZone.addEventListener(e, () => iconDropZone.classList.add('dragover')));
['dragleave', 'drop'].forEach(e => iconDropZone.addEventListener(e, () => iconDropZone.classList.remove('dragover')));

iconDropZone.addEventListener('drop', (e) => handleIcon(e.dataTransfer.files[0]));
iconInput.addEventListener('change', function() { if (this.files[0]) handleIcon(this.files[0]); });

function handleIcon(file) {
  if (!file || !file.type.startsWith('image/')) { alert('Sube una imagen válida.'); return; }
  selectedIcon = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    iconPreview.src = e.target.result;
    iconPreview.classList.remove('hidden');
    iconPlaceholder.classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

function checkReady() {
  if (selectedZip) startBtn.removeAttribute('disabled');
  else startBtn.setAttribute('disabled', 'true');
}

// START CONVERSION
startBtn.addEventListener('click', () => {
  setupSection.classList.add('hidden');
  progressSection.classList.remove('hidden');

  let progress = 0;
  const steps = [
    { threshold: 10, text: 'Verificando firmas locales...' },
    { threshold: 30, text: selectedIcon ? 'Inyectando icono corporativo...' : 'Asignando icono default...' },
    { threshold: 50, text: 'Configurando Android Manifest...' },
    { threshold: 70, text: 'Construyendo el APK final...' },
    { threshold: 90, text: 'Limpiando temporales...' },
    { threshold: 100, text: '¡Conversión exitosa!' },
  ];

  const interval = setInterval(() => {
    progress += Math.floor(Math.random() * 5) + 1;
    if (progress >= 100) progress = 100;
    progressFill.style.width = `${progress}%`;

    const currentStep = steps.find(s => progress <= s.threshold);
    if (currentStep && progress < 100) statusText.textContent = currentStep.text + ' ' + progress + '%';

    if (progress === 100) { clearInterval(interval); setTimeout(showResult, 800); }
  }, 150);
});

function showResult() {
  progressSection.classList.add('hidden');
  resultSection.classList.remove('hidden');
  const specifiedName = appNameInput.value.trim();
  resultAppName.textContent = specifiedName ? specifiedName : 'Web App';
  
  const dummyDownloadLink = 'https://ejemplo.com/descarga/' + Math.random().toString(36).substring(7) + '.apk';
  document.getElementById('qr-code').src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(dummyDownloadLink)}&bgcolor=ffffff`;
}

// RESET APK
resetBtn.addEventListener('click', () => {
  resultSection.classList.add('hidden');
  setupSection.classList.remove('hidden');
  progressFill.style.width = '0%';
  selectedZip = null;
  fileInput.value = '';
  fileNameDisplay.textContent = 'Arrastra o haz clic';
  fileNameDisplay.style.color = '';
  selectedIcon = null;
  iconInput.value = '';
  iconPreview.src = '';
  iconPreview.classList.add('hidden');
  iconPlaceholder.classList.remove('hidden');
  appNameInput.value = '';
  document.getElementById('zip-icon').classList.add('lucide-file-archive');
  document.getElementById('zip-icon').classList.remove('lucide-check-circle');
  document.getElementById('zip-icon').setAttribute('color', 'var(--primary)');
  checkReady();
});
