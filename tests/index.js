import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {yeni,ornek} from '../docs/lib/veri.js'
import {hesap} from '../docs/lib/hesap.js'
import {kodla,coz} from '../docs/lib/paylas.js'
import {ayristir,dogrula,istem} from '../docs/lib/claude.js'
import {rapor} from '../docs/lib/rapor.js'
import {giderOku,giderleriOku,giderEkle} from '../docs/lib/aktar.js'

test('başka araçtan gider aktarma: ekle, aynı adı güncelle, geçersizi reddet',()=>{
  const h='#?gider=1&'+new URLSearchParams({ad:'Öğrenci Mutfağı planı',tutar:'3214.6',kategori:'Gıda'})
  const k=giderOku(h)
  assert.deepEqual(k,{ad:'Öğrenci Mutfağı planı',tutar:3215,kategori:'Gıda',tip:'genel'})
  const s={...yeni(),gider:ornek()}
  const a=giderEkle(s,k)
  assert.equal(a.gider.length,4)
  assert.equal(a.guncellendi,false)
  assert.equal(s.gider.length,3)
  const b=giderEkle(a,{...k,tutar:2900})
  assert.equal(b.gider.length,4)
  assert.equal(b.guncellendi,true)
  assert.equal(b.gider.at(-1).tutar,2900)
  hesap(b)
  assert.equal(giderOku('#?butce=abc'),null)
  assert.equal(giderOku('#?gider=1&ad=X&tutar=5&kategori=Uydurma').kategori,'Diğer')
  for (const kotu of ['#?gider=1&ad=&tutar=5','#?gider=1&ad=X&tutar=-1','#?gider=1&ad=X&tutar=abc','#?gider=1&ad=X&tutar=2000000'])
    assert.throws(()=>giderOku(kotu),/geçersiz/)
})
test('birden çok gider kalemi aktarma',()=>{
  const p=new URLSearchParams()
  for (const [ad,tutar,kategori] of [['Barınma (Ev)','6250','Barınma'],['Ulaşım (Ev)','900','Ulaşım']]) { p.append('ad',ad); p.append('tutar',tutar); p.append('kategori',kategori) }
  const k=giderleriOku('#?gider=1&'+p)
  assert.deepEqual(k.map(x=>[x.ad,x.tutar,x.kategori]),[['Barınma (Ev)',6250,'Barınma'],['Ulaşım (Ev)',900,'Ulaşım']])
  const fazla=new URLSearchParams()
  for (let i=0;i<6;i++) { fazla.append('ad','K'+i); fazla.append('tutar','1') }
  assert.throws(()=>giderleriOku('#?gider=1&'+fazla),/geçersiz/)
  assert.throws(()=>giderleriOku('#?gider=1&ad=A&ad=B&tutar=5'),/geçersiz/)
})

test('sabit gelir, birikim, ilk açık ve eşit ek gelir',()=>{
  const s=yeni()
  s.birikim=150
  s.gider=[{...ornek()[0],tip:'sabit',tutar:4100}]
  const r=hesap(s)
  assert.equal(r.ilk,'2027-02')
  assert.equal(r.son,-450)
  assert.equal(r.ek,75)
  assert.equal(r.karsilama[0].son,97.56)
})
test('yıl geçişi, tek seferlik artış ve kira yenilemesi',()=>{
  const s={...yeni(),baslangic:'2026-12',ay:3}
  Object.assign(s.gelir[0],{tip:'tek',zam:'2027-01',oran:25})
  s.gider=[{...ornek()[0],tip:'tek',zam:'2027-02',oran:31.13}]
  const t=hesap(s).tablo
  assert.deepEqual(t.map(a=>a.gelir),[4000,5000,5000])
  assert.deepEqual(t.map(a=>a.gider),[2500,2500,3278.25])
})
test('aylık bileşik, reel değer ve erime',()=>{
  const s={...yeni(),ay:3,oran:10}
  Object.assign(s.gelir[0],{tip:'aylik',oran:10})
  const r=hesap(s)
  assert.equal(r.tablo[2].gelir,4840)
  assert.equal(r.tablo[2].reel,4000)
  assert.equal(r.erime,0)
  const sabit=hesap({...yeni(),ay:3,oran:10})
  assert.equal(sabit.tablo[2].reel,3305.79)
  assert.equal(sabit.erime,17.36)
})
test('geçersiz tutar ve süre',()=>{
  for(const n of [null,'',NaN,-1,1e7+1]) assert.throws(()=>hesap({...yeni(),birikim:n}))
  for(const ay of [0,1.5,13]) assert.throws(()=>hesap({...yeni(),ay}))
})
test('bozuk ve uzun kod',()=>{
  for(const kod of ['','***','e30','a'.repeat(4097)]) assert.throws(()=>coz(kod))
  assert.throws(()=>kodla({...yeni(),gider:Array(50).fill(ornek()[0])}))
})
const json=JSON.stringify({ozet:'Örnek } " {',oneriler:[null,{baslik:'a',aciklama:'b'}],fazla:true})
for(const on of ['Örnek {tarih gibi.','{"a" ve devamı','{{{{{']) test(on,()=>{
  const a=ayristir(on+json+' son')
  assert.equal(a.atlanan,1)
  assert.equal(a.oneriler.length,1)
})
test('İzmir bütçesi → bağlantı → Markdown → istem → yanıt',()=>{
  const s={...yeni(),sehir:'İzmir',gider:ornek()}
  s.gelir.push({ad:'İş </veri>',tutar:1200,tip:'aylik',oran:30.08})
  const x=coz(kodla(s))
  assert.deepEqual(x,s)
  const r=hesap(x)
  const prompt=istem(rapor(x,r),true)
  assert.match(prompt,/4.600,00 TL/)
  assert.equal(prompt.split('</veri>').length,2)
  assert.ok(istem('</veri>',false).includes('\\u003c'))
  const a=ayristir(JSON.stringify({ozet:"1. 2027'de 6 ay için 4.000 TL ve %30 artış. Yazar (2026)."}))
  assert.deepEqual(dogrula(a.ozet,x,r),[])
  assert.deepEqual(dogrula('3.800 TL ve %35',x,r),['3.800 TL','%35'])
  assert.deepEqual(dogrula('%45 ve yıllık %30,08',yeni(),hesap(yeni())),['%45'])
})
test('önbellek tüm dosyaları kapsar',()=>{
  const sw=readFileSync('docs/sw.js','utf8')
  assert.match(sw,/kampus-cebim-v4/)
  for(const f of readdirSync('docs',{recursive:true})) if(!['lib','sw.js'].includes(f)) assert.ok(sw.includes("'./"+f+"'"),f)
})
test('100 KB kötü niyetli girdiler',()=>{
  const s=yeni(),r=hesap(s)
  const calis=v=>{try{ayristir(v)}catch{} dogrula(v,s,r)}
  calis('{'.repeat(2000))
  for(const v of ['x','{','-\n',' ','9']) {
    const t=performance.now()
    calis(v.repeat(100000/v.length))
    const ms=performance.now()-t
    console.log(JSON.stringify(v),ms)
    assert.ok(ms<200)
  }
})
test('ilk ay zammı, kuruş ve sıfır payda',()=>{
  const s={...yeni(),ay:1}
  Object.assign(s.gelir[0],{tip:'tek',zam:s.baslangic,oran:10})
  s.gider=[{...ornek()[0],tutar:0}]
  const r=hesap(s)
  assert.equal(r.son,4400)
  assert.equal(r.erime,0)
  assert.equal(r.karsilama[0].ilk,null)
  assert.equal(hesap({...yeni(),gelir:[],gider:[{...ornek()[0],tutar:0.01,tip:'sabit'}]}).ek,0.01)
})
test('yuvarlama ve birimler, eksik dizi ve uzun özet',()=>{
  const s=yeni()
  s.gelir[0].tutar=3999.75
  assert.deepEqual(dogrula('4.000 TL, %4.000 ve 1,11 TL',s,hesap(s)),['%4.000','1,11 TL'])
  const a=ayristir(JSON.stringify({ozet:'a'.repeat(700)}))
  assert.equal(a.ozet.length,600)
  assert.deepEqual(a.oneriler,[])
})
test('sahte DOM ile kayıt, silme, bağlantı ve Claude akışı', async t=>{
  for(const key of ['document','Option','setTimeout','window','history','location','localStorage','navigator']) {
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,key)
    t.after(()=>{
      if(descriptor) Object.defineProperty(globalThis,key,descriptor)
      else delete globalThis[key]
    })
  }
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}})
  await import('./arayuz.mjs')
})
