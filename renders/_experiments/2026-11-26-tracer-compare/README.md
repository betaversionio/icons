# Tracer comparison (2026-11-26)

Open `index.html`. Every kept render traced four ways:

| File suffix | Tracer |
|---|---|
| `.old.svg` | original: per-pixel light/mid/dark split (ragged on gradients and grain) |
| `.new.svg` | **face-aware** (chosen, now `tools/generator/python/trace_3d.py`): overlays only on faces clearly lighter/darker than the main face |
| `.v4.svg` | face-aware with a forced 3-way k-means split: busier |
| `.v3.svg` | smooth dynamic layers (`trace_3d.dynamic.py` here): rejected, smooth but less convincing as 3D |

`p-<subject>-<seed>-<old|new2>` are the first old-vs-new prompt tests.
