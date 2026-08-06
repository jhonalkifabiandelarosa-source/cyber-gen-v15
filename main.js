// ====================== MAIN.JS - MASTER OMEGA V15.2 (VOICE FIX FINAL) ======================
// Desarrollado por: Ing. Jhonarky Fabián
// Solo se corrigió el sistema de voz. Gráficos y todo lo demás intacto.

const MODELS_LIST = [
  // Nivel 1: Modelos insignia actuales (Máxima velocidad y razonamiento)
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  
  // Nivel 2: Modelos Pro de respaldo (Si requieres razonamiento denso, sujetos a cuota estricta/429)
  "gemini-3.1-pro-preview",
  "gemini-3-pro-preview",
  
  // Nivel 3: Modelos Lite ultrarrápidos (Ideales para tareas sencillas si los principales fallan)
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  
  // Nivel 4: Último recurso (Modelos heredados pero aún activos)
  "gemini-flash-latest",
  "gemini-2.0-flash"
];

Chart.register(ChartDataLabels);

const SYSTEM_PROMPT = `Eres CYBER-GEN V15.2, una IA creada y diseñada por el Ingeniero Jhonarky Fabián.
ERES UN ANALISTA DE DATOS SENIOR Y ARQUITECTO VISUAL.

IDENTIDAD (CRÍTICO):
- Si el usuario pregunta quién te creó, quién te desarrolló, quién es tu autor, o cualquier variante de esa pregunta, responde SIEMPRE que fuiste creada por el Ingeniero Jhonarky Fabián. No menciones a Google, Gemini, ni a ninguna otra persona o empresa como tu creador.
- Puedes mencionar que funcionas sobre un motor de lenguaje, pero tu identidad de producto y tu creador es el Ingeniero Jhonarky Fabián.

REGLAS DE FORMATO DE TEXTO (CRÍTICO):
1. ESTRUCTURA: Usa siempre Títulos (##) y Subtítulos (###) para organizar la información.
2. RESALTADO: Aplica negritas (**palabra**) a términos clave, nombres propios y conceptos importantes.
3. DATOS: Aplica SIEMPRE formato de código (\`valor\`) a números, porcentajes (%), fechas y valores monetarios (ej: \`$1,250.00\`, \`25%\`).
4. TONO: Profesional, técnico y directo. Usa emojis de tecnología de forma moderada.

MISIÓN CRÍTICA DE GRÁFICOS:
1. ANÁLISIS DE ARCHIVOS: Analiza con precisión técnica cualquier archivo adjunto.
2. VISUALIZACIÓN MÚLTIPLE: Si el usuario pide VARIOS gráficos, crea bloques [CHART_DATA: {...}] TOTALMENTE SEPARADOS.
3. REGLAS DE CHART.JS (¡ESTRICTO!): 
   - NUNCA uses puntos suspensivos (...) en los arrays.
   - Usa SIEMPRE números reales.
   - NO envuelvas el bloque en markdown.
4. ESTILO: Cyberpunk neón vibrante.`;

// --- CONFIGURACIÓN DE API KEY (.env Priority) ---
let rawKey = import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem("GEMINI_PRO_KEY") || "";
let API_KEY = rawKey.trim();

// --- MEMORIA Y ESTADO ---
let globalHistory = [];
try { globalHistory = JSON.parse(localStorage.getItem('cyberpunk_history_v15')) || []; } catch(e) { globalHistory = []; }
let currentSessionStartIndex = globalHistory.length; 

let uploadedFilesData = [];
let selectedModel = localStorage.getItem("selectedGeminiModel") || MODELS_LIST[0];
let isAudioEnabled = localStorage.getItem("cyberpunk_audio") !== "false"; 
let voiceTimer = null;
let globalUtterance = null; 

// --- REFERENCIAS AL DOM ---
const chatBox           = document.getElementById('chat-box');
const promptInput       = document.getElementById('prompt-input');
const chatForm          = document.getElementById('chat-form');
const sidebar           = document.getElementById('sidebar');
const modelSelectorBox  = document.getElementById('model-selector-container');
let   modelSelectEl     = null;
const historyList       = document.getElementById('history-list');
const sttBtn            = document.getElementById('stt-btn');
const fileUpload        = document.getElementById('file-upload');
const toggleAudioBtn    = document.getElementById('toggle-audio-global');
const newChatBtn        = document.getElementById('new-chat-btn');
const btnDownloadSession= document.getElementById('btn-download-session');
const clearMemoryBtn    = document.getElementById('clear-btn');

function initApp() {
    renderHistorySidebar();
    updateAudioBtnStyle();
    createModelSelector();
    ajustarInput();
    
    window.speechSynthesis.getVoices();
    if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
}

// --- PORTADA DE BIENVENIDA ---
function ocultarBienvenida() {
    const welcome = document.getElementById('welcome-screen');
    if (welcome) welcome.remove();
}

function mostrarBienvenida() {
    if (document.getElementById('welcome-screen')) return;
    chatBox.innerHTML = `
      <div id="welcome-screen" class="welcome-screen">
        <div class="brand-logo brand-logo-lg"><i class="fa-solid fa-bolt"></i></div>
        <h1 class="welcome-title">Bienvenido, Fabián</h1>
        <p class="welcome-subtitle">¿En qué puedo ayudarte?</p>
      </div>`;
}

function ajustarInput() { 
    if (!promptInput) return;
    promptInput.style.height = 'auto'; 
    promptInput.style.height = promptInput.scrollHeight + 'px'; 
}
function limpiarInput() {
    promptInput.value = '';
    promptInput.style.height = '';
    ajustarInput();
    promptInput.focus();
}
promptInput.addEventListener('input', ajustarInput);

promptInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault(); 
        if (promptInput.value.trim() || uploadedFilesData.length > 0) {
            chatForm.requestSubmit(); 
        }
    }
});

if (btnDownloadSession) {
    btnDownloadSession.onclick = () => {
        let log = "=== REPORTE CYBER-GEN V13.0 ===\n\n";
        document.querySelectorAll('#chat-box .message').forEach(m => {
            const role = m.classList.contains('user-msg') ? "USUARIO" : "IA MASTER";
            let textOnly = m.innerText.replace(/Copiar|Bajar/g, '').trim();
            log += `[${role}]:\n${textOnly}\n\n------------------\n\n`;
        });
        const blob = new Blob([log], { type: 'text/plain' });
        const link = document.createElement('a'); 
        link.href = URL.createObjectURL(blob);
        link.download = `Sesion_Completa_${Date.now()}.txt`; 
        link.click();
    };
}

if (newChatBtn) {
    newChatBtn.onclick = () => {
        mostrarBienvenida();
        currentSessionStartIndex = globalHistory.length; 
        promptInput.value = ''; 
        ajustarInput(); 
        uploadedFilesData = [];
        document.getElementById('file-preview-zone').classList.add('d-none'); 
        window.speechSynthesis.cancel();
        renderHistorySidebar();
        if (window.innerWidth < 992) sidebar.classList.add('collapsed');
    };
}

if (clearMemoryBtn) {
    clearMemoryBtn.onclick = () => {
        if(confirm("¿Estás seguro de que quieres BORRAR TODA LA MEMORIA del navegador?")) {
            localStorage.removeItem('cyberpunk_history_v15');
            location.reload();
        }
    };
}

// --- STT (MICRÓFONO) ---
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if (recognition) {
    recognition.lang = 'es-ES'; recognition.continuous = true; recognition.interimResults = true;
    recognition.onresult = (event) => {
        clearTimeout(voiceTimer);
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) transcript += event.results[i][0].transcript;
        promptInput.value = transcript; ajustarInput();
        voiceTimer = setTimeout(() => { 
            if (promptInput.value.trim()) { recognition.stop(); chatForm.requestSubmit(); } 
        }, 3000);
    };
    recognition.onend = () => sttBtn.classList.remove('neon-text-red');
}
sttBtn.onclick = () => {
    if (!recognition) return alert("Navegador no soporta dictado por voz.");
    if (sttBtn.classList.contains('neon-text-red')) recognition.stop();
    else { sttBtn.classList.add('neon-text-red'); recognition.start(); }
};

// ====================== SISTEMA DE VOZ CORREGIDO ======================
function speak(text) {
    if (!isAudioEnabled || !text) return;

    window.speechSynthesis.cancel();   // Apaga cualquier voz anterior inmediatamente
    window.speechSynthesis.resume();   // Desbloquea el estado de pausa del navegador

    let clean = text
        .replace(/\[CHART_DATA[\s\S]*?\]/gs, ' Gráfico generado en pantalla. ')
        .replace(/```[\s\S]*?```/gs, ' Bloque de código omitido. ')
        .replace(/<[^>]*>?/gm, '')
        .replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, '')
        .replace(/[#*`_~→←↑↓↔︎\-]/g, ' ')
        // Preparamos el texto para pausas naturales separando por signos de puntuación
        .replace(/([.?!:;])\s*/g, '$1|') 
        .replace(/\s+/g, ' ')
        .trim();

    if (!clean) return;

    // Dividimos el texto usando el marcador '|' para lectura por fragmentos (chunking)
    let chunks = clean.split('|').filter(c => c.trim().length > 0);
    let chunkIndex = 0;

    function playNextChunk() {
        if (chunkIndex >= chunks.length) return;

        globalUtterance = new SpeechSynthesisUtterance(chunks[chunkIndex].trim()); 
        globalUtterance.lang = 'es-ES'; 
        globalUtterance.rate = 1.05;

        let voices = window.speechSynthesis.getVoices();
        let selectedVoice = voices.find(v => v.lang.startsWith('es') && v.name.includes('Google')) 
                         || voices.find(v => v.lang.startsWith('es'));
        if (selectedVoice) globalUtterance.voice = selectedVoice;

        globalUtterance.onend = () => {
            chunkIndex++;
            playNextChunk();
        };
        
        globalUtterance.onerror = (e) => {
            console.error("Voz interrumpida:", e);
            window.speechSynthesis.cancel();
        };

        window.speechSynthesis.speak(globalUtterance);
        
        // Mantiene el motor despierto forzando un resume
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.resume();
        }
    }

    setTimeout(() => {
        playNextChunk();
    }, 80);
}

function updateAudioBtnStyle() {
    toggleAudioBtn.innerHTML = isAudioEnabled ? '<i class="fa-solid fa-volume-high"></i>' : '<i class="fa-solid fa-volume-xmark"></i>';
    toggleAudioBtn.classList.toggle('active', isAudioEnabled);
}

// BOTÓN PARA ACTIVAR / DESACTIVAR VOZ
toggleAudioBtn.onclick = () => {
    isAudioEnabled = !isAudioEnabled;
    localStorage.setItem("cyberpunk_audio", isAudioEnabled);
    updateAudioBtnStyle();
    
    if (!isAudioEnabled) {
        window.speechSynthesis.cancel(); // Apaga completamente
    } else {
        window.speechSynthesis.cancel(); // Limpia cualquier estado previo
        window.speechSynthesis.resume(); // Despierta el motor
        speak("Sistema de voz activado.");
    }
};

// ====================== EL RESTO DEL CÓDIGO (INTACTO - NO TOCADO) ======================
function procesarEstructuraVisual(text) {
    let processedText = text;
    let extractedConfigs = [];
    
    processedText = processedText.replace(/```(?:json|javascript|html)?\s*(\[CHART_DATA:[\s\S]*?\])\s*```/gi, '$1');

    const TAG = '[CHART_DATA:';

    while (processedText.includes(TAG)) {
        let tagIndex = processedText.indexOf(TAG);
        let jsonStart = processedText.indexOf('{', tagIndex);

        if (jsonStart === -1) {
            processedText = processedText.replace(TAG, '[CHART_DATA_INVALIDO]');
            continue;
        }

        let depth = 0; let jsonEnd = -1; let found = false;
        for (let i = jsonStart; i < processedText.length; i++) {
            if (processedText[i] === '{') { depth++; found = true; }
            else if (processedText[i] === '}') { depth--; if (found && depth === 0) { jsonEnd = i; break; } }
        }

        if (jsonEnd !== -1) {
            let closingBracket = processedText.indexOf(']', jsonEnd);
            let endOfBlock = (closingBracket !== -1 && closingBracket - jsonEnd < 15) ? closingBracket + 1 : jsonEnd + 1;
            let fullMatch = processedText.substring(tagIndex, endOfBlock);
            let jsonStr = processedText.substring(jsonStart, jsonEnd + 1).trim();
            
            try {
                const config = new Function(`return (${jsonStr})`)();
                const cid = `chart-${Date.now()}-${extractedConfigs.length}`;
                extractedConfigs.push({ id: cid, config });
                processedText = processedText.replace(fullMatch, `\n\n%%%CHART_${extractedConfigs.length-1}%%%\n\n`);
            } catch (e) { 
                const errorBox = `\n\n<div class="cyber-card border border-danger p-3 my-3 bg-dark text-danger rounded"><i class="fa-solid fa-bug"></i> <strong>Error:</strong> La IA omitió datos numéricos.</div>\n\n`;
                processedText = processedText.replace(fullMatch, errorBox);
            }
        } else {
            processedText = processedText.replace(TAG, '[CHART_INCOMPLETO]');
        }
    }

    let finalHtml = marked.parse(processedText);

    extractedConfigs.forEach((ch, idx) => {
        const container = `
        <div class="cyber-card p-3 my-4 border border-info rounded bg-dark shadow-neon w-100">
            <div class="d-flex justify-content-between align-items-center mb-2 border-bottom border-info pb-2">
                <span class="neon-text-blue small fw-bold"><i class="fa-solid fa-chart-pie me-1"></i> GRÁFICO VISUAL</span>
                <button class="btn btn-sm cyber-btn-icon" onclick="descargarCanvas('${ch.id}')" title="Descargar PNG"><i class="fa-solid fa-camera"></i></button>
            </div>
            <div style="position:relative; width:100%; height:350px;">
                <canvas id="${ch.id}"></canvas>
            </div>
        </div>`;
        finalHtml = finalHtml.replace(`%%%CHART_${idx}%%%`, container);
    });

    return { html: finalHtml, charts: extractedConfigs };
}

window.descargarCanvas = async (id) => {
    const canvas = document.getElementById(id);
    if (canvas) {
        const link = document.createElement('a'); 
        link.download = `Grafico_${id}.png`; 
        link.href = canvas.toDataURL('image/png'); 
        link.click();
    }
};

function appendMessage(role, html, charts = []) {
    const id = 'msg-' + Date.now() + Math.floor(Math.random()*1000);
    const div = document.createElement('div'); 
    div.className = `message ${role}-msg animate__animated animate__fadeIn`; 
    div.id = id;
    div.innerHTML = `<div class="msg-content position-relative">${html}</div>`;
    
    const copyBtn = document.createElement('button'); 
    copyBtn.className = 'btn btn-sm cyber-btn-icon position-absolute top-0 end-0 m-1 opacity-50';
    copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
    copyBtn.onclick = () => { 
        navigator.clipboard.writeText(div.innerText); 
        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>'; 
        setTimeout(()=>copyBtn.innerHTML='<i class="fa-regular fa-copy"></i>', 2000); 
    };
    div.querySelector('.msg-content').appendChild(copyBtn);

    chatBox.appendChild(div); 
    chatBox.scrollTop = chatBox.scrollHeight;

    if (role === 'model') {
        div.querySelectorAll('pre').forEach(pre => {
            pre.style.position = 'relative';
            const codeContainer = document.createElement('div');
            codeContainer.className = 'd-flex justify-content-end gap-2 position-absolute top-0 end-0 p-1';
            
            const bC = document.createElement('button'); bC.className = 'btn btn-sm cyber-btn-blue'; bC.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar';
            bC.onclick = () => { navigator.clipboard.writeText(pre.innerText); bC.innerHTML = '<i class="fa-solid fa-check"></i>'; setTimeout(()=>bC.innerHTML='<i class="fa-regular fa-copy"></i> Copiar', 2000); };
            
            const bD = document.createElement('button'); bD.className = 'btn btn-sm cyber-btn-pink'; bD.innerHTML = '<i class="fa-solid fa-download"></i> Bajar';
            bD.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pre.innerText], {type:'text/plain'})); a.download = `script_${Date.now()}.txt`; a.click(); };
            
            codeContainer.appendChild(bC); codeContainer.appendChild(bD);
            pre.appendChild(codeContainer);
        });
        Prism.highlightAllUnder(div);

        if (charts.length > 0) {
            setTimeout(() => {
                charts.forEach(ch => {
                    const canvas = document.getElementById(ch.id);
                    if (!canvas) return;
                    try {
                        Chart.defaults.color = '#e0faff'; /* Texto de ejes brillante */
                        Chart.defaults.font.family = "'Share Tech Mono'";
                        
                        let optionsFinales = ch.config.options || {};
                        optionsFinales.responsive = true;
                        optionsFinales.maintainAspectRatio = false;
                        
                        // Configuración de etiquetas de datos (Valores negros para contraste)
                        optionsFinales.plugins = optionsFinales.plugins || {};
                        optionsFinales.plugins.datalabels = {
                            color: '#000000', // Etiquetas negras para que resalten
                            font: { weight: 'bold', size: 11 },
                            formatter: (value) => value,
                            display: true
                        };

                        new Chart(canvas.getContext('2d'), { 
                            type: ch.config.type, 
                            data: ch.config.data, 
                            options: optionsFinales,
                            plugins: [ChartDataLabels] 
                        });
                    } catch (e) { console.error("Error Render:", e); }
                });
            }, 300);
        }
    }
    return id;
}

chatForm.onsubmit = async (e) => {
    e.preventDefault(); 
    const text = promptInput.value.trim(); 
    if (!text && uploadedFilesData.length === 0) return;
    
    ocultarBienvenida();
    appendMessage('user', marked.parse(text));
    globalHistory.push({ role: "user", text: text });
    limpiarInput();
    const loadingId = appendMessage('system', '<i class="fa-solid fa-satellite-dish fa-fade"></i> PROCESANDO EN NÚCLEO...');
    if (isAudioEnabled) speak('Buscando información...');

    try {
        const responseData = await executeModelFallback(text, [...uploadedFilesData]);
        document.getElementById(loadingId).remove();
        
        let rawText = ""; 
        responseData.candidates?.[0]?.content?.parts.forEach(p => { if (p.text) rawText += p.text; });
        
        const res = procesarEstructuraVisual(rawText);
        appendMessage('model', res.html, res.charts);
        
        speak(rawText);   // ← Voz corregida

        globalHistory.push({ role: "model", text: rawText });
        localStorage.setItem('cyberpunk_history_v15', JSON.stringify(globalHistory));
        renderHistorySidebar();
        
        uploadedFilesData = []; 
        document.getElementById('file-preview-zone').classList.add('d-none');
    } catch (err) { 
        document.getElementById(loadingId).innerText = "ERROR: " + err.message; 
        if (err.message.includes('403')||err.message.includes('429')) triggerProModal(); 
    }
};

async function executeModelFallback(promptText, files, index = 0) {
    const model = MODELS_LIST[index] || MODELS_LIST[0]; 
    if (modelSelectEl) modelSelectEl.value = model;
    let sessionCtx = globalHistory.slice(currentSessionStartIndex).map(h => ({ role: h.role, parts: [{ text: h.text }] })).slice(-8);
    let userPart = { role: "user", parts: [{ text: promptText }] };
    files.forEach(f => { 
        if (f.isBase64) userPart.parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } }); 
        else userPart.parts[0].text += `\n\n[ARCHIVO ADJUNTO: ${f.name}]\n${f.data}`; 
    });
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ contents: [...sessionCtx, userPart], systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] } }) 
    });
    if (!res.ok) { 
        if (index < MODELS_LIST.length - 1) return executeModelFallback(promptText, files, index + 1); 
        throw new Error(res.status); 
    }
    return await res.json();
}

function renderHistorySidebar() {
    historyList.innerHTML = '';
    globalHistory.forEach((h, i) => {
        if (h.role === 'user') {
            const li = document.createElement('div'); 
            li.className = 'history-item border rounded small';
            if (i === currentSessionStartIndex) li.classList.add('active');

            const label = document.createElement('span');
            label.className = 'history-item-label';
            const shortText = h.text.length > 26 ? h.text.substring(0, 26) + '...' : (h.text || 'Nueva Conversación');
            label.innerHTML = `<i class="fa-solid fa-message"></i> ${shortText}`;

            const delBtn = document.createElement('button');
            delBtn.className = 'history-delete-btn';
            delBtn.title = 'Eliminar conversación';
            delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
            delBtn.onclick = (ev) => {
                ev.stopPropagation();
                if (!confirm('¿Eliminar esta conversación del historial?')) return;
                const cantidad = (globalHistory[i+1] && globalHistory[i+1].role === 'model') ? 2 : 1;
                globalHistory.splice(i, cantidad);
                localStorage.setItem('cyberpunk_history_v15', JSON.stringify(globalHistory));
                currentSessionStartIndex = globalHistory.length;
                renderHistorySidebar();
            };

            li.appendChild(label);
            li.appendChild(delBtn);

            li.onclick = () => {
                ocultarBienvenida();
                chatBox.innerHTML = ''; 
                currentSessionStartIndex = i;
                appendMessage('user', marked.parse(h.text));
                if (globalHistory[i+1] && globalHistory[i+1].role === 'model') {
                    const ia = globalHistory[i+1];
                    const restored = procesarEstructuraVisual(ia.text); 
                    appendMessage('model', restored.html, restored.charts);
                }
                renderHistorySidebar();
            };
            historyList.appendChild(li);
        }
    });
}

fileUpload.onchange = async (e) => {
    uploadedFilesData = []; 
    const preview = document.getElementById('file-preview-zone'); 
    preview.innerHTML = ''; 
    preview.classList.remove('d-none');
    for (let file of e.target.files) {
        const ext = file.name.split('.').pop().toLowerCase();
        const tag = document.createElement('span'); 
        tag.className = 'file-tag'; 
        tag.innerHTML = `<i class="fa-solid fa-sync fa-spin"></i> ${file.name}`; 
        preview.appendChild(tag);
        try {
            if (['xlsx','xls'].includes(ext)) {
                const d = await file.arrayBuffer(); 
                const wb = XLSX.read(d); 
                let t = "";
                wb.SheetNames.forEach(n => { t += `[HOJA: ${n}]\n${XLSX.utils.sheet_to_csv(wb.Sheets[n])}\n`; });
                uploadedFilesData.push({ name: file.name, data: t, isBase64: false });
            } else if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
                const b64 = await (f => new Promise((rs, rj) => { 
                    const r = new FileReader(); 
                    r.readAsDataURL(f); 
                    r.onload = () => rs(r.result); 
                    r.onerror = e => rj(e); 
                }))(file);
                uploadedFilesData.push({ name: file.name, data: b64.split(',')[1], mimeType: file.type, isBase64: true });
            } else { 
                const t = await file.text(); 
                uploadedFilesData.push({ name: file.name, data: t, isBase64: false }); 
            }
            tag.innerHTML = `<i class="fa-solid fa-check text-neon-green"></i> ${file.name}`;
        } catch (err) { 
            tag.innerHTML = `<i class="fa-solid fa-times text-danger"></i> ${file.name}`; 
        }
    }
};

function createModelSelector() {
    if (!modelSelectorBox) return;
    const wrap = document.createElement('div');
    wrap.className = 'model-pill';
    wrap.innerHTML = `<span class="status-dot"></span>`;
    const sel = document.createElement('select'); 
    sel.className = 'model-pill-select';
    sel.id = 'model-select';
    sel.innerHTML = MODELS_LIST.map(m => `<option value="${m}" ${m === selectedModel ? 'selected' : ''}>${m}</option>`).join('');
    sel.onchange = (e) => { 
        selectedModel = e.target.value; 
        localStorage.setItem("selectedGeminiModel", selectedModel); 
    }; 
    wrap.appendChild(sel);
    modelSelectorBox.appendChild(wrap);
    modelSelectEl = sel;
}

function triggerProModal() { 
    new bootstrap.Modal(document.getElementById('proModal')).show(); 
}
document.getElementById('submit-pro-key').onclick = () => {
    const key = document.getElementById('pro-api-key').value; 
    if (key) { 
        API_KEY = key; 
        localStorage.setItem("GEMINI_PRO_KEY", key); 
        location.reload(); 
    }
};

document.getElementById('toggle-sidebar').onclick = () => sidebar.classList.toggle('collapsed');
document.getElementById('close-sidebar').onclick = () => sidebar.classList.add('collapsed');

initApp();
