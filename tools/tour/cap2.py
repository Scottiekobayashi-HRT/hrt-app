s=open('cap.py').read(); s=s[:s.index("with sync_playwright() as p:")]
s+='''
HIDE="""()=>{document.querySelectorAll('*').forEach(e=>{if(e.children.length===0&&/^Test login$/.test((e.textContent||'').trim())){let x=e;while(x.parentElement&&x.parentElement.getBoundingClientRect().height<140)x=x.parentElement;x.style.visibility='hidden'} if(e.children.length===0&&/^Sample wallet for the preview/.test((e.textContent||'').trim()))e.style.visibility='hidden'})}"""
CSS="""#hrtW2 [data-custom],#hrtW2 [role=status]{display:none!important}
#hrtW2 section[aria-label="My Cards"] div:nth-child(1)>[data-act=hOpen]>span:first-child{background:linear-gradient(135deg,#f5c75a,#d97040)!important}
#hrtW2 section[aria-label="My Cards"] div:nth-child(2)>[data-act=hOpen]>span:first-child{background:linear-gradient(135deg,#3f7f86,#1f4d55)!important}
#hrtW2 section[aria-label="My Cards"] div:nth-child(3)>[data-act=hOpen]>span:first-child{background:linear-gradient(135deg,#6a4a7c,#3f2b4d)!important}
#hrtW2 section[aria-label="My Cards"] div:nth-child(4)>[data-act=hOpen]>span:first-child{background:linear-gradient(135deg,#4d6f4f,#2c4631)!important}
#hrtW2 section[aria-label="My Cards"] div:nth-child(5)>[data-act=hOpen]>span:first-child{background:linear-gradient(135deg,#c9553f,#8a3020)!important}"""
import json
with sync_playwright() as p:
    br=p.chromium.launch(); er=[]; R={}
    pg=br.new_page(viewport={'width':1720,'height':968},device_scale_factor=2); pg.on('pageerror',lambda e:er.append(str(e))); pg.route('**/*',rt2)
    pg.goto('http://localhost:8766/#go=home&as=free'); pg.wait_for_timeout(2500); pg.evaluate(HIDE); pg.screenshot(path='cap/home.jpg',quality=95,type='jpeg')
    pg.evaluate("()=>window.HRT_MYNEXT_GO.cards()"); pg.wait_for_timeout(2500); pg.add_style_tag(content=CSS); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(500); pg.evaluate(HIDE); pg.screenshot(path='cap/stuff.jpg',quality=95,type='jpeg')
    pg.close(); pg=br.new_page(viewport={'width':1720,'height':1200},device_scale_factor=3); pg.route('**/*',rt2)
    pg.goto('http://localhost:8766/#go=home&as=free'); pg.wait_for_timeout(2000); pg.evaluate("()=>window.HRT_MYNEXT_GO.cards()"); pg.wait_for_timeout(2500); pg.add_style_tag(content=CSS+'#hrtW2 section{box-shadow:none!important}')
    R['rows']=pg.evaluate("()=>{const s=document.querySelector('section[aria-label=\\"My Cards\\"]'),r=s.getBoundingClientRect();return [r.width,r.height,...[...s.querySelectorAll('[data-act=hOpen]')].map(b=>{const q=b.getBoundingClientRect(),c=b.firstElementChild.getBoundingClientRect();return [q.x-r.x,q.y-r.y,q.width,q.height,c.x-r.x,c.y-r.y,c.width,c.height]})]}")
    for a,n in (("My Cards","cards4"),("My Points and Miles","points"),("My Renewal Fees","fees")):
        l=pg.locator(f'section[aria-label="{a}"]'); l.screenshot(path=f'cap/{n}.png',omit_background=True); R[n]=l.bounding_box()
    pg.close(); pg=br.new_page(viewport={'width':400,'height':1500},device_scale_factor=3,is_mobile=True,has_touch=True); pg.on('pageerror',lambda e:er.append(str(e))); pg.route('**/*',rt2)
    pg.goto('http://localhost:8766/#go=home&as=free'); pg.wait_for_timeout(2000); pg.evaluate("()=>window.HRT_MYNEXT_GO.cards()"); pg.wait_for_timeout(2500)
    pg.add_style_tag(content=CSS+'#hrtW2 section{box-shadow:none!important}')
    pg.evaluate("()=>document.querySelectorAll('*').forEach(e=>{if(/fixed|sticky/.test(getComputedStyle(e).position))e.style.display='none'})")
    s=pg.locator('section[aria-label="My Cards"]'); s.screenshot(path='cap/m0.png'); R['m0']=s.bounding_box()
    b=lambda sel:pg.evaluate("(q)=>{const s=document.querySelector('section[aria-label=\\"My Cards\\"]').getBoundingClientRect(),r=document.querySelector('section[aria-label=\\"My Cards\\"] '+q).getBoundingClientRect();return [r.x-s.x,r.y-s.y,r.width,r.height]}",sel)
    R['add']=b('[data-act=add]'); s.get_by_role('button',name='Add a card').click(); pg.wait_for_timeout(500); s.screenshot(path='cap/f0.png'); R['f0']=s.bounding_box()
    R['fc']=b('[data-f=card]'); R['fo']=b('[data-f=opened]'); R['fs']=b('[data-act=addSave]')
    nm='Store Card'
    for i in range(1,len(nm)+1): pg.fill('section[aria-label="My Cards"] [data-f=card]',nm[:i]); pg.wait_for_timeout(60); s.screenshot(path=f'cap/f{i}.png')
    pg.fill('section[aria-label="My Cards"] [data-f=opened]','2019-03'); pg.evaluate("document.activeElement.blur()"); pg.wait_for_timeout(100); s.screenshot(path='cap/f11.png')
    s.get_by_role('button',name='Save card').click(); pg.wait_for_timeout(1500); s.screenshot(path='cap/m1.png'); R['m1']=s.bounding_box()
    json.dump(R,open('r.json','w')); print(json.dumps(R)); print(er)
'''
exec(s)
