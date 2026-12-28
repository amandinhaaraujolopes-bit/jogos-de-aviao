# Grava as falas de js/cenas.js com vozes livres e monta os arquivos de áudio. Veja o README.md desta pasta.
# uso: voz.py <pasta dos modelos> <roteiro.json> <pasta de trabalho> <parte> <partes>
import sys, json, os, re, difflib, unicodedata, numpy as np, soundfile as sf, sherpa_onnx as so
M, ROT, OUT, P, N = sys.argv[1] + '/', sys.argv[2], sys.argv[3] + '/', int(sys.argv[4]), int(sys.argv[5])
def piper(n):
    d = f'{M}vits-piper-{n}/'
    return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=d + n + '.onnx', tokens=d + 'tokens.txt', data_dir=d + 'espeak-ng-data'), num_threads=1)))
def kokoro(lang):
    d = M + 'kokoro-multi-lang-v1_0/'
    return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=d + 'model.onnx', voices=d + 'voices.bin', tokens=d + 'tokens.txt', data_dir=d + 'espeak-ng-data', lexicon=d + 'lexicon-us-en.txt,' + d + 'lexicon-zh.txt', dict_dir=d + 'dict', lang=lang), num_threads=1)))
# es-419 = espanhol da América Latina
VOZ = {'dora': ('k-es-419', 28), 'alex': ('k-es-419', 29), 'clara': ('es_MX-claude-high', 0), 'nico': ('k-es-419', 36), 'pt': ('k-pt-br', 42)}
motores, ouvidos = {}, {}
def motor(n):
    if n not in motores: motores[n] = kokoro(n[2:]) if n.startswith('k-') else piper(n)
    return motores[n]
def ouve(x, sr, lang):
    if lang not in ouvidos:
        d = M + 'sherpa-onnx-whisper-base/base-'
        ouvidos[lang] = so.OfflineRecognizer.from_whisper(encoder=d + 'encoder.int8.onnx', decoder=d + 'decoder.int8.onnx', tokens=d + 'tokens.txt', language=lang, task='transcribe', num_threads=1)
    s = ouvidos[lang].create_stream(); s.accept_waveform(sr, np.concatenate([x, np.zeros(sr // 2, 'float32')])); ouvidos[lang].decode_stream(s); return s.result.text
def limpa(t):
    return re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).split()
def apara(x, sr):
    j = sr // 100; e = np.array([np.abs(x[i:i + j]).max() for i in range(0, len(x), j)])
    v = np.where(e > .006)[0]
    x = x[max(0, (v[0] - 7) * j):(v[-1] + 12) * j]
    fala = np.abs(x) > .02
    return np.clip(x * min(.95 / np.abs(x).max(), .13 / np.sqrt((x[fala] ** 2).mean())), -.97, .97)
for i, (nome, voz, texto) in enumerate(json.load(open(ROT))):
    if i % N != P or os.path.exists(OUT + nome + '.wav'): continue
    m, sid = VOZ[voz]; lang = 'pt' if voz == 'pt' else 'es'
    melhor = None
    for vel in (.95, .9, 1.0): # se o reconhecedor não entender, tenta outra velocidade
        g = motor(m).generate(texto, sid=sid, speed=vel)
        x = apara(np.array(g.samples, 'float32'), g.sample_rate)
        t = ouve(x, g.sample_rate, lang)
        nota = difflib.SequenceMatcher(None, ''.join(limpa(texto)), ''.join(limpa(t))).ratio()
        if not melhor or nota > melhor[0]: melhor = (nota, x, g.sample_rate, t)
        if nota > .85: break
    sf.write(OUT + nome + '.wav', melhor[1], melhor[2])
    print(json.dumps([round(melhor[0], 2), nome, voz, texto, melhor[3]], ensure_ascii=False), flush=True)
