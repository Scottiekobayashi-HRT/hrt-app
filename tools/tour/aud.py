from kokoro_onnx import Kokoro
import numpy as np, soundfile as sf, json
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin'); SR=24000
# (text, gap after, caption pieces)
P=[("This is your dashboard.",.35),("Start with My Stuff.",.75),("Most people have cards in a drawer, points they forgot about, and a fee that surprises them every year.",.7),
("This puts it all in one place.",.55),("Your cards.",.55),("Your points and miles.",.65),("Your renewal fees.",.9),("Pause here, and do this with me.",.8),
("Tap Add a card, and put in every card you have, even the ones you don't use.",.6),("Then add about when you opened each one.",.35),("A good guess is fine.",.7),("I need this to pick your next card, so please don't skip it.",.2)]
LEAD=2.6; t=LEAD; out=[np.zeros(int(LEAD*SR),np.float32)]; T=[]
def trim(a):
    i=np.where(np.abs(a)>.012)[0]; return a[max(0,i[0]-300):i[-1]+900]
for tx,g in P:
    a,_=k.create(tx,voice='am_michael',speed=.94,lang='en-us'); a=trim(a).astype(np.float32); d=len(a)/SR
    # commas: longest quiet spots inside
    n=tx.count(','); env=np.array([np.abs(a[i:i+240]).max() for i in range(0,len(a)-240,240)]); runs=[];s=None
    for i,e in enumerate(env):
        if e<.02: s=i if s is None else s
        elif s is not None: runs.append((i-s,(s+i)/2*.01)); s=None
    cuts=sorted(x[1] for x in sorted(runs,reverse=True)[:n]); parts=[x.strip()+(',' if i<n else '') for i,x in enumerate(tx.split(','))]
    b=[0]+cuts+[d]
    if len(b)!=len(parts)+1: L=[len(x) for x in parts]; b=[0]+list(np.cumsum(L)/sum(L)*d)
    for i,x in enumerate(parts): T.append({"s":round(t+b[i],3),"e":round(t+b[i+1],3),"t":x})
    out+= [a,np.zeros(int(g*SR),np.float32)]; t+=d+g
TAIL=3.0; out.append(np.zeros(int(TAIL*SR),np.float32)); v=np.concatenate(out); v=v/np.abs(v).max()*.82
sf.write('voice.wav',v,SR); D=len(v)/SR; json.dump({"D":D,"T":T},open('t.json','w'),indent=0); print(D); [print(x) for x in T]
# soft plucked guitar (own simple pattern in G, slack-key feel)
sr=48000; N=int(D*sr); m=np.zeros((N+sr*4,2))
def pl(f,dur,br=.5):
    n=int(sr/f); rng=np.random.default_rng(int(f*7)); b=rng.uniform(-1,1,n); 
    for _ in range(3): b=(b+np.roll(b,1))/2
    L=int(dur*sr); y=np.zeros(L); buf=b.copy(); 
    q=int(np.ceil(L/n)); o=[]
    for _ in range(q): o.append(buf.copy()); buf=.997*(buf*(1-br)+np.roll(buf,1)*br)
    y=np.concatenate(o)[:L]; y*=np.minimum(1,np.arange(L)/200)*np.exp(-np.arange(L)/sr*1.1); return y/np.abs(y).max()
f=lambda n:440*2**((n-69)/12)
ch=[(43,[55,59,62,67]),(48,[55,60,64,67]),(43,[55,59,62,71]),(50,[57,62,66,69])]; pat=[0,1,2,3,2,1,3,2]; e=.33; i=0; tt=.1
while tt<D-1.4:
    bass,h=ch[(i//8)%4]; z=i%8
    if z in(0,4):
        y=pl(f(bass+(7 if z==4 else 0)),2.2,.5)*.55; p=int(tt*sr); m[p:p+len(y),0]+=y*.6; m[p:p+len(y),1]+=y*.5
    y=pl(f(h[pat[z]]+(12 if z==3 and (i//8)%2 else 0)),1.8,.35)*(.36 if z%2 else .45); p=int((tt+(.02 if z%2 else 0))*sr); pan=.35+.3*(pat[z]/3); m[p:p+len(y),0]+=y*(1-pan); m[p:p+len(y),1]+=y*pan
    tt+=e; i+=1
y=pl(f(43),3,.5)*.6; p=int(tt*sr); m[p:p+len(y)]+=y[:,None]*.5
m=m[:N]; fo=np.ones(N); fo[-int(1.2*sr):]=np.linspace(1,0,int(1.2*sr)); m=m*fo[:,None]; m/=np.abs(m).max(); sf.write('music.wav',m*.8,sr)
