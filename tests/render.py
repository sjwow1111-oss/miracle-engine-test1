"""WebGL2 regression check for a running production preview."""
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
    page = browser.new_page(viewport={"width": 800, "height": 500}, has_touch=ldr)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    if ldr:
        page.add_init_script("""const gl=WebGL2RenderingContext.prototype;
          const original=gl.getExtension;
          gl.getExtension=function(name) {
            return name==='EXT_color_buffer_float'?null:original.call(this,name);
          }""")
    url = sys.argv[1] if len(sys.argv)>1 else "http://localhost:4173"
    page.goto(url.rstrip("/")+"/?capture")
    page.wait_for_function("document.getElementById('loader').hidden",timeout=90000)
    stats = page.locator("small")
    menu = page.locator("#menu")
    pause = page.locator("#pause")
    resume = page.locator("#resume")

    def capture(name):
        page.evaluate("() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        image = Image.open(BytesIO(page.screenshot())).convert("RGB")
        print(name, stats.text_content(),flush=True)
        assert not errors, errors
        if os.getenv("CAPTURES"):
            image.save(Path(os.environ["CAPTURES"]) / (name+".png"))
        return image.crop((0,80,image.width,image.height-60))

    def place(i):
        pause.click()
        page.locator("#places button").nth(i).click()
        assert not menu.is_visible()

    def set_value(selector,value):
        pause.click()
        if not page.locator('details').evaluate('d=>d.open'):
            page.locator("summary").click()
        if isinstance(value,bool):
            page.locator(selector).set_checked(value)
        else:
            page.locator(selector).select_option(index=value)
        resume.click()

    initial = capture("ldr" if ldr else "full")
    assert ImageStat.Stat(initial).stddev[0]>10
    if ldr:
        assert stats.text_content().startswith("LDR")
        session = page.context.new_cdp_session(page)
        # Simultaneous left movement and right camera drag, followed by release.
        session.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[
            {"x":120,"y":345,"id":0}, {"x":531,"y":270,"id":1}]})
        session.send("Input.dispatchTouchEvent", {"type":"touchMove","touchPoints":[
            {"x":125,"y":275,"id":0}, {"x":650,"y":240,"id":1}]})
        assert page.locator("#pad.active").is_visible()
        assert delta(initial,capture("touch"))>3
        session.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
        assert not page.locator("#pad.active").count()
        page.set_viewport_size({"width":375,"height":640})
        pause.tap()
        assert menu.is_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && menu.scrollWidth<=menu.clientWidth")
        page.locator("#places button").nth(7).tap()
        assert ImageStat.Stat(capture("portrait")).stddev[0]>10
        page.close()
        return

    initial_calls = int(stats.text_content().split(" draws")[0].split()[-1])
    page.keyboard.press('Escape')
    assert menu.is_visible()
    page.keyboard.press('Escape')
    assert not menu.is_visible()
    assert delta(initial,capture("resumed"))<.1
    cached_calls = int(stats.text_content().split(" draws")[0].split()[-1])
    assert initial_calls>cached_calls
    set_value("#gi",False)
    wet = capture("wet")
    set_value("#wet",False)
    dry = capture("dry")
    set_value("#weathering",False)
    plain = capture("plain")
    differences = [delta(plain,dry),delta(dry,wet),delta(wet,initial)]
    print("Mean channel changes", differences,flush=True)
    assert min(differences) > .2, differences
    for key in ["weathering","wet","gi"]:
        set_value("#"+key,True)
    assert delta(initial,capture("restored"))<.1
    for i,view in enumerate(("normal","shadow","bounce"),1):
        set_value("#mode",i)
        image=capture(view)
        assert ImageStat.Stat(image).stddev[0]>2
    set_value("#gi",False)
    assert capture("no-bounce").getbbox() is None
    set_value("#gi",True)
    set_value("#mode",0)
    for i,view in enumerate(("inside","station","tower","office","studio","lobby","field","scarecrow","house"),1):
        place(i)
        shot=capture(view)
        assert delta(initial,shot)>4 and ImageStat.Stat(shot).stddev[0]>10
        if view=="studio":
            page.keyboard.press("f")
            assert delta(shot,capture("flashlight"))>1
            page.locator("#lamp").click()
    place(0)
    assert delta(initial,capture("home"))<.1
    page.mouse.move(410,240)
    page.mouse.down()
    page.mouse.move(535,221)
    page.mouse.up()
    rotated=capture("look")
    assert delta(initial,rotated)>2
    page.keyboard.down("w")
    moved=capture("walk")
    page.keyboard.up("w")
    assert delta(rotated,moved)>1
    assert not errors,errors
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    check(browser)
    check(browser, ldr=True)
    browser.close()
