import {kategoriler} from './veri.js'

const hata = mesaj => { throw new Error(mesaj) }
const para = n => Math.round(n * 100 + Number.EPSILON * n * 100)
function sayi(n, ad) {
  if (!Number.isFinite(n) || n < 0 || n > 1e7)
    hata(ad + ' için 0 ile 10 milyon arasında bir sayı gir.')
}
function metin(s) {
  return typeof s === 'string' && s.length <= 100 && !/[\x00-\x1f]/.test(s)
}
export function aylar(s) {
  if (!/^[1-9]\d{3}-(0[1-9]|1[012])$/.test(s.baslangic) || typeof s.baslangic !== 'string')
    hata('Başlangıç ayını ve yılını seç.')
  if (!Number.isInteger(s.ay) || s.ay < 1 || s.ay > 12) hata('1–12 arasında tam ay sayısı gir.')
  const [y,m] = s.baslangic.split('-').map(Number)
  return Array.from({length:s.ay}, (_,i) => new Date(Date.UTC(y,m-1+i)).toISOString().slice(0,7))
}
export function hesap(s) {
  const ay = aylar(s)
  sayi(s.birikim,'Birikim')
  sayi(s.oran,'Enflasyon')
  if (!metin(s.sehir) || !Array.isArray(s.gelir) || !Array.isArray(s.gider)) hata('Bütçe biçimini kontrol et.')
  function seri(k,gider) {
    if (!metin(k.ad) || !k.ad.trim()) hata('Her kaleme bir ad ver.')
    if (gider && !kategoriler.includes(k.kategori)) hata('Gider kategorisini seç.')
    sayi(k.tutar,k.ad)
    if (!['sabit','aylik','tek',...(gider ? ['genel'] : [])].includes(k.tip)) hata('Artış biçimini seç.')
    if (k.tip === 'tek' && !ay.includes(k.zam)) hata(k.ad + ' için dönem içinde bir artış ayı seç.')
    const oran = k.tip === 'genel' ? s.oran : k.tip === 'sabit' ? 0 : k.oran
    sayi(oran,'Artış')
    return ay.map((a,i) => para(k.tutar * (1 + oran/100) ** (k.tip === 'tek' ? Number(a >= k.zam) : i)))
  }
  const g = s.gelir.map(k=>seri(k,false)), d = s.gider.map(k=>seri(k,true))
  let bakiye = para(s.birikim)
  const tablo = ay.map((ay,i) => {
    const toplam = liste => liste.reduce((t,k)=>t+k[i],0)
    const gelir = toplam(g), gider = toplam(d), net = gelir-gider
    bakiye += net
    if (![gelir,gider,bakiye].every(Number.isSafeInteger)) hata('Sonuç çok büyük. Artış oranlarını küçült.')
    return {ay,gelir:gelir/100,gider:gider/100,net:net/100,bakiye:bakiye/100,
      reel:para(gelir/100 / (1+s.oran/100)**i)/100}
  })
  const son = tablo.at(-1)
  const oran = (a,b) => b ? para(100*a/b)/100 : null
  const karsilama = g.flatMap((x,i)=>d.map((y,j)=>({
    gelir:s.gelir[i].ad,gider:s.gider[j].ad,ilk:oran(x[0],y[0]),son:oran(x.at(-1),y.at(-1))
  })))
  return {tablo,son:son.bakiye,ilk:tablo.find(t=>t.bakiye<0)?.ay ?? null,
    ek:Math.ceil(Math.max(0,-bakiye)/s.ay)/100,
    erime:oran(tablo[0].gelir-son.reel,tablo[0].gelir),karsilama}
}
