import os
d=os.path.dirname(os.path.abspath(__file__))+'/'
src=''.join(open(d+'src/'+f).read()+'\n' for f in ['engine.js','brain.js','neuron.js','body.js','brainscene.js','scenes2.js','sims2d.js','stickers.js','deck.js'])
t=open(d+'template.html').read().replace('{{SCRIPT}}',src)
os.makedirs(d+'out/img',exist_ok=True)
open(d+'out/index.html','w').write(t)
import shutil; shutil.copy(d+'img/cortex.jpg',d+'out/img/cortex.jpg')
print(len(t))
