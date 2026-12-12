"""
Orriv Multi-Viewport Playwright Visual QA Runner
Adapted from MotionSites Web Builder shoot.py (MIT License — Copyright (c) 2026 MotionSites)

Usage:
  python3 scripts/visual-qa.py <url_or_html_path> [out_dir]
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

args = [a for a in sys.argv[1:] if not a.startswith("--")]
if not args:
    sys.exit("Usage: visual-qa.py <url_or_html_path> [out_dir]")

target = args[0]
out = Path(args[1] if len(args) > 1 else "/tmp/orriv-qa-shots")
out.mkdir(parents=True, exist_ok=True)
url = target if "://" in target else Path(target).resolve().as_uri()

VIEWS = [
    ("desktop", 1440, 900, False),
    ("laptop", 1024, 768, False),
    ("tablet", 768, 1024, True),
    ("mobile", 390, 844, True),
]

QA_JS = """() => {
  const vw = document.documentElement.clientWidth;
  const wide = [...document.querySelectorAll('body *')]
    .filter((e) => {
      const r = e.getBoundingClientRect();
      return r.right > vw + 1 && getComputedStyle(e).position !== 'fixed';
    })
    .slice(0, 6)
    .map((e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
  const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(0, 100));
  const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
  const h1 = document.querySelector('h1');
  const unlabeledBtns = [...document.querySelectorAll('button')].filter(
    (b) => !(b.innerText || '').trim() && !b.getAttribute('aria-label')
  ).length;
  return {
    title: document.title,
    scrollWidth: document.documentElement.scrollWidth,
    viewport: vw,
    horizontalOverflow: document.documentElement.scrollWidth > vw + 1,
    overflowingElements: wide,
    pageHeight: document.documentElement.scrollHeight,
    brokenImages: imgs,
    totalImages: document.images.length,
    unlabeledButtons: unlabeledBtns,
    fontsLoaded: [...new Set(fonts)],
    h1: h1 ? {
      text: h1.innerText.slice(0, 80),
      fontSize: getComputedStyle(h1).fontSize,
      font: getComputedStyle(h1).fontFamily.slice(0, 50),
    } : null,
  };
}"""


def run_playwright():
    from playwright.sync_api import sync_playwright

    report = {"ok": True, "engine": "playwright", "views": {}}
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel="chrome")
            report["browser"] = "chrome"
        except Exception:
            browser = p.chromium.launch()
            report["browser"] = "chromium"

        for name, w, h, is_mob in VIEWS:
            ctx = browser.new_context(
                viewport={"width": w, "height": h},
                device_scale_factor=1,
                is_mobile=is_mob,
                has_touch=is_mob,
            )
            page = ctx.new_page()
            console_errors = []
            failed_requests = []
            page.on(
                "console",
                lambda m: console_errors.append(m.text[:200]) if m.type == "error" else None,
            )
            page.on("pageerror", lambda e: console_errors.append(str(e)[:200]))
            page.on("requestfailed", lambda r: failed_requests.append(f"{r.url[:90]} ({r.failure})"))
            page.goto(url, wait_until="domcontentloaded", timeout=45000)
            try:
                page.wait_for_load_state("networkidle", timeout=10000)
            except Exception:
                pass
            page.wait_for_timeout(1200)
            shot_path = out / f"{name}.png"
            page.screenshot(path=str(shot_path), full_page=False)
            qa = page.evaluate(QA_JS)
            qa["consoleErrors"] = console_errors[:10]
            qa["failedRequests"] = failed_requests[:10]
            qa["screenshotPath"] = str(shot_path)
            report["views"][name] = qa
            ctx.close()
        browser.close()
    return report


try:
    import playwright  # noqa: F401

    print(json.dumps(run_playwright(), indent=2))
except Exception as exc:
    chrome = next(
        (
            c
            for c in [
                "google-chrome",
                "chromium",
                "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            ]
            if shutil.which(c) or os.path.exists(c)
        ),
        None,
    )
    if chrome:
        for name, w, h, _ in VIEWS:
            subprocess.run(
                [chrome, "--headless=new", "--hide-scrollbars", f"--window-size={w},{h}", f"--screenshot={out / (name + '.png')}", url],
                capture_output=True,
                timeout=60,
            )
        print(json.dumps({"ok": True, "engine": "headless-chrome", "note": "Screenshots captured; Playwright unavailable for DOM telemetry"}))
    else:
        print(json.dumps({"ok": False, "error": f"Playwright unavailable: {exc}"}))
        sys.exit(1)
