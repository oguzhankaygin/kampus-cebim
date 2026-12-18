import {kategoriler} from './veri.js'

// Başka araçlardan (Öğrenci Mutfağı, Öğrenci Ev Rehberi) gelen gider kalemleri:
// #?gider=1&ad=..&tutar=..&kategori=..[&ad=..&tutar=..&kategori=..] (en çok 5 kalem).
// Mevcut bütçenin üzerine yazmaz; aynı adlı kalem varsa tutarını günceller, yoksa ekler.
export const EN_COK = 5
export function giderleriOku(hash) {
  if (!hash.startsWith('#?gider=')) return null
  const p = new URLSearchParams(hash.slice(2))
  const adlar = p.getAll('ad'), tutarlar = p.getAll('tutar'), kats = p.getAll('kategori')
  if (!adlar.length || adlar.length > EN_COK || tutarlar.length !== adlar.length) throw new Error('Aktarılan gider geçersiz.')
  return adlar.map((a, i) => {
    const ad = a.trim().slice(0, 60)
    const tutar = Math.round(Number(tutarlar[i]))
    if (!ad || !Number.isFinite(tutar) || tutar <= 0 || tutar > 1e6) throw new Error('Aktarılan gider geçersiz.')
    const kategori = kategoriler.includes(kats[i]) ? kats[i] : 'Diğer'
    return {ad, tutar, kategori, tip: 'genel'}
  })
}
export function giderOku(hash) {
  const k = giderleriOku(hash)
  return k && k[0]
}
export function giderEkle(s, kalem) {
  const gider = s.gider.map(k => ({...k}))
  const var_ = gider.find(k => k.ad === kalem.ad)
  if (var_) Object.assign(var_, {tutar: kalem.tutar, kategori: kalem.kategori})
  else gider.push({...kalem})
  return {...s, gider, guncellendi: Boolean(var_)}
}
