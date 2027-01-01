import sys,subprocess,json,os
from playwright.sync_api import sync_playwright
D=json.load(open('t.json'))['D']; N=round(D*30)
def page(p):
    b=p.chromium.launch(args=['--allow-file-access-from-files']); g=b.new_page(viewport={'width':1920,'height':1080}); g.on('pageerror',lambda e:print('ERR',e)); g.goto('http://localhost:8799/v.html'); g.evaluate('init()'); return b,g
if sys.argv[1]=='s':
    from PIL import Image
    ts=[float(x) for x in sys.argv[2:]]; ims=[]
    with sync_playwright() as p:
        b,g=page(p)
        for t in ts: g.evaluate(f'render({t})'); g.screenshot(path='x.png'); ims.append(Image.open('x.png').convert('RGB').resize((960,540)))
    c=Image.new('RGB',(960*3+20,(len(ims)+2)//3*550))
    for i,m in enumerate(ims): c.paste(m,(i%3*970,i//3*550))
    c.save('sheet.png')
else:
    k,n=int(sys.argv[2]),int(sys.argv[3]); a,z=N*k//n,N*(k+1)//n; f=f'part{k}.tmp.mp4'
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-r','30',f],stdin=subprocess.PIPE)
    with sync_playwright() as p:
        b,g=page(p)
        for i in range(a,z): g.evaluate(f'render({i/30})'); ff.stdin.write(g.screenshot(type='jpeg',quality=92))
    ff.stdin.close(); assert ff.wait()==0; os.rename(f,f'part{k}.mp4'); print('part',k,z-a)
