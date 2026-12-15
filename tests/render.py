"""Regression check for a running preview. Requires Playwright and Pillow."""
from io import BytesIO
import os
from pathlib import Path
import shutil
import sys

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright


def delta(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


def check(browser, ldr=False):
    page = browser.new_page(viewport={"width": 800, "height": 500})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    if ldr:
        page.add_init_script("""const gl=WebGL2RenderingContext.prototype;
          const original=gl.getExtension;
          gl.getExtension=function(name) {
            return name==='EXT_color_buffer_float'?null:original.call(this,name);
          }""")
    page.goto(sys.argv[1] if len(sys.argv)>1 else "http://localhost:4173")
    page.wait_for_function("document.querySelector('small').textContent.includes('draws')")
    stats = page.locator('small')

    def capture(name):
        page.evaluate("() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        image = Image.open(BytesIO(page.screenshot())).convert("RGB")
        print(name, stats.inner_text(),flush=True)
        if os.getenv("CAPTURES"):
            image.save(Path(os.environ["CAPTURES"]) / (name+".png"))
        # Exclude both UI gradients, including wrapped controls.
        top, bottom = page.evaluate("""() => [Math.ceil(document.querySelector("header").getBoundingClientRect().bottom), Math.floor(document.querySelector("footer").getBoundingClientRect().top)]""")
        assert bottom > top
        return image.crop((0,top,image.width,bottom))

    initial = capture("ldr" if ldr else "full")
    if ldr:
        assert stats.inner_text().startswith("LDR") and not errors, errors
        assert ImageStat.Stat(initial).stddev[0]>10
        page.close()
        return

    assert "8 draws" in stats.inner_text()
    page.locator("#gi").uncheck()
    wet = capture("wet")
    assert "5 draws" in stats.inner_text()
    page.locator("#wet").uncheck()
    dry = capture("dry")
    page.locator("#weathering").uncheck()
    plain = capture("plain")
    differences = [delta(plain,dry),delta(dry,wet),delta(wet,initial)]
    print("Mean channel changes", differences)
    assert min(differences) > .2, differences
    page.locator("#weathering").check()
    page.locator("#wet").check()
    page.locator("#gi").check()
    assert delta(initial,capture("restored"))<.1
    for view in ("법선","그림자","간접광 보기"):
        page.get_by_role("button",name=view,exact=True).click()
        image = capture(view)
        assert "3 draws" in stats.inner_text()
        assert ImageStat.Stat(image).stddev[0]>2
    page.locator("#gi").uncheck()
    assert capture("no-bounce").getbbox() is None
    page.locator("#gi").check()
    page.get_by_role("button",name="조명",exact=True).click()
    for i in range(1,4):
        page.locator("select").select_option(index=i)
        assert delta(initial,capture("view"+str(i)))>4
        assert "5 draws" in stats.inner_text()
    page.get_by_role("button",name="시점 초기화").click()
    assert delta(initial,capture("home")) < .2
    page.mouse.move(410,240)
    page.mouse.wheel(0,-400)
    assert delta(initial,capture("moved"))>2
    page.set_viewport_size({"width":375,"height":640})
    page.get_by_role("button",name="시점 초기화").click()
    capture("mobile")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    check(browser)
    check(browser, ldr=True)
    browser.close()
