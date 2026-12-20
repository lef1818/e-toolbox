from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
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
    assert page.get_by_role('button',name='Schaltungen',exact=False).count()==0
    page.get_by_role('button', name='Leitungen', exact=False).click()
    form = page.locator('.cable-form')
    def select(field, value):
        form.locator(f'[name={field}]').select_option(value)
    def fill(field, value):
        form.locator(f'[name={field}]').fill(value)
    def check(field):
        form.locator(f'[name={field}]').check()
    def submit():
        form.get_by_role('button', name='Strombelastbarkeit berechnen').click()
    select('type','NYY-O')
    select('cores','1')
    select('section','300')
    select('id','010083')
    assert form.get_by_role('link', name='Faber-Artikel öffnen').get_attribute('href').endswith('/010083.html')
    assert '557 A' in form.locator('.source-card').inner_text()
    select('count','2')
    assert '2 × 300 mm² = 600 mm²' in form.locator('.cable-sketch').inner_text()
    fill('kH','0,8')
    fill('factorNote','Testwert, kein Bemessungswert')
    check('equal')
    check('confirm')
    submit()
    assert '891,2 A je Phase' in form.locator('output').inner_text()
    report=page.locator('.cable-report')
    report.get_by_text('Projektdaten ergänzen (optional)').click()
    report.locator('[name=title]').fill('Offline-Muster')
    report.locator('[name=required]').fill('890')
    report.get_by_role('button',name='Vorschau anzeigen').click()
    assert 'Rechnerisch erreicht' in report.locator('#word-preview').inner_text()
    for w in [320,390,820]:
        page.set_viewport_size(dict(width=w,height=844))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), w
    with page.expect_download() as downloaded:
        report.get_by_role('button',name='Word herunterladen (.docx)').click()
    with ZipFile(downloaded.value.path()) as archive:
        assert archive.testzip() is None
        doc=archive.read('word/document.xml').decode()
        assert 'Offline-Muster' in doc and '891,2 A' in doc and 'Offen' in doc

    form.get_by_role('button',name='Berechneten Abschnitt merken').click()
    select('method','tray')
    assert report.get_by_role('button',name='Word herunterladen (.docx)').is_disabled()
    assert 'Kein Faber-Grundwert' in form.locator('fieldset:not(.cable-route) .cable-help').inner_text()
    form.get_by_role('button',name='Ungeprüften Abschnitt merken').click()
    assert 'Kein Streckenwert' in form.locator('.segments').inner_text()
    form.get_by_role('button',name='Entfernen').last.click()
    select('basis','manual')
    fill('temperature','40')
    fill('base','400')
    fill('baseNote','Testbeleg Kabelrinne')
    fill('kT','0,9')
    fill('kH','0,8')
    check('equal')
    check('confirm')
    submit()
    assert '576 A je Phase' in form.locator('output').inner_text()
    form.get_by_role('button',name='Berechneten Abschnitt merken').click()
    assert 'Maßgeblich: Abschnitt 3: Auf Kabelrinne · 576 A' in form.locator('.segments').inner_text()
    select('level','ms')
    select('type','N2XS2Y')
    select('voltage','12/20 kV')
    select('section','300')
    select('id','011377')
    assert '724 A' in form.locator('.source-card').inner_text()
    assert not page.locator('#cable-panel').is_hidden()
    page.locator('nav button').first.click()
    assert page.locator('#cable-panel').is_hidden()

    page.fill('[name=R]', '0')
    page.click('.primary')
    assert 'größer' in page.inner_text('section > form > output')
    assert not errors, errors
    browser.close()
