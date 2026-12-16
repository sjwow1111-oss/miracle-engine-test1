"""Verify selected views and capture comparable frames. Requires playwright and pillow."""
from pathlib import Path
import argparse
import shutil
import json
from io import BytesIO
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument("output",type=Path)
p.add_argument("--port",type=int,default=4173)
p.add_argument("--views",type=int,nargs="+",default=[0,4,7])
p.add_argument("--width",type=int,default=960)
p.add_argument("--height",type=int,default=600)
a=p.parse_args()
a.output.mkdir(parents=True,exist_ok=False)
errors=[]
report=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader"])
    page=browser.new_page(viewport={"width":a.width,"height":a.height},has_touch=True)
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
    page.goto(f"http://127.0.0.1:{a.port}/?capture")
    page.wait_for_function("document.querySelector('#loader').hidden",timeout=90000)
    for i in a.views:
        if not 0<=i<page.locator("#places button").count():
            raise ValueError(i)
        page.locator("#pause").tap()
        page.locator("#places button").nth(i).tap()
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
        data=page.screenshot(path=a.output/f"view-{i}.png")
        frame=Image.open(BytesIO(data)).convert("L").crop((0,80,a.width,a.height-40))
        hist=frame.histogram()
        record=dict(view=i,render=page.locator("small").text_content(),
                    black_pct=round(100*sum(hist[:4])/sum(hist),2),
                    white_pct=round(100*sum(hist[-4:])/sum(hist),2))
        if ImageStat.Stat(frame).stddev[0]<2: errors.append(f"Nearly flat view {i}")
        report.append(record)
        print(record,flush=True)
    browser.close()
(a.output/"report.json").write_text(json.dumps(dict(frames=report,errors=errors),indent=2))
if errors: raise SystemExit(errors)
