from pathlib import Path
import base64,re
root=Path(__file__).resolve().parent
def compose(*,external_fonts=False):
 css=(root/'controls.css').read_text()+(root/'extended.css').read_text()+(root/'ribbon.css').read_text()+'\n/* Offline type */'+''.join(p.read_text() for p in sorted((root.parents[1]/'console').glob('type-*.css')))
 faces=(root/'fonts.css').read_text()
 if not external_fonts:
  # Standalone HTML has no adjacent files. Include both the fonts and their notices.
  folder=root.parents[1]/'console'/'fonts'
  for path in sorted(folder.glob('*.woff2')):
   notice=(folder/(path.stem+'-OFL.txt')).read_text()
   faces+='\n/* '+notice+' */'
   faces=faces.replace('./fonts/'+path.name,'data:font/woff2;base64,'+base64.b64encode(path.read_bytes()).decode())
 css+='\n'+faces
 def embed(match):
  return 'data:image/webp;base64,'+base64.b64encode((root/match[1]).read_bytes()).decode()
 body=re.sub(r'\{\{(art\d+\.webp)\}\}',embed,(root/'template.html').read_text())
 script=re.sub(r'/\* Include ([a-z]+\.js) \*/',lambda match:(root/match[1]).read_text(),(root/'editor.js').read_text())
 parser=(root.parents[1]/'console'/'ppt'/'engine-0.8.0.js').read_text()
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>活动运营控台 · 流程编排与放映</title>\n<style>'+css+'</style></head><body>'+body+'<script>'+parser+'</script><script>'+script+'</script></body></html>'
