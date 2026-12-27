# Ekip Görev Panosu

**Intellium Frontend Staj Vaka Çalışması**

Dört kişilik bir ekibin 200 görevini To Do, In Progress ve Done sütunlarında yöneten, Trello benzeri bir görev panosu. React, TypeScript, Vite ve Tailwind CSS ile geliştirildi.

Teknik ve ürün kararlarının gerekçeleri: **[KARARLAR.md](./KARARLAR.md)**

## Ekran görüntüleri

**Masaüstü: pano ve görev detayı**

![Masaüstünde üç sütunlu pano ve açık görev detay çekmecesi](docs/screenshots/desktop.png)

**Mobil (375px): sekmeli tek sütun**

<img src="docs/screenshots/mobile.png" alt="375px genişlikte sekmeli tek sütun görünümü" width="320">

## Kurulum ve çalıştırma

Node.js 22.22.2 veya üzeri bir 22 sürümü ya da 24.15 veya üzeri bir 24 sürümü önerilir.

```bash
npm install
npm run dev
```

Uygulama varsayılan olarak <http://localhost:5173> adresinde açılır.

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Otomatik testler |
| `npm run build` | Tip kontrolü ve üretim derlemesi |
| `npm run preview` | Üretim derlemesini yerelde açar |
| `npm run lint` | ESLint kontrolü |

## Özellikler

### Temel

- Üç sütunlu pano; her sütunda görev sayısı ve bağımsız kaydırma
- Yalnızca ileri ve birer adım taşıma: To Do → In Progress → Done
- Tamamlanmamış alt görevi olan görev Done'a taşınamaz, kalan sayı kartta yazar
- Görev detay çekmecesi ve işaretlenebilir alt görevler
- Yeni görev formu ve alan bazlı doğrulama mesajları
- Türkçe karakter uyumlu başlık araması; atanan kişi ve öncelik filtreleriyle birlikte çalışır
- Geciken görevlerde belirgin "Gecikti" rozeti
- Yükleniyor, hata, boş sütun ve "Sonuç bulunamadı" görünümleri
- 375px mobilde sekmeli tek sütun düzeni

### Ek

- **Sürükle-bırak:** Ek paket olmadan, HTML5 Drag & Drop API ile. Geçerli ve geçersiz hedefler renkle ayrılır, reddedilen taşımanın nedeni bildirimle gösterilir. 768px ve üzeri genişlikte çalışır.
- **URL'de filtreler:** Arama ve filtreler yenilemede korunur, bağlantı olarak paylaşılabilir.
- **Klavye erişilebilirliği:** Görev ekleme, alt görev işaretleme ve taşıma `Tab`, `Enter`, `Space` ve `Esc` ile yapılabilir.
- **44 otomatik test:** İş kuralları, kullanıcı ve klavye akışları, sürükle-bırak ve URL filtreleri.

> Görev değişiklikleri bellekte tutulur; sayfa yenilenince başlangıç verisine dönülür. [Nedeni](./KARARLAR.md#görevler-bellekte-filtreler-urlde)

## Senaryoları deneme

### Hata ekranı

<http://localhost:5173/?hata=1> adresini açın. Yaklaşık bir saniye sonra hata kartı görünür. "Tekrar dene" butonu `hata` parametresini URL'den siler ve veriyi yeniden yükler.

### URL filtreleri

| Parametre | Değerler |
| --- | --- |
| `q` | Başlıkta aranacak metin |
| `atanan` | `1` Ayşe, `2` Mehmet, `3` Zeynep, `4` Can, `atanmamis` |
| `oncelik` | `yuksek`, `orta`, `dusuk` |

Örnekler:

- Can'a atanmış, yüksek öncelikli "giriş" görevleri: <http://localhost:5173/?q=giriş&atanan=4&oncelik=yuksek>
- Atanmamış görevler: <http://localhost:5173/?atanan=atanmamis>

### Taşıma kuralları

1. Bir To Do kartını doğrudan Done sütununa sürükleyin: taşıma reddedilir ve nedeni sağ altta görünür.
2. "2 alt görev tamamlanmadı" uyarısı olan bir In Progress kartını açın, alt görevleri işaretleyin: "Done Sütununa Taşı" butonu etkinleşir.

## Klasör yapısı

```text
src/
├── components/   Header, FilterBar, Board, TaskCard, TaskDetailDrawer,
│                 TaskFormModal, StateViews
├── hooks/        useTasks: veri yükleme ve görev işlemleri
├── services/     taskService: gecikmeli veri ve ?hata=1 senaryosu
├── utils/        taskRules: iş kuralları · filterParams: URL filtreleri
├── types/        Görev, kullanıcı ve alt görev tipleri
├── data/         gorevler.json
├── test/         Otomatik testler ve test kurulumu
└── App.tsx       Ekranı birleştirir; filtre, çekmece ve form durumu
```
