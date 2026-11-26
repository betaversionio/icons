import sys, os
B = sys.argv[1]
def svg(n):
    p = f"{B}/svg/{n}.svg"
    return open(p).read().replace('<g id="i">', '<g>') if os.path.exists(p) else "<div class=missing>not rendered yet</div>"
def fig(n, cap, raw):
    body = f'<img loading="lazy" src="raw/{n}.png">' if raw else svg(n)
    return f'<figure class="{"raw" if raw else "ic"}">{body}<figcaption>{cap}</figcaption></figure>'
cards = []
for line in open(f"{B}/subjects.txt"):
    key, subj = line.rstrip("\n").split("|", 1)
    for seed in (21, 22):
        cells = "".join(fig(f"{key}_{seed}_{v}", f"{lab} · {kind}", raw) for v, lab in (("old", "Old prompt"), ("new", "New prompt")) for raw, kind in ((True, "raw"), (False, "SVG")))
        cards.append(f'<section class="card"><div class="label"><b>{key}</b> · seed {seed}<span>{subj}</span></div>{cells}</section>')
html = f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prompt Comparison</title>
<style>
:root{{--bg:#f6f7f9;--card:#fff;--ink:#111;--mute:#667;--icon-primary:#2E6DFF;--icon-secondary:#FF8A00}}
body{{margin:0;font:14px system-ui;background:var(--bg);color:var(--ink);padding:16px}}
body.dark{{--bg:#0f1420;--card:#18202f;--ink:#eef;--mute:#99a}}
header{{position:sticky;top:0;background:var(--bg);padding:8px 0 12px;z-index:2;display:flex;gap:10px;flex-wrap:wrap;align-items:center}}
h1{{font-size:18px;margin:0 12px 0 0}} p{{color:var(--mute);max-width:80ch}}
button{{border:1px solid #8884;background:var(--card);color:var(--ink);border-radius:8px;padding:6px 10px;cursor:pointer;display:flex;gap:6px;align-items:center}}
.sw{{width:14px;height:14px;border-radius:3px;display:inline-block}}
.card{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;background:var(--card);border-radius:12px;padding:12px;margin-bottom:12px;max-width:var(--w,100%)}}
.card figure:nth-of-type(3){{border-left:2px dashed #8884;padding-left:12px}}
.label{{grid-column:1/-1}} .label span{{color:var(--mute);margin-left:8px;font-size:12px}}
figure{{margin:0}} figure img,figure svg,.missing{{width:100%;aspect-ratio:1;display:block;border-radius:8px;object-fit:contain}}
figure img{{background:#fff}} .missing{{display:grid;place-items:center;color:var(--mute)}}
figcaption{{color:var(--mute);font-size:12px;margin-top:4px;text-align:center}}
body.svgonly figure.raw{{display:none}} body.svgonly .card{{grid-template-columns:repeat(2,minmax(0,1fr))}} body.svgonly .card figure:nth-of-type(3){{border:0;padding:0}}
@media (max-width:600px){{.card{{grid-template-columns:repeat(2,minmax(0,1fr))}}}}
</style></head><body>
<header><h1>Old vs new prompt</h1>
<button data-p="#2E6DFF" data-s="#FF8A00"><span class="sw" style="background:#2E6DFF"></span><span class="sw" style="background:#FF8A00"></span>Default</button>
<button data-p="#7C3AED" data-s="#10B981"><span class="sw" style="background:#7C3AED"></span><span class="sw" style="background:#10B981"></span>Violet / green</button>
<button data-p="#E11D48" data-s="#FACC15"><span class="sw" style="background:#E11D48"></span><span class="sw" style="background:#FACC15"></span>Rose / yellow</button>
<button data-p="#0F172A" data-s="#38BDF8"><span class="sw" style="background:#0F172A"></span><span class="sw" style="background:#38BDF8"></span>Navy / sky</button>
<button id="dark">Toggle dark</button><button id="svgonly">SVGs only</button>
<label>Size <input id="size" type="range" min="250" max="1600" value="1600"></label>
</header>
<p>Each subject is shown with the same seed for both prompts. The left pair uses the old prompt and the right pair the new one, each as the raw render from the model and the SVG traced with the face-aware tracer. Raw PNGs are in <code>{B}/raw/</code>.</p>
{"".join(cards)}
<script>
document.querySelectorAll("button[data-p]").forEach(b=>b.onclick=()=>{{document.documentElement.style.setProperty("--icon-primary",b.dataset.p);document.documentElement.style.setProperty("--icon-secondary",b.dataset.s)}});
document.getElementById("dark").onclick=()=>document.body.classList.toggle("dark");
document.getElementById("svgonly").onclick=()=>document.body.classList.toggle("svgonly");
const sz=document.getElementById("size");sz.oninput=()=>document.documentElement.style.setProperty("--w",sz.value+"px");
</script></body></html>'''
open(f"{B}/index.html", "w").write(html)
