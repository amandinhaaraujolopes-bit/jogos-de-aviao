// Ligação direta entre aparelhos na mesma rede (WebRTC), sem servidor e sem internet.
// Os dois lados trocam um código curto cada um: o convite e a resposta.

const LIMPO = { chave: /^[A-Za-z0-9+/]{4,256}$/, digital: /^[A-Za-z0-9_-]{43}$/, end: /^[0-9a-fA-F.:]{3,45}$|^[0-9a-f-]{36}\.local$/ };

export function compacta(tipo, sdp, extra = '') {
  const acha = r => r.exec(sdp)?.[1];
  const digital = acha(/a=fingerprint:sha-256 ([0-9A-F:]+)/i).split(':').map(x => String.fromCharCode(parseInt(x, 16))).join('');
  const ends = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(m => [m[1], m[2]])
    .filter(([e]) => !/^(127\.|169\.254\.|::1$|fe80:)/i.test(e));
  ends.sort((a, b) => a[0].includes(':') - b[0].includes(':')); // IPv4 e nomes primeiro
  if (!ends.length) throw new Error('sem rede');
  return ['JA3' + tipo, acha(/a=ice-ufrag:(\S+)/), acha(/a=ice-pwd:(\S+)/),
    btoa(digital).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    ends.slice(0, 4).map(e => e.join(':')).join(','), extra || '0'].join('!');
}

export function expande(codigo) {
  // aceita o código sozinho, dentro do link ou no meio de uma mensagem
  let limpo = String(codigo);
  if (/%[0-9a-f]{2}/i.test(limpo)) { try { limpo = decodeURIComponent(limpo); } catch { /* fica como veio */ } }
  const t = (/JA3[CR]!\S+/.exec(limpo)?.[0] ?? '').split('!');
  const [cab, ufrag, pwd, digital, ends, extra] = t;
  if (t.length !== 6 || !/^JA3[CR]$/.test(cab)) return null;
  if (!LIMPO.chave.test(ufrag) || !LIMPO.chave.test(pwd) || !LIMPO.digital.test(digital)) return null;
  const cands = ends.split(',').slice(0, 6).map(e => [e.slice(0, e.lastIndexOf(':')), Number(e.slice(e.lastIndexOf(':') + 1))]);
  if (!cands.every(([e, p]) => LIMPO.end.test(e) && Number.isInteger(p) && p > 0 && p < 65536)) return null;
  const fp = [...atob(digital.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(':').toUpperCase();
  const tipo = cab[3];
  return { tipo, ufrag, extra, sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`,
    `a=fingerprint:sha-256 ${fp}`, `a=setup:${tipo === 'C' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
    ...cands.map(([e, p], i) => `a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${e} ${p} typ host`), ''].join('\r\n') };
}

const junta = pc => new Promise(ok => {
  const ve = () => pc.iceGatheringState === 'complete' && ok();
  pc.addEventListener('icegatheringstatechange', ve);
  ve(); setTimeout(ok, 2500);
});

// Uma ligação com outro aparelho. estado: 'abrindo' | 'ligado' | 'instavel' | 'caiu'
class Ligacao {
  constructor(pc) {
    this.pc = pc; this.estado = 'abrindo'; this.ultimo = 0;
    this.aoReceber = () => {}; this.aoMudar = () => {};
    pc.addEventListener('connectionstatechange', () => this.confere());
    this.relogio = setInterval(() => { this.manda({ t: 'ping' }); this.confere(); }, 2000);
  }
  canal(dc) {
    this.dc = dc;
    dc.addEventListener('open', () => { this.ultimo = Date.now(); this.confere(); });
    dc.addEventListener('close', () => this.confere());
    dc.addEventListener('message', e => {
      if (this.fechada) return;
      this.ultimo = Date.now(); this.confere();
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m && typeof m === 'object' && m.t !== 'ping') this.aoReceber(m);
    });
    if (dc.readyState === 'open') { this.ultimo = Date.now(); this.confere(); }
  }
  confere() {
    if (this.fechada) return;
    const novo = !this.ultimo ? 'abrindo'
      : this.dc.readyState !== 'open' || ['failed', 'closed'].includes(this.pc.connectionState) || Date.now() - this.ultimo > 30000 ? 'caiu'
        : Date.now() - this.ultimo > 7000 ? 'instavel' : 'ligado';
    if (novo !== this.estado) { this.estado = novo; this.aoMudar(novo); }
  }
  get ligado() { return this.estado === 'ligado' || this.estado === 'instavel'; }
  manda(m) { try { if (this.dc?.readyState === 'open') { this.dc.send(JSON.stringify(m)); return true; } } catch { /* caiu no meio */ } return false; }
  fecha() {
    if (this.fechada) return;
    this.manda({ t: 'tchau' });
    this.fechada = true; clearInterval(this.relogio);
    setTimeout(() => this.pc.close(), 200); // dá tempo de o "tchau" sair
  }
}

export async function convida() {
  const pc = new RTCPeerConnection();
  const lig = new Ligacao(pc);
  lig.canal(pc.createDataChannel('jogo'));
  try {
    await pc.setLocalDescription(await pc.createOffer());
    await junta(pc);
    const codigo = compacta('C', pc.localDescription.sdp);
    const meu = /a=ice-ufrag:(\S+)/.exec(pc.localDescription.sdp)[1];
    return {
      codigo, lig,
      // devolve '' se aceitou, ou o motivo de não aceitar
      async aceita(texto) {
        const r = expande(texto);
        if (!r || r.tipo !== 'R') return 'Esse não é o código de resposta.';
        if (r.extra !== meu) return 'Esse código é de outro convite. Leia o convite de novo no outro aparelho.';
        await pc.setRemoteDescription({ type: 'answer', sdp: r.sdp });
        return '';
      },
    };
  } catch (e) { lig.fecha(); throw e; }
}

export async function responde(texto) {
  const c = expande(texto);
  if (!c || c.tipo !== 'C') return null;
  const pc = new RTCPeerConnection();
  const lig = new Ligacao(pc);
  pc.addEventListener('datachannel', e => lig.canal(e.channel));
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp: c.sdp });
    await pc.setLocalDescription(await pc.createAnswer());
    await junta(pc);
    return { codigo: compacta('R', pc.localDescription.sdp, c.ufrag), lig };
  } catch (e) { lig.fecha(); throw e; }
}

// Mantém a tela acesa enquanto houver aparelhos ligados: tela apagada derruba a ligação.
let trava = null, querAcesa = false;
export async function telaAcesa(sim) {
  querAcesa = sim;
  if (!sim) { trava?.release().catch(() => {}); trava = null; return; }
  if (trava || document.hidden) return;
  try { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } catch { /* sem suporte */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && querAcesa) telaAcesa(true); });
