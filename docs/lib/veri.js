export const kaynak = {
  ad: 'TÜİK Tüketici Fiyat Endeksi', donem: 'Kasım 2026', tarih: '3 Aralık 2026',
  aylik: 1.11, yillik: 30.08, ortalama: 31.13
}
export const kategoriler = ['Barınma','Gıda','Ulaşım','İletişim','Ders materyali','Diğer']
export function kyk(derece = 'lisans') {
  return {ad: 'KYK burs veya kredi (' + derece + ')', tutar: ({'yüksek lisans':8000, doktora:12000})[derece] ?? 4000, tip:'sabit'}
}
export function yeni() {
  return {baslangic:'2027-01', ay:6, sehir:'', birikim:0, oran:kaynak.aylik, gelir:[kyk()], gider:[]}
}
export function ornek() {
  return [['Yurt',2500],['Yemek',1800],['Otobüs',300]].map(([ad,tutar],i) =>
    ({ad,tutar,kategori:kategoriler[i],tip:'genel',ornek:true}))
}
