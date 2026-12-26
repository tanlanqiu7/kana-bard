# 產生 assets/voice（需要 pip install pyopenjtalk 與 ffmpeg；在專案根目錄執行）
import pyopenjtalk, numpy as np, subprocess, wave, sys
K=dict(a='あ',i='い',u='う',e='え',o='お',ka='か',ki='き',ku='く',ke='け',ko='こ')
N=dict(a='小豆洗い',i='一反木綿',u='海坊主',e='煙々羅',o='鬼',ka='河童',ki='狐',ku='鞍馬天狗',ke='毛羽毛現',ko='木霊')
R=dict(a='あずきあらい',i='いったんもめん',u='うみぼうず',e='えんえんら',o='おに',ka='かっぱ',ki='きつね',ku='くらまてんぐ',ke='けうけげん',ko='こだま')
def out(name,text,speed):
    x,sr=pyopenjtalk.tts(text,speed=speed)
    x=x/np.abs(x).max()*0.89*32767
    idx=np.where(np.abs(x)>400)[0]; x=x[max(0,idx[0]-int(.03*sr)):idx[-1]+int(.08*sr)]
    w=wave.open(f'assets/voice/{name}.wav','wb'); w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(x.astype('<i2').tobytes());w.close()
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'assets/voice/{name}.wav','-ar','44100','-b:a','64k',f'assets/voice/{name}.mp3'],check=True)
    print(name,text,pyopenjtalk.g2p(text),sr,round(len(x)/sr,2))
for k in K:
    if k not in ('o','ki'): out('n_'+k,R[k],0.85)  # 假名、鬼、狐用真人錄音，見 tools/recordings.mjs
    print('  kanji reading', pyopenjtalk.g2p(N[k],kana=True))
