import {hesap} from './hesap.js'

function kontrol(kod) {
  if (kod.length > 4096) throw new Error('Bağlantı kodu 4 KB sınırını aşıyor. Kalemleri kısalt.')
}
export function kodla(s) {
  hesap(s)
  const json = JSON.stringify(s,['baslangic','ay','sehir','birikim','oran','gelir','gider','ad','tutar','tip','kategori','zam','ornek'])
  kontrol(json)
  const kod = btoa(String.fromCharCode(...new TextEncoder().encode(json))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  kontrol(kod)
  return kod
}
export function coz(kod) {
  kontrol(kod)
  try {
    if (!/^[\w-]+$/.test(kod)) throw Error()
    const bytes = Uint8Array.from(atob(kod.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
    const s = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
    hesap(s)
    return s
  } catch { throw new Error('Paylaşım kodu geçersiz.') }
}
