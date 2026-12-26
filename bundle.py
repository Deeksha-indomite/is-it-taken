"""Build a portable HTML version with the font, illustration and logic embedded."""
from base64 import b64encode
from pathlib import Path

base = Path(__file__).resolve().parent
def read(name):
    return (base / name).read_text(encoding='utf8')
def data(name, mime):
    return 'data:' + mime + ';base64,' + b64encode((base / name).read_bytes()).decode('ascii')

page = read('index.html')
css = read('styles.css').replace("dm-sans.woff2",data('dm-sans.woff2','font/woff2'))
page = page.replace('<link rel="stylesheet" href="styles.css">','<style>\n' + css + '\n</style>\n<!--\n' + read("OFL.txt") + '\n-->')
rush = read('rush.css').replace('peaks.svg',data('peaks.svg','image/svg+xml'))
page = page.replace('<link rel="stylesheet" href="rush.css">', '<style>\n' + rush + '\n</style>')
page = page.replace('src="detective.svg"','src="'+data('detective.svg','image/svg+xml')+'"')
for name in ('check.js','example.js','plans.js','rewards.js','medals.js','rush.js','ui.js'):
    page = page.replace(f'<script src="{name}"></script>', '<script>\n' + read(name).replace('</script', '<\\/script') + '\n</script>')
(base/'Is-It-Taken.html').write_text(page, encoding='utf8')
