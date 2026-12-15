#!/usr/bin/env python3
"""src/ altındaki parçaları tek dosyalık index.html olarak birleştirir.
Kullanım:  python3 build.py
Tek dosya çıktısı telefonda / çevrimdışı (file://) çalışması için gereklidir."""
from pathlib import Path
R = Path(__file__).parent
rd = lambda p: (R / p).read_text(encoding='utf-8')
parts = [
    rd('src/shell/head.html'), '\n',
    '<script id="iha-core">\n', rd('src/core/iha-core.js'), '\n</script>\n',
    '<template id="tpl-v2">\n', rd('src/apps/tasarim.html'), '\n</template>\n',
    '<template id="tpl-gemini">\n', rd('src/apps/montaj.html'), '\n</template>\n',
    '<template id="tpl-render">\n', rd('src/apps/render.html'), '\n</template>\n',
    '<script>\n', rd('src/shell/bridge.js'), '\n</script>\n</body>\n</html>',
]
out = ''.join(parts)
(R / 'index.html').write_text(out, encoding='utf-8', newline='')
print(f'index.html yazıldı ({len(out)/1024:.0f} KB)')
