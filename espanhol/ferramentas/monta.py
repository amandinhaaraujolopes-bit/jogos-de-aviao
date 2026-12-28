# Junta as falas em pacotes por cena, monta as trilhas do "Só ouvir" e escreve audio/indice.json.
# uso: monta.py <pasta dos wav> <cenas.json> <pasta audio>
import sys, json, subprocess, numpy as np, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
W, C, A = sys.argv[1] + '/', json.load(open(sys.argv[2])), sys.argv[3] + '/'
SR = 24000
def le(n):
    x, sr = sf.read(W + n + '.wav', dtype='float32')
    return x if sr == SR else np.interp(np.arange(0, len(x) * SR // sr) * sr / SR, np.arange(len(x)), x).astype('float32')
def mp3(x, kb=48):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{kb}k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=x.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
def pausa(s): return np.zeros(int(s * SR), 'float32')
ind = {'falas': {}, 'radio': {}, 'arquivos': []}
def pacote(arq, nomes):
    with ThreadPoolExecutor(4) as p: bs = list(p.map(lambda n: mp3(np.concatenate([pausa(.05), le(n), pausa(.12)])), nomes))
    o = 0
    for n, b in zip(nomes, bs): ind['falas'][n] = [arq, o, o + len(b)]; o += len(b)
    open(A + arq + '.mp3', 'wb').write(b''.join(bs)); ind['arquivos'].append(arq)
for c in C['CENAS']:
    pacote(c['id'], [f"{c['id']}-{i}-{s}" for i in range(4) for s in ('n', '0', '0r', '1', '1r', '2', '2r')])
pacote('frases', [f'frase-{i}-{k}' for i, g in enumerate(C['FRASES']) for k in range(len(g[1]))] + [f'giria-{i}' for i in range(len(C['GIRIAS']))])
def trilha(c):
    partes, marcas, t = [], [], 0
    def poe(x, m=None):
        nonlocal t
        if m: marcas.append([round(t, 2), *m])
        partes.append(x); t += len(x) / SR
    poe(pausa(.4)); poe(le(c['id'] + '-abre'), [c['nome'], c['abre']]); poe(pausa(1))
    for i, u in enumerate(c['turnos']):
        b, o = f"{c['id']}-{i}-", u['ops'][0]
        r = le(b + '0'); d = len(r) / SR
        poe(le(b + 'n'), [u['es'], u['pt']]); poe(pausa(.7))
        poe(le(b + 'meta'), ['Sua vez', u['meta']]); poe(pausa(d * 1.3 + 2))          # tempo para tentar
        poe(r, [o[1], o[2]]); poe(pausa(d * 1.2 + 1))                                 # tempo para repetir
        poe(r); poe(pausa(.6)); poe(le(b + '0r'), [o[3], o[4]]); poe(pausa(1.2))
    poe(pausa(1.2))
    open(A + f"radio-{c['id']}.mp3", 'wb').write(mp3(np.concatenate(partes)))
    return c['id'], {'dur': round(t, 1), 'marcas': marcas}
with ThreadPoolExecutor(4) as p: ind['radio'] = dict(p.map(trilha, C['CENAS']))
ind['arquivos'] += [f"radio-{c['id']}" for c in C['CENAS']]
json.dump(ind, open(A + 'indice.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(ind['falas']), 'falas;', round(sum(r['dur'] for r in ind['radio'].values()) / 60, 1), 'min de trilha')
