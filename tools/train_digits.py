"""Run with the path to the extracted mnist@1.1.0 npm package."""
from pathlib import Path
import sys, json
import numpy as np
from scipy import ndimage as ndi
from sklearn.neural_network import MLPClassifier

base = Path(sys.argv[1]) / 'src/digits'
sets = [np.array(json.loads((base / f'{i}.json').read_text())['data'],
                 dtype=np.float32).reshape(-1,28,28) for i in range(10)]
x = np.concatenate([m[:-150] for m in sets])
y = np.concatenate([np.full(len(m)-150,i) for i,m in enumerate(sets)])
test = np.concatenate([m[-150:] for m in sets])
gold = np.repeat(np.arange(10),150)
rng = np.random.default_rng(42)


def jitter(samples):
    """Vary writing angle, stroke weight and centring."""
    n = len(samples)
    affine = rng.normal(0,.075,(n,2,2)) + np.eye(2)
    offsets = 13.5 - affine.sum(axis=2)*13.5 + rng.normal(0,.75,(n,2))
    out = np.empty_like(samples)
    for i in range(n):
        ndi.affine_transform(samples[i],affine[i],offsets[i],output=out[i],order=1)
    b = rng.uniform(0,.75,(n,1,1)).astype('f')
    return np.minimum(1,out*(1-b)+ndi.maximum_filter(out,size=(1,3,3))*b)


net = MLPClassifier(hidden_layer_sizes=(100,48), activation='relu', learning_rate_init=.0022,
                    batch_size=128, random_state=42)
print('Training', len(y), 'labels. Holdout',len(gold),flush=True)
for epoch in range(24):
    aug = jitter(x)
    xx = np.concatenate([x,aug]).reshape(-1,784)
    net.partial_fit(xx,np.tile(y,2),classes=np.arange(10))
    if epoch%6 == 5:
        print('Epoch',epoch+1,'loss',net.loss_,flush=True)

# Per layer, store float32 scale and biases, then input-major int8 weights.
buf = bytearray()
p = test.reshape(-1,784)
for i,(W,b) in enumerate(zip(net.coefs_,net.intercepts_)):
    scale = np.float32(abs(W).max()/127)
    q = np.round(W/scale).clip(-127,127).astype('i1')
    buf.extend(np.array([scale],dtype='<f4').tobytes())
    buf.extend(b.astype('<f4').tobytes())
    buf.extend(q.tobytes())
    p = p@(scale*q)+b
    if i<2:
        p = np.maximum(0,p)
correct = int((p.argmax(1)==gold).sum())
print('Held-out correct after quantization',correct,'of',len(gold),'bytes',len(buf))
assert correct>0.93*len(gold)
root = Path(__file__).resolve().parents[1]
out = root if (root/'index.html').is_file() else root/'dist'
(out / 'assets/digits.bin').write_bytes(buf)
