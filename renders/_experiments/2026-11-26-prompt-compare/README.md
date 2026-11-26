# Old vs new 3D prompt (2026-11-26)

Open `index.html`. 10 subjects (`subjects.txt`) × seeds 21, 22 × both prompts, traced with the face-aware tracer (after the white-slit fix).

- `raw/<key>_<seed>_<old|new>.png`: the model's render (512 px, Z-Image-Turbo 4-bit, 8 steps)
- `svg/…svg`: the traced icon
- `build.py <this dir>` rebuilds the page

Old prompt: `3D isometric icon of SUBJECT, clean flat-shaded faces, colored only in shades of bright orange and shades of royal blue, top faces light, left faces medium, right faces dark, small soft grey shadow underneath, pure white background, no outlines, no text, no gradients, minimal, centered`

New prompt: the `3d` prompt in `tools/generator/src/styles.ts` as of this date.
