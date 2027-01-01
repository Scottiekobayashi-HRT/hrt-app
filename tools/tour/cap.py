import re,json
exec(open('/tmp/t/t.py').read().split('with sync_playwright')[0])
src=open('/home/claude/hrt-app/hrt-app/assets/wallet2.js').read()
i=src.index('    return { cards: [\n      { id: "s1"'); j=src.index('    ], profile: { spend',i)
new='''    var CC = function (id, nm, fee, op0, st, plan) { return { id: id, cardId: "custom", custom: { name: nm, issuer: "Bank", fee: fee }, opened: op0, status: st, plan: plan }; };
    return { cards: [ CC("s1","Travel Card",95,(t.y-1)+"-02-22","keep"), CC("s2","Airline Card",95,(t.y-2)+"-05-14","keep"), CC("s3","Hotel Card",250,(t.y-2)+"-09-08","downgrade"), CC("s4","Cash Back Card",0,(t.y-4)+"-05") ], points: [
      { id:"p1", program: "other", name:"Airline miles", balance: 132000, asOf: iso(addDays(t, -6)) }, { id:"p2", program: "other", name:"Bank points", balance: 84200, asOf: iso(addDays(t, -6)) }, { id:"p3", program: "other", name:"Hotel points", balance: 61500, asOf: iso(addDays(t, -6)) }
'''
src=src[:i]+new+src[j:]
def rt2(r):
    if 'wallet2.js' in r.request.url: return r.fulfill(body=src,content_type='application/javascript')
    return rt(r)
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1720,'height':968},device_scale_factor=2); er=[]
    pg.on('pageerror',lambda e:er.append(str(e))); pg.route('**/*',rt2)
    pg.goto('http://localhost:8766/#go=home&as=free'); pg.wait_for_timeout(2500); pg.screenshot(path='cap/home.png')
    pg.evaluate("()=>window.HRT_MYNEXT_GO.cards()"); pg.wait_for_timeout(2500)
    pg.add_style_tag(content='''#hrtW2 [data-custom]{display:none!important} #hrtW2 section{box-shadow:none!important}''')
    print(pg.evaluate("()=>[...document.querySelectorAll('#hrtW2 section[aria-label]')].map(x=>[x.getAttribute('aria-label'),JSON.stringify(x.getBoundingClientRect())])"))
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(500); pg.screenshot(path='cap/stuff.png')
    for a,n in (("My Cards","cards4"),("My Points and Miles","points"),("My Renewal Fees","fees")): pg.locator(f'section[aria-label="{a}"]').screenshot(path=f'cap/{n}.png')
    s=pg.locator('section[aria-label="My Cards"]'); s.get_by_role('button',name='Add a card').click(); pg.wait_for_timeout(400); s.screenshot(path='cap/form0.png')
    print(er)
