from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from shutil import which
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(has_touch=True, is_mobile=True)
    errors = []
    page.set_default_timeout(3000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector('text=Offline bereit', timeout=5000)
    page.context.set_offline(True)
    page.reload()
    for w in [320, 390, 768, 820, 1024]:
        page.set_viewport_size(dict(width=w, height=844))
        for button in page.locator('nav button').all():
            button.click()
            for option in page.locator('form:visible #options option').all():
                page.select_option('#options select', label=option.inner_text())
                page.click('.primary')
                assert page.locator('output strong').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), w
    page.locator('nav button').first.click()
    page.fill('[name=R]', '0')
    page.click('.primary')
    assert 'größer' in page.inner_text('output')
    assert not errors, errors
    browser.close()
