from pathlib import Path
import base64,re
root=Path(__file__).resolve().parent
def compose():
 css=(root/'controls.css').read_text()+(root/'extended.css').read_text()+(root/'ribbon.css').read_text()+'\n/* Offline type */'+''.join(p.read_text() for p in sorted((root.parents[1]/'console').glob('type-*.css')))
 def embed(match):
  return 'data:image/webp;base64,'+base64.b64encode((root/match[1]).read_bytes()).decode()
 body=re.sub(r'\{\{(art\d+\.webp)\}\}',embed,(root/'template.html').read_text())
 script=re.sub(r'/\* Include ([a-z]+\.js) \*/',lambda match:(root/match[1]).read_text(),(root/'editor.js').read_text())
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>活动运营控台 · 流程编排与放映</title>\n<style>'+css+'</style></head><body>'+body+'<script>'+script+'</script></body></html>'
