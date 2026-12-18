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
  assert.match(sw,/kampus-cebim-v5/)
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

import {zamCikar,senaryo,zamIstem,zamYanit} from '../docs/lib/zam.js'

test('KYK duyurusu, tahmin başlığı, para biçimleri ve düzeyler',()=>{
  for(const [metin,duzey,yeni,durum='kesinlesmedi'] of [
    ['GSB açıkladı: 2026 KYK lisans bursu 4.000 TL.','lisans',4000,'resmi'],
    ['KYK zammı ne kadar olacak? GSB açıkladı ifadesiyle hesaplanan tutar 5.000 TL.',null,5000],
    ['KYK önlisans bursu 4 bin TL olabilir.','ön lisans',4000],
    ['Öğrenim kredisi için ₺4.000 konuşuluyor.',null,4000],
    ['KYK için 5.250,50 TL bekleniyor.',null,5250.5],
    ['Burs tutarı 4.000 lira.',null,4000],
    ['KYK bursları 2027’de artacak. Lisans öğrencileri için 5000 TL öngörülüyor.','lisans',5000],
    ['KYGM duyurdu: 2026 yüksek lisans bursu 8000 TL.','yüksek lisans',8000,'resmi']
  ]) {
    const [b]=zamCikar(metin).bulgular
    assert.deepEqual([b.duzey,b.yeni,b.durum],[duzey,yeni,durum],metin)
    assert.ok(metin.includes(b.kanit))
  }
  const liste=s=>zamCikar(s).bulgular
  assert.deepEqual(liste('KYK lisans öğrencileri için 4000 TL, yüksek lisans öğrencileri için 8000 TL, doktora için 12000 TL.').map(b=>b.duzey),['lisans','yüksek lisans','doktora'])
  assert.deepEqual(liste('KYK yüksek lisans 8.000 TL, doktora 12.000 TL. Doktora 12.000 TL.').map(b=>b.duzey),['yüksek lisans','doktora'])
  for(const s of ['KYK 18.11.2026 tarihinde 2027 için duyuru yaptı.','Telefon fiyatı 5.000 TL.','KYK haberi. Ayrıntılar aşağıda. Telefon 5.000 TL.'])
    assert.deepEqual(liste(s),[])
  assert.equal(liste('KYK '+Array.from({length:12},(_,i)=>1000+i+' TL').join(', ')).length,8)
  const [b]=liste('KYK '+'a'.repeat(500)+' 4000 TL '+'b'.repeat(500))
  assert.ok(b.kanit.length<=220&&b.kanit.includes('4000 TL'))
})
test('eski ve yeni tutar, yalnız oran',()=>{
  for(const s of ["4.000 TL'den 5.000 TL'ye",'4000 liradan 5000 liraya']) {
    const [b]=zamCikar('KYK bursu '+s+' çıkabilir.').bulgular
    assert.deepEqual([b.eski,b.yeni,b.oran],[4000,5000,25])
  }
  for(const [s,n] of [['yüzde 30',30],['% 25,5',25.5],['%25',25]]) {
    const [b]=zamCikar('KYK kredisine '+s+' zam bekleniyor.').bulgular
    assert.deepEqual([b.eski,b.yeni,b.oran,b.durum],[null,null,n,'kesinlesmedi'])
  }
})
test('KYK senaryosu bütçeyi değiştirmez, eksik düzeyi ekler',()=>{
  const s=yeni(), b={duzey:'ön lisans',eski:4000,yeni:5000}
  const a=senaryo(s,b)
  assert.deepEqual(s,yeni())
  assert.equal(a.gelir.length,1)
  assert.equal(a.gelir[0].zam,s.baslangic)
  assert.equal(hesap(a).tablo[0].gelir,5000)
  const fark=senaryo(s,{...b,eski:3500})
  assert.match(fark.uyari,/eski tutardan farklı/)
  assert.equal(fark.gelir[0].oran,25)
  const ek=senaryo(s,{duzey:'doktora',oran:20})
  assert.equal(ek.gelir.length,2)
  assert.equal(hesap(ek).tablo[0].gelir,18400)
  assert.equal(hesap(senaryo(s,{oran:30})).tablo[0].gelir,5200)
})
test('Claude alıntısı, kısaltma, sayı doğrulama ve durum',()=>{
  const metin="GSB açıkladı: KYK lisans bursu 4.000 TL. KYK’da 5 bin TL bekleniyor."
  const o={alinti:'GSB açıkladı: KYK lisans bursu 4.000 TL',yeni:'4.000',durum:'Resmî',fazla:1}
  const yanit='Örnek { devam '+JSON.stringify({tutarlar:[o,{...o,yeni:5000},{...o,alinti:'Uydurma 4.000 TL'},
    {...o,alinti:"KYK'da … 5 bin  TL bekleniyor",yeni:5000},{...o,alinti:'TL ... GSB açıkladı: KYK lisans bursu 4.000 TL'}]})
  const a=zamYanit(metin,yanit)
  assert.equal(a.atlanan,3)
  assert.deepEqual(a.bulgular.map(b=>b.yeni),[4000,5000])
  assert.equal(a.bulgular[1].durum,'kesinlesmedi')
  assert.equal(zamYanit(o.alinti,yanit).bulgular[0].durum,'resmi')
  assert.equal(zamIstem('</haber>').split('</haber>').length,2)
})
test('haber boyutu ve kötü niyetli girdiler',()=>{
  assert.throws(()=>zamCikar('x'.repeat(20001)),/Metin en çok 20\.000 karakter olabilir\./)
  for(const x of ['9','%',' ','₺','?','1.','1 bin 250 TL, ','1 TL olan 2 TLye, ']) {
    const t=performance.now()
    zamCikar(('KYK '+x.repeat(20000)).slice(0,20000))
    assert.ok(performance.now()-t<200,x)
  }
})
test('gerçekçi KYK haberleri ve duyuruları',()=>{
  const ornekler = {
    haber: `KYK burs ve öğrenim kredisine ne kadar zam gelecek? İşte 2027 için hesaplanan yeni tutarlar. Milyonlarca üniversite öğrencisi, Ocak ayında yapılacak zammı merakla bekliyor. Enflasyon farkına göre yapılan hesaplamaya göre lisans öğrencilerinin aylık 4.000 TL olan burs ve kredi tutarının 5.200 TL'ye çıkması bekleniyor. Yüksek lisans öğrencileri için tutarın 8.000 TL'den 10.400 TL'ye, doktora öğrencileri için ise 12.000 TL'den 15.600 TL'ye yükselmesi öngörülüyor. Zam oranının yüzde 30 civarında olması bekleniyor.`,
    resmi: `Gençlik ve Spor Bakanlığı, 2027 yılı burs ve öğrenim kredisi tutarlarını açıkladı. Buna göre lisans öğrencilerine aylık 5.000 TL, yüksek lisans öğrencilerine 10.000 TL, doktora öğrencilerine 15.000 TL ödenecek. Ödemeler Ocak ayından itibaren yatırılacak.`,
    resmiGazete: `Cumhurbaşkanı Kararı 20 Aralık 2026 tarihli Resmî Gazete'de yayımlandı. Karara göre yükseköğretim öğrencilerine verilecek öğrenim kredisi ve burs miktarı lisans için 5.000 lira, yüksek lisans için 10.000 lira, doktora için 15.000 lira olarak belirlendi.`,
    binTL: `KYK bursu 4 bin TL'den 5 bin 250 TL'ye çıkabilir. Ön lisans öğrencileri de lisans tutarını alıyor.`,
    ilgisiz: `Kampüs kafeteryasında çay 15 TL'den 20 TL'ye çıktı. Yemekhane fiyatları 2027'de yüzde 25 artacak.`,
    karisik: `Bakan açıklama yaptı: KYK burslarına yüzde 25 zam yapıldı. Lisans bursu 4.000 TL'den 5.000 TL'ye yükseldi. 2026-2027 eğitim öğretim yılında 1.200.000 öğrenci burs alıyor.`,
  }
  const oku=s=>zamCikar(s).bulgular.map(b=>[b.duzey,b.eski,b.yeni,b.oran,b.durum])
  const belirsiz='kesinlesmedi'
  assert.deepEqual(oku(ornekler.haber),[
    ['lisans',4000,5200,30,belirsiz],['yüksek lisans',8000,10400,30,belirsiz],['doktora',12000,15600,30,belirsiz]
  ])
  for(const s of [ornekler.resmi,ornekler.resmiGazete]) assert.deepEqual(oku(s),[
    ['lisans',null,5000,null,'resmi'],['yüksek lisans',null,10000,null,'resmi'],['doktora',null,15000,null,'resmi']
  ])
  assert.deepEqual(oku(ornekler.binTL),[[null,4000,5250,31.3,belirsiz]])
  assert.deepEqual(oku(ornekler.ilgisiz),[])
  assert.deepEqual(oku(ornekler.karisik),[[null,null,null,25,belirsiz],['lisans',4000,5000,25,belirsiz]])
})
test('virgülden sonra düzey korunur ve aynı artış bir kez gösterilir',()=>{
  const s="KYK lisans bursu 4 bin 500 lira, 5 bin liraya çıktı. Lisans bursu 4500 TL olan öğrenciler 5000 TL alacak. KYK doktora bursu 10 bin TL."
  assert.deepEqual(zamCikar(s).bulgular.map(b=>[b.duzey,b.eski,b.yeni]),[['lisans',4500,5000],['doktora',null,10000]])
  assert.equal(zamCikar("KYK lisans 4000 TL, doktora 12000 TL'ye çıktı.").bulgular.length,2)
})
test('tahmin başlıkta veya bulgunun kendi cümlesinde aranır',()=>{
  for(const fiil of ['olabilir','çıkabilir','yükselebilir','artabilir','gelebilir']) {
    const s='GSB açıkladı. KYK bursu 5000 TL, ödeme yapılabilir. KYK bursu 6000 TL '+fiil+'. Ne zaman?'
    assert.deepEqual(zamCikar(s).bulgular.map(b=>b.durum),['resmi','kesinlesmedi'])
  }
  for(const baslik of ['Zam mı?','Hesaplanan tutarlar.','Beklenen zam.'])
    assert.equal(zamCikar(baslik+' GSB açıkladı. KYK bursu 5000 TL.').bulgular[0].durum,'kesinlesmedi')
})
