"""Playwright acceptance runs. Start the site on port 8000 first.
Usage: python tools/journey.py [desktop|touch|field|registry]
Set CHROME to use an installed Chromium. Recordings go to VIDEO_DIR if set.
"""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

mode = sys.argv[1] if len(sys.argv)>1 else "desktop"
touch = mode == "touch"
size = dict(width=390,height=760) if touch else dict(width=940,height=610)
url = os.getenv("SITE_URL", "http://127.0.0.1:8000/")
video = os.getenv("VIDEO_DIR")
errors = []

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=os.getenv("CHROME"),
        args=["--enable-unsafe-swiftshader"])
    context = browser.new_context(viewport=size, has_touch=touch, is_mobile=touch,
        reduced_motion="reduce" if mode in ("registry","touch") else "no-preference",
        record_video_dir=video, record_video_size=size if video else None)
    page = context.new_page()
    page.set_default_timeout(60000)
    page.on("pageerror",lambda error: errors.append(str(error)))
    page.on("response",lambda res: errors.append(res.url) if res.status>=400 else None)
    page.on("console",lambda msg: errors.append(msg.text[:150]) if msg.type=="error" else None)
    page.goto(url,wait_until="domcontentloaded")
    wait = page.wait_for_function
    see = page.evaluate
    pause = page.wait_for_timeout
    click = page.tap if touch else page.click
    key = page.keyboard
    def scene(name):
        wait("window.coeVoid?.mode === '"+name+"'")
        print(name,see("coeVoid.pos"),errors,flush=True)

    def travel(target):
        click("#chart")
        page.select_option("#destination",target)
        pause(400 if video else 20)
        click("#travel")

    def read(target):
        scene("orbit")
        wait("coeVoid.orbitTarget.id==='"+target+"'")
        click("#ob-read")
        assert page.locator("#story p").count()>=1
        print(target,page.inner_text("#story-name"),page.locator("#story a").count(),flush=True)
        pause(1500 if video else 30)
        click("#story button")
        click("#ob-eject")
        scene("fly")

    def launch():
        click("#void-door")
        scene("fly")
        wait("coeVoid.gain>.5")
        if touch:
            click("#thrust")
            pause(500)
            click("#brake")
        else:
            key.down("ArrowRight")
            pause(330)
            key.up("ArrowRight")
            click("#center")
        assert see("coeVoid.sp===0")

    try:
        scene("front")
        page.mouse.move(180,250)
        page.mouse.move(310,240)
        assert see("Number.isFinite(coeVoid.mx)")
        if mode=="field":
            click("#of-btn")
            click("#of-go")
            wait("window.coePhase?.phase==='read'")
            print("poem",see("[coePhase,coeHughPlaying]"))
            pause(3000)
            click("#of-sil")
            click("[data-m=meditation]")
            page.select_option("#of-med-level","beginner")
            click("#of-bn")
            click("#of-go")
            wait("window.coeMed?.plan")
            print("meditation",see("[coeMed.plan.total,coeMed.srcs.length]"))
            wait("coeMedLog.ended.length>0")
            print("clips",see("coeMedLog.ended"))
            click("#of-sil")
            assert see("!coeMed&&!coeHughPlaying&&!coeBrownNoiseOn")
        elif mode=="registry":
            launch()
            for target in see("coeVoidWells.map(w=>w.id)"):
                travel(target)
                read(target)
                wait("coeVoid.screen.some(Boolean)")
                coords=see("coeVoid.screen[coeVoidWells.findIndex(w=>w.id==='"+target+"')]")
                page.mouse.click(*coords[:2])
                read(target)
                print("PASS",target,flush=True)
        else:
            for target in (["music"] if touch else (["agents"] if mode=="film" else ["agents","poetry","preincarnation"])):
                launch()
                travel(target)
                read(target)
                travel("jamestellation")
                scene("portal")
                for i in range(3):
                    pause(550)
                    click("#align")
                wait("coeJamestellationIntegrity>.97")
                assert see("COE_PUZZLE.getState().isWormholeUnlocked")
                pause(900)
                click("#return")
                scene("front")
                pause(1100)
                print("returned",target,see("[document.querySelectorAll('canvas').length,performance.memory?.usedJSHeapSize,coeVoid.sp,coeVoid.warp]"),flush=True)
        assert not errors,errors
    finally:
        print("errors",errors,flush=True)
        context.close()
        browser.close()
        if video: Path(page.video.path()).rename(Path(video)/(mode+".webm"))
