import { qrcode } from '../libs/qrcode.js';

// Desenha o texto como QR code (quadradinhos num só traço).
export function qrSvg(texto) {
  const q = qrcode(0, 'L');
  q.addData(texto, 'Byte');
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (q.isDark(l, c)) d += `M${c + 4} ${l + 4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#000" d="${d}"/></svg>`;
}

let leitor;
const carregaLeitor = () => leitor ??= new Promise((ok, erro) => {
  if (window.jsQR) return ok(window.jsQR);
  const s = document.createElement('script');
  s.src = new URL('../libs/jsQR.js', import.meta.url);
  s.onload = () => ok(window.jsQR);
  s.onerror = () => { leitor = null; erro(new Error('leitor')); };
  document.head.append(s);
});

// Abre a câmera. lado: 'user' (a da tela) ou 'environment' (a de trás).
// A câmera ligada também é o que faz o navegador informar o endereço do aparelho na rede.
export async function abreCamera(lado) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem câmera');
  const fluxo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: lado, width: { ideal: 1280 }, height: { ideal: 960 } } });
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.autoplay = true;
  video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
  video.className = lado === 'user' ? 'camera espelho' : 'camera';
  video.srcObject = fluxo;
  video.play().catch(() => {});
  let vivo = true;
  return {
    video,
    // Chama aoLer(texto) a cada código lido; para quando ela devolver true.
    async le(aoLer) {
      const jsQR = await carregaLeitor();
      const tela = document.createElement('canvas'), ctx = tela.getContext('2d', { willReadFrequently: true });
      while (vivo) {
        const L = video.videoWidth, A = video.videoHeight;
        if (L && A) {
          const e = Math.min(1, 900 / Math.max(L, A));
          tela.width = Math.round(L * e); tela.height = Math.round(A * e);
          ctx.drawImage(video, 0, 0, tela.width, tela.height);
          const r = jsQR(ctx.getImageData(0, 0, tela.width, tela.height).data, tela.width, tela.height, { inversionAttempts: 'dontInvert' });
          if (vivo && r?.data && aoLer(r.data)) return;
        }
        await new Promise(ok => setTimeout(ok, 120));
      }
    },
    fecha() { vivo = false; fluxo.getTracks().forEach(t => t.stop()); video.srcObject = null; },
  };
}
