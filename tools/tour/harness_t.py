import json,datetime
from playwright.sync_api import sync_playwright
b=open('/tmp/t/b.json').read()
def ds(m,n): 
    return [{"date":(datetime.date(2026,12,28)+datetime.timedelta(i)).isoformat(),"miles":m,"nonstop":True} for i in range(n)]
feed=json.dumps({"window_days":30,"economy":[{"origin":"HNL","dest":d,"city":c,"dates":ds(m,n)} for d,c,m,n in [("HND","Tokyo-Haneda",25000,9),("KIX","Osaka",30000,5),("LAS","Las Vegas",17500,12),("SEA","Seattle",15000,14),("JFK","New York",20000,6),("ANC","Anchorage",15000,4),("SYD","Sydney",40000,3)]],"premium_teasers":[]})
def rt(r):
    u=r.request.url
    if 'localhost' in u: return r.continue_()
    if 'marketing_deals' in u: return r.fulfill(body=feed,content_type='application/json',headers={'access-control-allow-origin':'*'})
    if 'bonuses.json' in u: return r.fulfill(body=b,content_type='application/json',headers={'access-control-allow-origin':'*'})
    return r.abort()
with sync_playwright() as p:
    br=p.chromium.launch()
    pg=br.new_page(viewport={'width':1600,'height':950}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.route('**/*',rt)
    def load(l='free'):
        pg.goto('about:blank'); pg.goto(f'http://localhost:8766/#go=home&as={l}'); pg.wait_for_selector('.sw-t'); pg.wait_for_timeout(1800)
    load(); pg.screenshot(path='/tmp/t/full.png')
    a=pg.evaluate('__sidewall.y'); pg.wait_for_timeout(2000); c=pg.evaluate('__sidewall.y'); print('1x px/s',(c-a)/2)
    pg.click('[data-c=speed]'); pg.mouse.move(300,300); a=pg.evaluate('__sidewall.y'); pg.wait_for_timeout(2000); print('2x',(pg.evaluate('__sidewall.y')-a)/2, pg.inner_text('[data-c=speed]'))
    pg.click('[data-c=play]'); pg.wait_for_timeout(300); y0=pg.evaluate('__sidewall.y')
    for w in ['down','down','up','up','up','up']:
        pg.click(f'[data-c={w}]'); pg.wait_for_timeout(600); print(w,round(pg.evaluate('__sidewall.y')),end=' ')
    print('H',pg.evaluate('__sidewall.H'))
    # wrap + drag
    bx=pg.locator('.sw-win').bounding_box(); y=pg.evaluate('__sidewall.y'); h0=pg.evaluate('location.hash')
    pg.mouse.move(bx['x']+100,bx['y']+300); pg.mouse.down(); pg.mouse.move(bx['x']+100,bx['y']+180,steps=5); pg.mouse.up(); pg.wait_for_timeout(200)
    print('drag',round(pg.evaluate('__sidewall.y')-y), h0==pg.evaluate('location.hash'))
    # whole set strip
    pg.wait_for_timeout(9000)
    pg.evaluate("""()=>{const s=document.querySelector('.sw-set').cloneNode(true);const d=document.createElement('div');d.className='sw';d.id='strip';d.style.cssText='position:absolute;left:0;top:0;z-index:9999;background:#1b2430;padding:16px;width:1300px;display:block';s.style.cssText='columns:4;column-gap:14px';s.querySelectorAll('.sw-t').forEach(t=>t.style.breakInside='avoid');d.appendChild(s);document.body.appendChild(d)}""")
    pg.wait_for_timeout(1500); pg.locator('#strip').screenshot(path='/tmp/t/strip.png')
    # links
    for go in ['calendar','wayfinder','coach','bonuses','strengths','redeem']:
        load('free' ); pg.click('[data-c=play]')
        pg.evaluate("g=>document.querySelector('.sw-t[data-go='+g+']').click()",go); pg.wait_for_timeout(1800)
        print(go, pg.evaluate("""()=>{const v=[...document.querySelectorAll('main h1,main h2,main section[aria-label]')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.top>-20&&r.top<500}).map(e=>e.getAttribute('aria-label')||e.innerText);return v.slice(0,4)}"""))
    for l in ['pro','procal','proplus']:
        load(l); print(l,pg.evaluate("[...document.querySelectorAll('.sw-set:first-child .sw-navy .sw-f,.sw-set:first-child .sw-teal .sw-f')].map(e=>e.innerText.replace(/\\n/g,' | '))")); pg.screenshot(path=f'/tmp/t/{l}.png')
    load('pro'); pg.evaluate("location.hash='page=wayfinder'"); pg.wait_for_timeout(1000)
    print('choose',pg.locator('a',has_text='Choose').count()); pg.locator('a',has_text='Choose').first.click(); pg.wait_for_timeout(300); print(pg.locator('a',has_text='Coming soon').count())
    pg.set_viewport_size({'width':390,'height':844}); load(); pg.locator('#sideWall').scroll_into_view_if_needed(); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/t/m.png'); print('overflow',pg.evaluate('document.documentElement.scrollWidth'))
    pg.route('**/marketing_deals*',lambda r:r.abort()); pg.set_viewport_size({'width':1280,'height':760}); load(); pg.screenshot(path='/tmp/t/nofeed.png')
    print('errs',errs)
