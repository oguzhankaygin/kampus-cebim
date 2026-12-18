# Kampüs Cebim

[Bütçeyi aç](https://oguzhankaygin.github.io/kampus-cebim/) · [Kaynak kod](https://github.com/oguzhankaygin/kampus-cebim)

Burs, kredi, aile desteği ve iş gelirinin dönem boyunca alım gücünü, aylık giderleri ve birikim dahil dönem sonu bakiyesini hesaplayan Türkçe statik uygulama. Harici kütüphane, sunucu tarafı hesaplama veya ücretli model çağrısı yoktur.

## Kullanım

1. Başlangıcı (varsayılan Ocak 2027), süreyi (1–12 ay, varsayılan 6), istersen şehir etiketini, birikimi ve aylık enflasyonu gir.
2. Hazır lisans satırını düzenle veya sil. Başka bir düzey için listeden seçip KYK ekle. Aile desteği ve iş için ayrı gelirler ekle.
   - “KYK zam haberini kontrol et” bölümüne metni yapıştır. Kanıtı inceleyip istediğin artışı ilk aydan itibaren senaryo olarak uygula. “Resmî görünüyor” etiketi yalnızca metnin diline dayanır.
3. Giderleri tek tek gir veya “Örnek bütçeyi doldur” ile temsilî kalemler ekle. Bu düğme mevcut giderleri korur. Örnekler piyasa verisi değildir.
   [Öğrenci Mutfağı](https://oguzhankaygin.github.io/ogrenci-mutfagi/)’ndaki **Aylık bütçeme ekle** bağlantısı planın aylık kişi başı maliyetini “Gıda”, [Öğrenci Ev Rehberi](https://oguzhankaygin.github.io/ogrenci-ev-rehberi/)’nin Gerçek maliyet sonucundaki **Bütçeme ekle** bağlantısı seçilen evin kişi başı kira/aidat/fatura/komisyon payını “Barınma”, ulaşımını “Ulaşım” gideri olarak ekler (bağlantı başına en çok 5 kalem). Kayıtlı bütçe korunur; aynı adlı kalem varsa yalnızca tutarı güncellenir.
4. Artış ayını dönem içinden seç. Tek seferlik zam seçilen ayın başından itibaren geçerli olur. Aylık artışlar ikinci ayda başlar. Genel enflasyona bağlı giderler aylık varsayımı izler.
5. Grafiği, ay ay tabloyu ve kalemlerin karşılama oranlarını incele. Özeti Markdown olarak kopyala, indir veya yazdır.
6. Temsilci modunda mevcut bütçeyi adlandırıp karşılaştırmaya ekle. Bütçeyi değiştirip toplam dört anlık görüntü oluşturabilirsin. Aynı dönem ve benzer gider kapsamı kullan. Eksik kalemler karşılaştırmayı yanıltabilir.
7. İstersen talep metni seçeneğini işaretle. “Claude'da aç” ile kopyalanan istemi gözden geçirip Claude'a yapıştır. JSON yanıtını uygulamaya geri yapıştır. TL ve yüzde ifadeleri kendi birimlerindeki sayılarla ±%1 toleransla veya tam sayıya yuvarlanmış biçimde karşılaştırılır. Eşleşmeyen ifadeler korunur ve listelenir. Sayı eşleşmesi yorumun doğruluğunu kanıtlamaz.

## Hesap ve sınırlamalar

Aylık kalemler başlangıç tutarı üzerinden bileşik hesaplanır, en yakın kuruşa yuvarlanır ve kuruş olarak toplanır. İlk açık, birikim dahil birikimli bakiyenin ilk negatif olduğu aydır. Aylık ek gelir, dönem sonu açığının ay sayısına bölünüp kuruşa yukarı yuvarlanmasıdır. Ara aylarda yine nakit açığı olabilir.

Reel gelir, o ayın nominal gelirinin (1 + aylık enflasyon / 100) üzeri geçen ay sayısına bölünmesidir. Erime (alım gücü kaybı), son ayın reel gelirinin ilk ayın gelirine göre ne kadar düştüğüdür; gelir enflasyon kadar artıyorsa sıfırdır. Karşılama her gelir ve gider çifti için gelir / gider oranıdır. Sıfır paydada çizgi gösterilir. Yıllık TÜFE bilgi amaçlıdır. Kişisel enflasyon farklı olabilir. Bu bir tahmindir, resmî hesap değildir.

## Kaynaklar

- [TÜİK Tüketici Fiyat Endeksi, Kasım 2026](https://veriportali.tuik.gov.tr/Bulten/Index?dil=1&p=T%C3%BCketici-Fiyat-Endeksi-Kas%C4%B1m-2026-58299), 3 Aralık 2026. Aylık %1,11, yıllık %30,08, 12 aylık ortalamalara göre %31,13.
- [Türk Borçlar Kanunu madde 344](https://mevzuat.adalet.gov.tr/mevzuat/103273?query=Madde+344). Kira yenilemesi için genel üst sınır varsayımı 12 aylık TÜFE ortalamasıdır. Yenileme tarihindeki oranı ve sözleşmenin koşullarını ayrıca kontrol et.
- [GSB/KYGM ödeme haberi, 18 Kasım 2026](https://kygm.gsb.gov.tr/HaberDetaylari/1/305583/ilk-kez-burs-kredi-alacak-ogrencilerin-odemeleri-basladi.aspx). 2026 yılı tutarları: lisans 4.000 TL, yüksek lisans 8.000 TL, doktora 12.000 TL. Ön lisans için lisans tutarı kullanılır. Duyuruya göre burs/kredi Ocak 2027’den itibaren zamlı ödenecek; zam oranı açıklanana kadar KYK satırında **Tek seferlik %** ile kendi tahminini gir.

## Gizlilik

Haber ve yanıt tarayıcı belleğinde işlenir, bütçeye yalnızca uyguladığın senaryo kaydedilir. “Claude'da aç” haberli istemi panoya kopyalar. Metin ancak kendin yapıştırıp gönderirsen Claude ile paylaşılır.

“Bu tarayıcıda sakla” seçilirse geçerli bütçe ve karşılaştırmalar localStorage içinde saklanır. Onayı kaldırmak yerel kaydı siler. “Verilerimi sil” formu ve karşılaştırmaları da sıfırlar. Çevrimdışı önbellek uygulama dosyalarını tutar.

Paylaşım yalnızca aktif bütçeyi, şehir ve kalem adları dahil, URL parçasında sıkıştırmasız UTF-8 JSON ve base64url olarak taşır. Kod sınırı 4 KB'dir. Şifreleme yoktur. Bağlantıyı alan tüm değerleri okuyabilir. Kişisel veri girme. Claude'a yalnız kendin yapıştırdığın içeriği gönderirsin. Yerel silme, paylaşılmış kopyaları veya panoyu temizlemez.

## Yerel çalıştırma ve test

Node.js 22 ile bağımlılık kurmadan `npm test` veya `node --test tests/` çalıştır. Ayrıntılı sonuçlar için `node tests/index.js` kullan. Yerel önizleme için `python3 -m http.server 8000 --directory docs` çalıştırıp tarayıcıda localhost üzerindeki 8000 portunu aç. GitHub Pages yayın dizini `docs/`. Çevrimdışı önbellek ilk başarılı çevrimiçi kurulumdan sonra kullanılabilir.

## Gerekli bilgiler

KYK 2027 zamlı tutarı açıklanınca resmî duyuruyu kontrol edip `docs/lib/veri.js`, arayüz, rapor kaynakları, testler ve bu belgeyi güncelle. Yeni dağıtımda service worker önbellek sürümünü artır.

MIT © 2026 Oğuzhan Kaygın
