import {yeni,kyk,kategoriler,ornek,kaynak} from './lib/veri.js'
import {zamCikar,senaryo,zamIstem,zamYanit} from './lib/zam.js'
import {hesap} from './lib/hesap.js'
import {kodla,coz} from './lib/paylas.js'
import {giderleriOku,giderEkle} from './lib/aktar.js'
import {istem,ayristir,dogrula} from './lib/claude.js'
import {rapor,tl,yuzde,baslik,satir,tablo,oranBaslik,karsila,temiz} from './lib/rapor.js'

const el=id=>document.getElementById(id)
const yaz=(id,str)=>el(id).textContent=str
const yap=(tag,str='')=>Object.assign(document.createElement(tag),{textContent:str})
const tikla=(id,fn)=>el(id).onclick=fn
const anahtar='kampus-cebim'
let s=yeni(), r, liste=[], zaman
function bildir(m) {
  yaz('durum',m)
  el('durum').hidden=false
  clearTimeout(zaman)
  zaman=setTimeout(()=>el('durum').hidden=true,5500)
}
function sakla() {
  try {
    if (el('sakla').checked) localStorage.setItem(anahtar,JSON.stringify({s,liste}))
    else localStorage.removeItem(anahtar)
  } catch { bildir('Tarayıcı depolamasına erişilemedi.') }
}
function alan(k,key,ad,tip='number',sonra) {
  const label=yap('label',ad)
  const sec=Array.isArray(tip)
  const input=yap(sec?'select':'input')
  if (sec) {
    for (const [v,t] of tip) input.add(new Option(t,v))
  } else {
    input.type=tip
    input.maxLength=100
    input.step=key==='ay'||tip==='month'?'1':'any'
  }
  input.value=k[key]??''
  input.oninput=()=>{
    k[key]=input.type==='number'?input.valueAsNumber:input.value
    if (sonra) sonra()
    guncelle()
  }
  label.append(input)
  return label
}
function kalemler(tur) {
  const gider=tur==='gider'
  el(tur).replaceChildren()
  s[tur].forEach((k,i)=>{
    const kutu=yap('div')
    kutu.className='grid kalem'
    if (k.ornek) kutu.append(yap('mark','Temsilî örnek'))
    if (gider) kutu.append(alan(k,'kategori','Kategori',kategoriler.map(x=>[x,x])))
    const tipler=[['sabit','Sabit'],['aylik','Her ay %'],['tek',gider?'Yıllık % (yenileme)':'Tek seferlik %']]
    if (gider) tipler.unshift(['genel','Genel enflasyon'])
    kutu.append(alan(k,'ad','Kalem adı','text'),alan(k,'tutar','Aylık tutar (TL)'),
      alan(k,'tip','Artış',tipler,()=>{
        delete k.oran
        delete k.zam
        if (['tek','aylik'].includes(k.tip)) k.oran=k.tip==='tek'&&gider?kaynak.ortalama:s.oran
        if (k.tip==='tek') k.zam=s.baslangic
        kalemler(tur)
      }))
    if (k.tip==='tek') kutu.append(alan(k,'zam','Artış ayı','month'))
    if (['tek','aylik'].includes(k.tip)) kutu.append(alan(k,'oran','Artış (%)'))
    const sil=yap('button','Satırı sil')
    sil.onclick=()=>{s[tur].splice(i,1);kalemler(tur);guncelle()}
    kutu.append(sil)
    el(tur).append(kutu)
  })
}
function form() {
  el('genel').replaceChildren(alan(s,'baslangic','Başlangıç','month'),alan(s,'ay','Ay sayısı'),
    alan(s,'sehir','Şehir (isteğe bağlı)','text'),alan(s,'birikim','Birikim (TL)'),alan(s,'oran','Aylık enflasyon (%)'))
  kalemler('gelir')
  kalemler('gider')
  guncelle()
}
function ekle(tur,...kalem) {
  s[tur].push(...kalem)
  kalemler(tur)
  guncelle()
}
tikla('ekle',()=>ekle('gelir',{ad:'',tutar:null,tip:'sabit'}))
tikla('kyk',()=>ekle('gelir',kyk(el('derece').value)))
tikla('harca',()=>ekle('gider',{ad:'',kategori:'Barınma',tutar:null,tip:'genel'}))
tikla('ornek',()=>ekle('gider',...ornek()))

function ciz(id,b,rows) {
  const div=yap('div'), table=yap('table')
  div.className='scroll'
  div.tabIndex=0
  for (const [i,row] of [b,...rows].entries()) {
    const tr=yap('tr')
    for (const [j,v] of row.entries()) {
      const td=yap(i?'td':'th')
      if(id==='zamSonuc') td.setAttribute('data-baslik',b[j])
      td.append(v)
      tr.append(td)
    }
    table.append(tr)
  }
  div.append(table)
  el(id).replaceChildren(div)
}
function grafik() {
  const t=r.tablo, son=t.at(-1)
  const aciklama=`Son ay ${tl(son.gelir)} gelirin başlangıç ayındaki karşılığı ${tl(son.reel)}. Alım gücü kaybı ${yuzde(r.erime)}.`
  yaz('aciklama',aciklama)
  function sekil(tag,attrs,str='') {
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for (const [a,v] of Object.entries(attrs)) node.setAttribute(a,v)
    node.textContent=str
    return node
  }
  // viewBox genişliği kutu genişliğine eşit: 320 px telefonda yazılar küçülmeden 15 px kalır.
  const W=Math.round(Math.min(560,Math.max(240,el('grafik').clientWidth||500)))
  const dar=W<440, ust=dar?50:30, H=ust+200
  const svg=sekil('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':aciklama+' Gider '+tl(son.gider)})
  const max=Math.max(1,...t.map(a=>Math.max(a.gelir,a.gider)))
  const sol=56, sag=W-14
  const x=i=>t.length===1?(sol+sag)/2:sol+(sag-sol)*i/(t.length-1)
  const etiket=(x,y,str,ek={})=>svg.append(sekil('text',{x,y,fill:'currentColor','font-size':15,...ek},str))
  for(let i=0;i<=4;i++) {
    const y=ust+18+i*38
    svg.append(sekil('path',{d:'M'+sol+' '+y+'H'+sag,stroke:'var(--cizgi)'}))
    etiket(0,y+5,Math.round(max*(4-i)/4).toLocaleString('tr-TR',{notation:'compact'}))
  }
  const seriler=[['gelir','Gelir','vurgu','none'],['reel','Reel gelir','reel','9 5'],['gider','Gider','gider','3 4']]
  seriler.forEach(([key,ad,renk,desen],j)=>{
    const stil={stroke:'var(--'+renk+')','stroke-width':3,'stroke-dasharray':desen,fill:'none'}
    const lx=dar?(j%2)*(W/2):j*165, ly=dar?14+Math.floor(j/2)*24:14
    svg.append(sekil('path',{...stil,d:'M'+(lx+2)+' '+ly+'h30'}))
    etiket(lx+38,ly+6,ad)
    const points=t.map((a,i)=>[x(i),ust+170-152*a[key]/max])
    svg.append(sekil('polyline',{...stil,points:points.join(' ')}))
    for(const [cx,cy] of points) svg.append(sekil('circle',{cx,cy,r:3,fill:stil.stroke}))
  })
  // Ay etiketleri en az 30 birim aralıkla: dar ekranda ara aylar atlanır, ilk ve son ay hep görünür.
  const adim=t.length>1?Math.ceil(30/((sag-sol)/(t.length-1))):1
  t.forEach((a,i)=>{ const sonI=t.length-1; if(i===sonI||(i%adim===0&&sonI-i>=adim)) etiket(x(i),H-6,a.ay.slice(5),{'text-anchor':i===0?'start':i===sonI?'end':'middle'}) })
  el('grafik').replaceChildren(svg)
}
function guncelle() {
  yaz('yorum','')
  yaz('baski','')
  try { r=hesap(s); yaz('hata','') }
  catch(e) { r=null; yaz('hata',e.message) }
  el('sonuclar').hidden=!r
  el('kaydet').disabled=!r||liste.length>=4
  el('claude').disabled=el('incele').disabled=!r
  if (!r) return
  yaz('donem',[s.sehir,s.baslangic+' – '+r.tablo.at(-1).ay].filter(Boolean).join(' · '))
  yaz('bakiye',tl(Math.abs(r.son))+(r.son<0?' açık':r.son?' fazla':' · dengede'))
  yaz('bilgi','İlk açık ayı '+(r.ilk??'yok')+' · Aylık ek gelir ihtiyacı '+tl(r.ek))
  grafik()
  ciz('aylar',baslik,r.tablo.map(satir))
  el('oranlar').hidden=!r.karsilama.length
  ciz('oranTablo',oranBaslik,r.karsilama.map(karsila))
  yaz('baski',rapor(s,r))
  if (el('sakla').checked) sakla()
}
const b=['Senaryo','Son bakiye','Erime']
const rows=()=>liste.map(({ad,s})=>{const h=hesap(s);return [ad,tl(h.son),yuzde(h.erime)]})
const md=()=>tablo(b,rows().map(row=>row.map(temiz)))
function karsilastir() {
  el('karsila').disabled=!liste.length
  el('kaydet').disabled=!r||liste.length>=4
  yaz('adet',liste.length+' / 4 senaryo')
  ciz('liste',[...b,'İşlem'],rows().map((row,i)=>{
    const sil=yap('button','Sil')
    sil.onclick=()=>{liste.splice(i,1);karsilastir();if(el('sakla').checked) sakla()}
    return [...row,sil]
  }))
}
tikla('kaydet',()=>{
  const ad=el('ad').value.trim()
  if(!ad) return bildir('Senaryo adı gir.')
  liste.push({ad,s:structuredClone(s)})
  el('ad').value=''
  karsilastir()
  if (el('sakla').checked) sakla()
})
async function kopyala(str) {
  try { await navigator.clipboard.writeText(str); bildir('Kopyalandı.') }
  catch { el('yedek').value=str; document.querySelector('dialog').showModal(); el('yedek').select() }
}
tikla('kapat',()=>document.querySelector('dialog').close())
tikla('kopya',()=>kopyala(rapor(s,r)))
tikla('karsila',()=>kopyala(md()))
tikla('yaz',()=>window.print())
tikla('indir',()=>{
  const a=yap('a')
  a.href=URL.createObjectURL(new Blob([rapor(s,r)],{type:'text/markdown;charset=utf-8'}))
  a.download='donem-ozeti.md'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
})
tikla('paylas',()=>{
  try { kopyala(location.href.split('#')[0]+'#?butce='+kodla(s)) }
  catch(e) { bildir(e.message) }
})
tikla('claude',()=>{
  const temsilci=el('talep').checked
  kopyala(istem({butce:rapor(s,r),karsilastirma:temsilci?md():undefined},temsilci))
  window.open('https://claude.ai/new','_blank','noopener,noreferrer')
})
tikla('incele',()=>{
  try {
    const a=ayristir(el('yanit').value)
    const str=[a.ozet,...a.oneriler.map(o=>o.baslik+' — '+o.aciklama),a.talep_metni].join('\n')
    const hatalar=dogrula(str,s,r).filter(v=>!el('talep').checked||!liste.some(x=>!dogrula(v,x.s,hesap(x.s)).length))
    yaz('yorum',[str,'Atlanan öneri sayısı '+a.atlanan,...hatalar.map(v=>v+' doğrulanamadı')].join('\n'))
  } catch(e) { yaz('yorum',e.message) }
})
el('sakla').onchange=sakla
tikla('sil',()=>{
  el('sakla').checked=el('talep').checked=false
  sakla()
  for(const id of ['yanit','yedek','ad','haber']) el(id).value=''
  el('haber').oninput()
  history.replaceState(null,'',location.pathname)
  s=yeni()
  liste=[]
  form()
  karsilastir()
})
function yukle() {
  if (location.hash.startsWith('#?gider=')) {
    try {
      const kalemler=giderleriOku(location.hash)
      const notlar=[]
      for (const kalem of kalemler) {
        const {guncellendi,...yeniS}=giderEkle(s,kalem)
        s=yeniS
        notlar.push(kalem.ad+(guncellendi?' güncellendi: ':' eklendi: ')+tl(kalem.tutar)+' / ay.')
      }
      history.replaceState(null,'',location.pathname)
      form()
      sakla()
      bildir(notlar.join(' ')+' Diğer kalemlerin korundu.')
    } catch(e) { bildir(e.message) }
    return
  }
  if (!location.hash.startsWith('#?butce=')) return
  try {
    s=coz(location.hash.slice(8))
    el('sakla').checked=false
    history.replaceState(null,'',location.pathname)
    form()
  } catch(e) { bildir(e.message) }
}
yaz('kaynak','Aylık '+yuzde(kaynak.aylik)+' · Yıllık '+yuzde(kaynak.yillik)+' · 12 aylık ortalama '+yuzde(kaynak.ortalama))
try {
  const veri=JSON.parse(localStorage.getItem(anahtar))
  if(veri) {
    hesap(veri.s)
    veri.liste.forEach(x=>hesap(x.s))
    s=veri.s
    liste=veri.liste.slice(0,4)
    el('sakla').checked=true
  }
} catch { bildir('Kayıt açılamadı.') }
form()
karsilastir()
yukle()
window.addEventListener('hashchange',yukle)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>bildir('Çevrimdışı kullanım etkinleştirilemedi.'))
let sonGenislik=0
window.addEventListener('resize',()=>{
  const w=el('grafik').clientWidth
  if(r&&Math.abs(w-sonGenislik)>20){ sonGenislik=w; grafik() }
})

function uygula(b) {
  try {
    const {uyari,...butce}=senaryo(s,b)
    const k=butce.gelir.find((k,i)=>k!==s.gelir[i])
    s=butce
    form()
    const ay=new Date(k.zam+'-01T00:00:00').toLocaleDateString('tr-TR',{month:'long',year:'numeric'})
    bildir(`KYK satırına ${ay}'den itibaren %${k.oran.toLocaleString('tr-TR')} tek seferlik artış uygulandı. Bu bir senaryodur. ${uyari}`)
  } catch(e) { bildir(e.message) }
}
function zamTablo(claude) {
  const {bulgular}=zamCikar(el('haber').value)
  if(claude) bulgular.push(...claude.bulgular)
  const mesaj=bulgular.length?bulgular.length+' bulgu bulundu.':'KYK ile ilgili tutar veya zam oranı bulunamadı. Burs ya da kredi bilgisini içeren bölümü de ekle.'
  yaz('zamDurum',mesaj+(claude?' Claude yanıtında atlanan öğe sayısı '+claude.atlanan+'.':''))
  if(!bulgular.length) return el('zamSonuc').replaceChildren()
  const para=n=>n==null?'—':tl(n)
  ciz('zamSonuc',['Düzey','Eski','Yeni','Oran','Durum','Kanıt',''],bulgular.map(b=>{
    const durum=yap('div'), kesin=b.durum==='resmi'
    durum.append(yap('mark',kesin?'Resmî görünüyor':'Kesinleşmedi (tahmin/hesaplama)'))
    if(!kesin) durum.append(yap('div','Haber bir hesaplama/tahmin içeriyor; resmî duyuruyu bekle.'))
    const dugme=yap('button','Senaryo olarak uygula')
    dugme.onclick=()=>uygula(b)
    return [b.duzey??'Belirtilmedi',para(b.eski),para(b.yeni),yuzde(b.oran),durum,(b.kaynak?'Claude · ':'')+b.kanit,dugme]
  }))
}
el('haber').oninput=()=>{
  el('zamJson').value=''
  yaz('zamDurum','')
  el('zamSonuc').replaceChildren()
}
function zamIslem(id,fn) {
  tikla(id,()=>{
    try { fn(el('haber').value) }
    catch(e) { yaz('zamDurum',e.message) }
  })
}
zamIslem('zamIncele',()=>zamTablo())
zamIslem('zamDogrula',metin=>zamTablo(zamYanit(metin,el('zamJson').value)))
zamIslem('zamClaude',metin=>{
  kopyala(zamIstem(metin))
  window.open('https://claude.ai/new','_blank','noopener,noreferrer')
})
