# Kararlar

Bu dosya, projede neyi neden böyle yaptığımı anlatır: seçtiğim yol, vazgeçtiğim alternatif ve ödediğim bedel.

## 1. Mimari ve durum yönetimi

### Kurallar bileşenlerin dışında

Projenin asıl zorluğu ekran çizmek değil, "bu kart buraya taşınabilir mi?" sorusunu her yerde aynı cevaplamak. Aynı soruyu karttaki buton, detay çekmecesi ve sürükle-bırak soruyor. Bu yüzden cevap tek yerde, `src/utils/taskRules.ts` içindeki saf fonksiyonlarda duruyor:

- `canMoveToNextStatus` yalnızca evet/hayır değil, nedeni de döner (`"2 alt görev tamamlanmadı"`). Kart, çekmece ve bildirim aynı metni kullanır.
- `canDropOnStatus` sürükle-bırak için geri taşıma ve adım atlama kontrolünü ekler, kalanını `canMoveToNextStatus`'a bırakır.
- `isTaskOverdue` bugünün tarihini parametre olarak alır. Böylece test, saatin kaç olduğuna bağlı kalmaz.

`useTasks` içindeki taşıma işlemi de aynı kuralı yeniden kontrol eder. Arayüzde bir butonu yanlışlıkla açık bıraksam bile kural delinmez.

### Neden Redux veya Zustand yok?

Tek ekran ve tek veri kaynağı var; görevleri değiştiren işlemler üç tane: ekle, taşı, alt görev işaretle. Hepsi `useTasks` hook'unda. Çekmece, filtre ve form gibi arayüz durumu `App.tsx` içinde. Prop'lar en fazla iki seviye iniyor. Bir store burada sorun çözmez, takip edilecek bir katman daha eklerdi.

Bedeli: `App.tsx` koordinasyon işini üstlendiği için projenin en kalabalık dosyalarından biri. İkinci bir sayfa veya aynı veriyi kullanan uzak bir bileşen gelseydi kararı yeniden düşünürdüm.

### Neden sürükle-bırak kütüphanesi yok?

İhtiyacım üç sütun ve "bıraktığım sütuna geç" davranışı. Sütun içi sıralama yok. `dnd-kit` gibi kütüphanelerin asıl gücü sıralama, dokunmatik ve klavye sensörleri; bunların ilkine ihtiyaç yok, diğerlerini butonlar karşılıyor. Yerleşik HTML5 Drag & Drop API'si yetti.

Yerleşik API'nin bana öğrettiği iki ayrıntı:

- Geçersiz sütunda da bırakmayı kabul ediyorum. Kabul etmezsem tarayıcı `drop` olayını hiç göndermez ve kullanıcıya nedenini söyleyemem.
- Firefox, bir `<button>` üzerinden başlayan sürüklemede sorun çıkarabiliyor. Bu yüzden kartın tıklaması kartın kendisinde dinleniyor; başlık butonu fareyi karta bırakıyor ama klavye için yerinde duruyor.

### URL okuma ve yazma ayrı dosyada

`src/utils/filterParams.ts` yalnızca `q`, `atanan` ve `oncelik` parametrelerine dokunur, `?hata=1` dahil geri kalanı olduğu gibi bırakır. Tanımadığı değeri (`oncelik=acil`) yok sayar. `replaceState` kullanmayı tercih ettim, çünkü aramada yazılan her harfin tarayıcı geçmişine girmesi "geri" tuşunu kullanılmaz hale getirirdi.

## 2. Görsel hiyerarşi, renk ve erişilebilirlik

### Renk, bilgi taşıdığı yerde

200 kart aynı ekrandayken her renk dikkat için yarışır. Bu yüzden yüzeyler nötr: sayfa `#F4F6FA`, sütun `#EBEEF5`, kart beyaz. Intellium kurumsal ana vurgu rengi `#2563EB` etkileşime ayrıldı: birincil butonlar, seçili kart, odak halkası, geçerli bırakma hedefi. Dolu kırmızı zemin yalnızca "Gecikti" rozetinde var; taranırken ilk göze çarpması gereken o.

Kartlarda renk tek başına bilgi taşımıyor: gecikme, öncelik ve uyarıların hepsinde metin de var.

### 375px'te sütun sıkıştırmak yerine sekme

Üç sütunu 375px'e sığdırmak kart başına yaklaşık 110px bırakırdı. Yatay kaydırma ise diğer sütunları gözden saklardı. Sekmeler tek sütunu tam genişlikte gösterirken üç sütunun sayısını da hep görünür tutuyor. Detay çekmecesi 1024px altında tam ekran açılıyor.

### Butonlar sürükle-bıraktan sonra da kaldı

Sürükle-bırak hızlı ama fare istiyor. Klavye, ekran okuyucu ve dokunmatik kullanıcılar görevi yalnızca butonlarla taşıyabiliyor; bu yüzden "Başlat" ve "Tamamla" kartlarda kalmaya devam ediyor. Klavye tarafında özellikle uğraştığım konu odağın kaybolmamasıydı:

- Kart taşınınca sütundan çıkar; odak sıradaki karta geçer.
- Çekmece kapanınca odak karta, form kapanınca "+ Yeni Görev" butonuna döner.
- Form için yerleşik `<dialog>` öğesini seçtim; odağı içeride tutmayı ve arka planı kilitlemeyi tarayıcı yapıyor.

## 3. Belirtilmeyen durumlar için ürün kararları

### Alt görevler yalnızca In Progress'te işaretlenebilir

- **To Do:** Başlamamış bir işin adımını tamamlamak "önce başlat" akışıyla çelişir. Checkbox'lar kilitli ve nedeni yazıyor: "Alt görevleri işaretlemek için önce görevi başlatın."
- **Done:** Kural 1 geri taşımayı, Kural 2 eksik alt görevle tamamlamayı yasaklıyor. Done'daki bir alt görev yeniden açılabilseydi, kuralların izin vermediği ve düzeltilemeyen bir durum oluşurdu: eksik alt görevli, geri de alınamayan bir tamamlanmış görev.

### Görevler bellekte, filtreler URL'de

Görev değişiklikleri sayfa yenilenince başlangıç verisine döner. Bu bilinçli: projeyi inceleyen kişi her yenilemede aynı 200 görevle, temiz bir başlangıçtan deneyebilir. `localStorage` kullansaydım eski denemeler sonraki incelemeyi bozardı, üstelik gerçek bir backend varmış izlenimi verirdi.

Filtreler ise veri değil, bakış açısı. Yenileyince kaybolması can sıkıcı, bağlantı olarak paylaşılması faydalı; bu yüzden URL'de.

### Taşınan ve eklenen kart en üste gelir

Sütunlarda 50-100 kart var. Kart sıranın ortasına düşseydi kullanıcı işlemin olup olmadığını anlamak için aramak zorunda kalırdı. En üst, sonucun hemen görüldüğü yer.

Aynı mantıkla, yeni görev etkin filtreye uymuyorsa filtreleri temizliyorum. Aksi halde "Görevi Ekle"ye basan kişi hiçbir şey olmadığını sanırdı. Bedeli, kullanıcının filtresini kaybetmesi; eklediği görevi görmemesinden daha küçük bir sorun olarak gördüm.

### Geçmiş son tarih seçilemez

Geçmiş tarihli yeni görev, oluştuğu anda "Gecikti" olurdu ve bu neredeyse her zaman yazım hatasıdır. Tarih seçicinin `min` değeri bugün, ama `min` elle yazmayı engellemediği için gönderimde ayrıca kontrol ediyorum. Bugünün tarihi geçerli.

### Veri setindeki uç durumlar

| Durum | Davranış |
| --- | --- |
| Boşluksuz uzun URL (ID 34) | `overflow-wrap: anywhere` ile kartta ve çekmecede satıra bölünür, taşmaz |
| Çok uzun başlık (ID 7, 58, 121) | Kartta 3 satırda kırpılır, çekmecede tamamı görünür |
| `assigneeId: null` | "Atanmamış" yazar, filtrede ayrı seçenektir |
| `dueDate: null` | "Tarih yok" yazar, hiçbir zaman gecikmiş sayılmaz |
| `subtasks: []` | İlerleme göstergesi çıkmaz, görev doğrudan tamamlanabilir |
| Aynı başlıklı görevler | Kimlik her yerde `task.id` |

Bir de tarih tuzağı vardı: `new Date('2026-12-27')` UTC gece yarısı demektir ve bazı saat dilimlerinde bir önceki güne düşer. Bu yüzden gecikmeyi `YYYY-MM-DD` metinlerini yerel günle karşılaştırarak hesaplıyorum.

## 4. Test stratejisi ve bilinen sınırlar

44 otomatik test iki dosyada:

- **`taskRules.test.ts` (32 test):** Durum geçişleri, sürükle-bırak kuralları, gecikme hesabı, alt görev ilerlemesi, Türkçe arama ve birleşik filtreler.
- **`boardFlow.test.tsx` (12 test):** Gerçek `App`, gerçek servis ve gerçek `gorevler.json` ile kullanıcı akışları. Klavyeyle ekleyip Done'a taşıma, form doğrulama, arama ve filtre, alt görev kilidi, sürükle-bırak ile ret mesajları, URL filtreleri ve `?hata=1`.

Akış testlerinde servisi taklit etmedim. Her test yaklaşık bir saniyelik yüklemeyi bekliyor; karşılığında kullanıcının gördüğü yolun aynısı sınanıyor.

**jsdom sınırı.** jsdom `<dialog>` öğesinin `showModal` metodunu desteklemiyor. `src/test/setup.ts` açılışı ve Esc'i testlere yetecek kadar taklit ediyor, ama taklit edilen bir şeyin testi gerçek davranışı kanıtlamaz. Esc ile kapanmayı ve odağın form içinde kalmasını gerçek Chrome'da ayrıca doğruladım. Sürükleme ve 375px düzeni için de aynısını yaptım.

**Bildiğim sınırlar**

- Firefox ve Safari'de uçtan uca denemedim; doğrulamayı Chrome ile yaptım.
- Dokunmatik ekranda sürükle-bırak yok, taşıma butonla yapılıyor.
- Klavyeyle sütunlar arasında kısayol yok. To Do'daki 103 kartı Tab ile geçmek uzun sürer; bugünkü çözüm önce filtrelemek.
- 200 kartın tamamı DOM'da. Bu sayıda sorun görmedim, binlerce görevde sanallaştırma gerekir.

## 5. Gerçek bir backend olsaydı: Optimistic UI

Bugün taşıma anında gerçekleşiyor, çünkü veri bellekte. Bir REST API'de aynı hissi korumak için arayüzü sunucuyu beklemeden günceller, hata olursa geri alırdım. Bu bölüm bir tasarımdır, projede uygulanmadı.

### Akış

```ts
async function moveTask(task: Task, nextStatus: TaskStatus) {
  const snapshot = takeSnapshot(task.id) // görevin önceki hali ve sırası
  applyMove(task.id, nextStatus) // 1. arayüz hemen güncellenir

  try {
    const saved = await api.patchTask(task.id, {
      status: nextStatus,
      version: task.version,
    })
    replaceTask(saved) // 2. sunucunun döndüğü hal esas alınır
  } catch (error) {
    restore(snapshot) // 3. geri alınır ve nedeni söylenir
    showToast(getErrorMessage(error))
  }
}
```

`useTasks` içindeki `moveForward` zaten saf bir fonksiyon, yani 1. adım bugünkü koddan gelirdi. Toast da hazır. `toggleSubtaskDone` ise aşağıdaki 2. önlem için değeri tersine çevirmek yerine hedef değeri almalıydı.

### Rollback: bütün listeyi değil, tek görevi geri al

İlk akla gelen, tüm `tasks` dizisini saklayıp hatada geri koymak. Bu, A görevi beklerken B'yi taşıyan kullanıcının B değişikliğini de silerdi. Bu yüzden snapshot görev bazında olmalı: görevin önceki hali ve sütundaki yeri.

### Yarış durumları

Kullanıcı üç alt görevi peş peşe işaretlerse üç istek yola çıkar ve cevaplar farklı sırada gelebilir. Üç önlem alırdım:

1. **Görev başına kuyruk.** Aynı görevin istekleri sırayla gider, farklı görevler birbirini beklemez. "Son alt görevi işaretle, hemen tamamla" akışında bu şart: sunucu, alt görev kaydını görmeden Done isteğini haklı olarak reddeder.
2. **Hedef durumu göndermek.** İstek "ilerlet" veya "tersine çevir" değil, `status: 'done'` ya da `isDone: true` der. Aynı istek iki kez ulaşırsa sonuç değişmez.
3. **Sürüm numarası.** Görev başkası tarafından değiştirildiyse sunucu `409` döner. Güncel hali çekip gösterirdim, kendi değişikliğimi üzerine yazmazdım.

Kuyruktaki bir istek kesin olarak reddedilirse, ona dayanan sonraki istekler de iptal edilir ve görev sunucunun bildiği son hale döner.

### Yeniden deneme

| Hata | Davranış |
| --- | --- |
| Ağ hatası, `5xx`, `429` | Artan aralıklarla en fazla 3 deneme (yaklaşık 1, 2, 4 sn, küçük rastgele sapmayla; `Retry-After` varsa ona uyarak). Olmazsa rollback ve "Tekrar dene" içeren toast |
| `409` | Yeniden denenmez; güncel görev çekilir ve kullanıcıya bildirilir |
| `400`, `403`, `422` | Yeniden denenmez; hemen rollback ve sunucunun nedeni |

Yeni görev eklemek farklı: aynı `POST` iki kez ulaşırsa iki görev oluşur. İstemcide üretilen bir idempotency anahtarı gönderir, kartı cevap gelene kadar geçici bir kimlikle gösterirdim.

İş kuralları sunucuda da kontrol edilmeli. `taskRules.ts` kullanıcıya hızlı cevap vermek içindir, güvenlik sınırı değildir.
