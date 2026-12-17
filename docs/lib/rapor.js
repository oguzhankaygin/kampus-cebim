import {kaynak} from './veri.js'
const sayi=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})
export const tl=n=>sayi.format(n)+' TL'
export const yuzde=n=>n==null?'—':'%'+sayi.format(n)
export const temiz=s=>s.replaceAll('\\','\\\\').replaceAll('|','\\|').replaceAll('<','&lt;').replaceAll('>','&gt;')
export const baslik=['Ay','Gelir','Reel gelir','Gider','Net','Bakiye']
export const satir=t=>[t.ay,...[t.gelir,t.reel,t.gider,t.net,t.bakiye].map(tl)]
export function tablo(b,rows) {
  return [b,b.map(()=>'---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
}
export const karsila=k=>[k.gelir,k.gider,yuzde(k.ilk),yuzde(k.son)]
export const oranBaslik=['Gelir','Gider','İlk ay','Son ay']
export function rapor(s,r) {
  const kalem=k=>[k.kategori || 'Gelir',temiz(k.ad),tl(k.tutar),
    k.tip==='sabit'?'sabit':k.tip==='genel'?'genel enflasyon':
    (k.tip==='tek'?k.zam:'aylık')+' '+yuzde(k.oran),k.ornek?'(temsilî örnek)':''].join(' ').trim()
  return ['# Dönem özeti '+temiz(s.sehir),
    `${s.baslangic} · ${s.ay} ay · Başlangıç birikimi ${tl(s.birikim)} · Aylık enflasyon ${yuzde(s.oran)}`,
    s.gelir.concat(s.gider).map(k=>'- '+kalem(k)).join('\n'),
    `Son bakiye ${tl(r.son)} · İlk açık ${r.ilk??'yok'} · Aylık ek gelir ihtiyacı ${tl(r.ek)} · Erime ${yuzde(r.erime)}`,
    tablo(baslik,r.tablo.map(satir)),
    r.karsilama.length?'## Karşılama oranları\n\n'+tablo(oranBaslik,r.karsilama.map(k=>karsila(k).map(temiz))):'',
    `Kaynak — ${kaynak.ad}, ${kaynak.donem} (${kaynak.tarih}). KYK referansı — GSB 2026 burs ve kredi duyurusu (18 Kasım 2026).`
  ].filter(Boolean).join('\n\n')
}
