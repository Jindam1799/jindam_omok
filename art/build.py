# 그림 굽기: python3 art/build.py [이름...]  (SVG → 색연필 질감 → img/*.webp). 로고를 다시 구울 때만 fonts/src 에 Jua, ZCOOL KuaiLe ttf 필요
import sys,base64,io,re,os
from playwright.sync_api import sync_playwright
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(H,'../img')
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
fonts={'Jua':os.path.join(H,'../fonts/src/Jua-Regular.ttf'),'ZCOOL':os.path.join(H,'../fonts/src/ZCOOLKuaiLe-Regular.ttf')}
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); g.set_content('<body></body>')
    g.on('pageerror',lambda e:print('ERR',e))
    g.add_script_tag(path=H+'/pencil.js'); g.add_script_tag(path=H+'/art.js')
    names=sys.argv[1:] or g.evaluate('Object.keys(ART).concat("hatch")')
    for n in names:
        if n=='hatch':
            u=g.evaluate("PC.hatch().toDataURL()"); q=30
        else:
            s=g.evaluate('k=>svgOf(k)',n); q=g.evaluate('k=>ART[k].q||86',n)
            if n=='logo': s=s.replace('<defs>','<defs><style>'+''.join(f'@font-face{{font-family:{k};src:url(data:font/ttf;base64,{b64(v)})}}' for k,v in fonts.items())+'</style>')
            u=g.evaluate("""async([k,s])=>{const a=ART[k],v=a.vb.split(' ').map(Number),w=a.w,h=Math.round(w*v[3]/v[2]);const im=new Image();s=s.replace('<svg ',`<svg width="${w}" height="${h}" `);im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await im.decode();await new Promise(r=>setTimeout(r,k=='logo'?400:0));const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);
             const big=w>=1000;PC.bake(c,a.tile?{wob:0,line:.45,k:1.6,st:1.15}:{r:w>=400?2:1,wob:k=='board'?.7:k=='logo'?.8:big?1.2:.7,line:k=='board'?.5:.72,k:1.55,st:1.25});return c.toDataURL()}""",[n,s])
        im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))); im.save(f'{O}/{n}.webp',quality=q,method=6)
        print(n,im.size,os.path.getsize(f'{O}/{n}.webp')//1024,'KB')
