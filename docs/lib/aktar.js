import {kategoriler} from './veri.js'

// Başka araçlardan (ör. Öğrenci Mutfağı) gelen tek gider kalemi: #?gider=1&ad=..&tutar=..&kategori=..
// Mevcut bütçenin üzerine yazmaz; aynı adlı kalem varsa tutarını günceller, yoksa ekler.
export function giderOku(hash) {
  if (!hash.startsWith('#?gider=')) return null
  const p = new URLSearchParams(hash.slice(2))
  const ad = (p.get('ad') || '').trim().slice(0, 60)
  const tutar = Math.round(Number(p.get('tutar')))
  if (!ad || !Number.isFinite(tutar) || tutar <= 0 || tutar > 1e6) throw new Error('Aktarılan gider geçersiz.')
  const kategori = kategoriler.includes(p.get('kategori')) ? p.get('kategori') : 'Diğer'
  return {ad, tutar, kategori, tip: 'genel'}
}
export function giderEkle(s, kalem) {
  const gider = s.gider.map(k => ({...k}))
  const var_ = gider.find(k => k.ad === kalem.ad)
  if (var_) Object.assign(var_, {tutar: kalem.tutar, kategori: kalem.kategori})
  else gider.push({...kalem})
  return {...s, gider, guncellendi: Boolean(var_)}
}
