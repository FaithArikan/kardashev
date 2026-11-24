# Game Design Document — Socialism or Barbarism: Kardashev Ascension

> **Durum:** Taslak Tasarım Belgesi (`v1.0`)
> **Hedef Platform:** Web (`blackhole-site` · Next.js Pages Router + WebGL Kara Delik Motoru)
> **Tür:** Anlatı Odaklı Idler / Clicker (*Spaceplan × Universal Paperclips* temposunda)
> **Hedef Oynanış Süresi:** Tek koşuda ~8–12 dakika (`localStorage` otomatik kayıtlı)

---

## 1. Yüksek Konsept & Temel Vizyon

Oyuncu insanlığı **Tip 0.732 (2026)** noktasından alıp **5 kozmik gök cismi** boyunca **Tip III'e (`K = 3.00+`)** taşır:

**Dünya → Ay → Mars → Güneş (Dyson Sürüsü) → Süper Kütleli Kara Delik**

Klasik clicker/idle oyunlarından temel farkı şudur: **sayıyı büyütmek (Watt / K artışı) nötr değildir.** Her çağda oyuncu Rosa Luxemburg'un uyarısıyla yüzleşir — *"Sosyalizm ya da Barbarlık"*:

- **Barbarlık (Sermaye) Yolu:** Ucuzdur, Watt üretimini anında sıçratır ve kısa vadede caziptir; ama biyosfer dengesini eritir, Büyük Filtre çöküş riskini artırır ve uygarlığı oksijenin bile sayaçla satıldığı bir uzay feodalizmine kilitler.
- **Sosyalizm (Müşterekler) Yolu:** Başlangıçta daha yavaş büyür ve **Kolektif Örgütlülük / Planlama** gerektirir; ama ekolojik dengeyi onarır, otomasyonu işsizlik yerine **Özgür Zaman**a dönüştürür ve kıtlık sonrası galaktik müşterekleri açar.

Sitenin halihazırda sahip olduğu **canlı WebGL Kara Delik** başlangıçta arka planda uzak ve sönük kalır; oyuncu Dünya, Ay, Mars ve Güneş aşamalarını aştıktan sonra **5. aşamada dev final gök cismi olarak doğrudan oynanabilir sahneye çıkar.**

### Tasarım İlkeleri (Goals)
1. **Ölçek Hissi (Scale Payoff):** Her yeni gök cismi yalnızca sayıların büyümesi değil; ekranın merkezindeki tıklanabilir cismin, kamera çerçevesinin, yükseltmelerin ve tarihsel dilin tamamen evrilmesi demektir.
2. **Mekanik = İdeoloji:** "Sosyalizm iyi, barbarlık kötü" diye uzun metinlerle ders verilmez; ikilem doğrudan maliyet, hız, ekolojik risk ve otomasyon mekaniklerinin içine gömülür.
3. **UMBRA Estetiğine Sadakat:** Kart yığınları, rengarenk çizgi film butonları veya ekranı dolduran sayı yağmuru yok. Saf siyah, kehribar (`flare`), kor kırmızısı (`ember`), ince saç teli çizgiler (`border-border/60`), `display-serif` ve `mono-note` tipografi.

### Yapılmayacaklar (Non-Goals & Anti-Goals)
- Sonsuz prestij / günlerce bekleten mobil idle ekonomisi yapılmayacak.
- Oyuncuyu menülerde boğan karmaşık teknoloji ağacı veya politika slider ekranları olmayacak.
- `CLAUDE.md` kuralına aykırı olarak metinler/menüler yörüngede dönmeyecek; tüm arayüz sabit ve düz kalacak, yalnızca gök cisminin ışığı ve kara delik hareket edecek.
- GSAP tek ticker mimarisi dışında ayrı bir `requestAnimationFrame` oyun döngüsü açılmayacak.

---

## 2. Çekirdek Döngü (Core Loop)

```
[Aktif Gök Cismine Tıkla] ──▶ Enerji Fazlası (E) + Watt (P) artar
          │
          ▼
[Yükseltme / Birim Kur] ───▶ Pasif Watt/sn artar
          │                   ├── Sermaye seçimi: Hızlı W/sn, -Biyosfer, Eksen → Barbarlık
          │                   └── Müşterek seçimi: Dengeli W/sn, +Dayanışma, +Biyosfer, Eksen → Sosyalizm
          ▼
[Kardashev Eşiğini Aş] ────▶ Yeni Gök Cismi Açılır (Dünya → Ay → Mars → Güneş → Kara Delik)
          │                   └── Yeni çarpan ölçeği + Yeni görsel cisim + Tarihsel kayıt
          ▼
[Büyük Filtre veya Tip III] ─▶ 4 Farklı Finalden Biri + Kişisel Kardashev Eğrisi Özeti
```

---

## 3. Sistemik Kaynaklar & Metrikler

| Kaynak | Sembol / Aralık | Rolü |
| :--- | :--- | :--- |
| **Kardashev İndeksi** | `K` (`0.732` → `3.000+`) | Ana ilerleme ölçütü. Mevcut `src/lib/kardashev.ts` formülü kullanılır: `K = (log10(P) - 6) / 10`. |
| **Toplam Güç** | `P` (`TW → PW → EW → ZW → YW → 10³⁶ W`) | Anlık uygarlık gücü. Taban `2.11e13 W` (2026) üzerinden üretim birimleri + tıklama katkısıyla büyür. |
| **Enerji Fazlası** | `E` (harcama birimi) | Tıklama ve pasif üretimle birikir; yeni yapılar ve geçiş projeleri bununla satın alınır. |
| **Üretim İlişkileri Ekseni** | `R` (`-100` Barbarlık ↔ `+100` Sosyalizm) | Başlangıç `0`. Seçilen yükseltmelere göre kayar. Yükseltme açıklamalarını, arayüz vurgusunu (`ember` vs. `flare`), otomasyon davranışını ve finali belirler. |
| **Biyosfer / Filtre Dengesi** | `S` (`0%` – `100%`) | Dünya, Ay ve erken Mars aşamalarında (**Büyük Filtre penceresi: `K 0.73–1.25`**) aktiftir. `0%`'a inerse **Büyük Filtre Çöküşü** sonu tetiklenir. |
| **Kolektif Örgütlülük** | `C` (`K ≥ 0.78`'de açılır) | Kooperatif yapılar ve kısa vadeli kârdan feragat eden reformlarla birikir. Dönüştürücü Sosyalizm yapılarının kilidini açar. |

### Diyalektik Otomasyon Kuralı
- `R < 0` (Sermaye baskın) iken otomasyon birimleri **çok yüksek Enerji Fazlası** üretir ama **Biyosfer/Toplumsal Dengeyi (`S`) tüketir**.
- `R > 0` (Müşterek baskın) iken otomasyon birimleri **Dengeyi (`S`) korur** ve pasif **Örgütlülük (`C`)** üreterek bir sonraki aşamanın maliyetini düşürür.

---

## 4. 5 Kozmik Aşama & İçerik Tasarımı

### Aşama 1 — DÜNYA (`K 0.732 → 0.90` · `21 TW → 1,000 TW`)
- **Merkez Görsel:** Karanlıkta kehribar gün-gece çizgisiyle aydınlanan minimal Dünya küresi (procedural 2D Canvas/SVG). Arka plandaki WebGL kara delik çok uzak ve sönük (`distance: 24, disk: 0.12`).
- **Tıklama Eylemi:** *Harvest Grid* — kürede ince amber enerji dalgası yayılır.
- **Nötr Temel Birimler:** Jeotermal & Hidro Şebeke, Kıtalararası Yüksek Gerilim Hattı.
- **Barbarlık (Sermaye) Birimleri:**
  - *Deep-Shale Overdrive* — Ucuz, çok hızlı W/sn, `-S`, `-R`.
  - *Algorithmic Layoffs* — Tıklama ve üretim +%45, `-S`, `-R`.
  - *Billionaire Climate Domes* — Denge düşüşünü yarıya indirir gibi görünür ama `R`'yi sertçe Barbarlığa kilitler.
- **Sosyalizm (Müşterek) Birimleri:**
  - *Public Solar Cooperatives* — Dengeli W/sn, `+S`, `+R`.
  - *Four-Day Automation Pact* — Pasif Örgütlülük (`+C`), `+R`.
  - *Democratic Planetary Grid* (`C` gerektirir) — Biyosfer kaybını durdurur, yüksek temiz W/sn.
- **Geçiş Eşiği (`K = 0.90`):** **Yörünge Çıkışı (Lunar Launch)** → Ay açılır (`100×` enerji ölçek sıçraması).

### Aşama 2 — AY (`K 0.90 → 1.00` · Tip I Eşiği · `1,000 TW → 10,000 TW`)
- **Merkez Görsel:** Krater dokulu, sıcak gümüş-kehribar kenar ışıklı Ay; Dünya yönüne uzanan ince mikrodalga enerji ışını.
- **Tıklama Eylemi:** *Beam Lunar Power*
- **Barbarlık Birimleri:**
  - *Private Helium-3 Concessions* — Hızlı füzyon sıçraması, `-R`, `-S`.
  - *Low-G Debt-Bonded Shifts* — Çok ucuz bakım, hızlı fazla, işçilik yabancılaşması (`-R`).
  - *Orbital Toll Satellites* — Enerji iletiminden rant keser (`+E/sn`, `-R`).
- **Sosyalizm Birimleri:**
  - *International Lunar Commons* — Temiz Helyum-3 paylaşımı (`+W/sn`, `+S`, `+R`).
  - *Open-Source Mass Driver* — Fırlatma maliyetini kalıcı düşürür (`+C`, `+R`).
  - *Free Microwave Power Grid* (`C` gerektirir) — Dünya'daki fosil bağımlılığını sıfırlar (`+S` tam onarım).
- **Geçiş Eşiği (`K = 1.00` · TİP I):** **Gezegensel Medeniyet** → Mars açılır (`1,000×` ölçek sıçraması).

### Aşama 3 — MARS (`K 1.00 → 1.40` · `10¹⁶ W → 10²⁰ W`)
- **Merkez Görsel:** Tozlu kor-kızıl (`ember`/`umber`) Mars küresi. `R` değerine göre yüzeydeki yerleşim ışıkları ya soğuk yalıtılmış kubbe kümeleri (Barbarlık) ya da birbirine bağlı sıcak altın havzalar (Sosyalizm) olarak belirir.
- **Tıklama Eylemi:** *Focus Orbital Mirror*
- **Barbarlık Birimleri:**
  - *Metered Oxygen Domes* — İşçilerin nefes aldığı oksijeni sayaçla satarak yüksek Enerji Fazlası üretir (`++E/sn`, `--R`).
  - *Corporate Frontier Charter* — Yasasız asteroid madenciliği (`++W/sn`, `-S`).
  - *Private Orbital Security* — Grev ve ayaklanmaları bastırır, Barbarlık yolunu hızlandırır.
- **Sosyalizm Birimleri:**
  - *Red Mars Hydroponic Commons* — Gıda ve oksijeni müşterek yapar (`+C`, `+S`, `+R`).
  - *Shared Soletta Mirrors* — Gezegen çapında demokratik terraforming (`++W/sn`, `+R`).
  - *Federated Martian Councils* (`C` gerektirir) — `R ≥ +25` ise **Büyük Filtre tehlikesini kalıcı olarak kapatır.**
- **Geçiş Eşiği (`K = 1.40`):** **Güneş Sistemi Birleşimi** → Güneş / Dyson Sürüsü açılır (`10⁶×` ölçek sıçraması).

### Aşama 4 — GÜNEŞ & DYSON SÜRÜSÜ (`K 1.40 → 2.20` · Tip II · `10²⁰ W → 10²⁸ W`)
- **Merkez Görsel:** Parlak kehribar-altın Güneş küresi; kurulan birim sayısı arttıkça etrafında sabit, ince geometrik Dyson toplayıcı yayları/kafesi belirir. Arka plandaki WebGL kara delik ufukta belirmeye başlar (`distance: 15, disk: 0.35`).
- **Tıklama Eylemi:** *Deploy Dyson Mirror*
- **Barbarlık Birimleri:**
  - *Mercury Strip-Mining Syndicate* — Merkür'ü kâr için parçalar (`+++W/sn`, `--R`).
  - *Stellar Toll Monopolies* — Yıldız enerjisini tekelleştirir (`+++E/sn`, `--R`).
  - *Weyland Interstellar Franchises* — Uzay feodalizmini komşu sistemlere ihraç eder.
- **Sosyalizm Birimleri:**
  - *Open Dyson Swarm Commons* — Tüm insanlık için paylaşılan yıldız enerjisi (`+++W/sn`, `++R`).
  - *Post-Scarcity Fabricators* — Zorunlu emeği ortadan kaldırır (`+++C`, `++R`).
  - *Boundless Free Time Protocol* — Tüm tıklama ve pasif üretimleri birleştirir.
- **Geçiş Eşiği (`K = 2.20`):** **Galaktik Ufuk (Sagittarius A\*)** → 2D gök cismi katmanı solarak kaybolur; sitenin gerçek **WebGL Kara Deliği** kamera yaylarıyla ekranın merkezine yaklaşır (`distance: 7.8, disk: 1.1, ring: 1.2, jet: 0.75, streak: 0.65`)!

### Aşama 5 — SÜPER KÜTLELİ KARA DELİK (`K 2.20 → 3.00+` · Tip III Finali · `10²⁸ W → 10³⁶ W+`)
- **Merkez Görsel:** Artık sahte bir 2D katman yoktur — oyuncu **doğrudan canlı WebGL Kara Deliğe tıklar.** Her tıklama `store.setBoost(1)` tetikler; yığılma diski parlar, ince bir ışık halkası yayılır.
- **Tıklama Eylemi:** *Tap Accretion Horizon (Penrose Process)*
- **Barbarlık Birimleri:**
  - *Penrose Extraction Cartel* — Olay ufku enerjisini tekelleştirir.
  - *Singularity Debt Engine* — Tüm galaksiyi sonsuz sermaye birikimine bağlar.
  - *Galactic Corporate Dynasties* — `K = 3.00` finalini açar.
- **Sosyalizm Birimleri:**
  - *Penrose Commons Array* — Galaktik ölçekte paylaşılan kara delik enerjisi.
  - *Relativistic Solidarity Relays* — Işık hızı sınırları ötesinde eşgüdüm.
  - *Universal Commons Synthesis* — `K = 3.00` finalini açar.

---

## 5. Ekonomi, Matematik & Tempo Eğrisi

Kardashev ölçeği logaritmik olduğu için (`0.73 → 1.0` arası ~500×, `1.0 → 2.0` arası `10¹⁰×`, `2.0 → 3.0` arası `10¹⁰×`), klasik lineer clicker matematiği Tip I'den sonra tıkanır. Bunu sade ve pürüzsüz çözmek için:

1. **Tek Gerçek Güç Değeri (`powerWatts`):** Oyun motoru `log10Power` (yani doğrudan `log10(P)`) veya yüksek ölçekli `number` (`1e36` JS `Number.MAX_VALUE ≈ 1.8e308` içinde güvenli!) üzerinden hesaplama yapar; böylece BigInt karmaşasına gerek kalmaz.
2. **Aşama Ölçek Sıçramaları (Era Scaling):** Her yeni gök cismi açıldığında hem tıklama gücü hem yeni birimlerin taban Watt çıktısı o çağın fiziksel mertebesinde başlar:
   - Dünya birimleri: `10¹¹ – 10¹⁴ W`
   - Ay birimleri: `10¹⁴ – 10¹⁵ W`
   - Mars birimleri: `10¹⁶ – 10¹⁹ W`
   - Güneş / Dyson birimleri: `10²⁰ – 10²⁷ W`
   - Kara Delik birimleri: `10²⁸ – 10³⁶ W`
3. **Maliyet Ölçekleme:** Her birimin `n.` kopyası `baseCost × 1.18^n` ile artar. Böylece oyuncu sonsuza kadar tek bir ucuz birimi spamlamak yerine bir sonraki çağ/birim kilidine itilir.
4. **Hedef Tempo (8–12 Dakika):**
   - Dünya: ~2.0 dk
   - Ay: ~1.5 dk
   - Mars: ~2.0 dk
   - Güneş / Dyson: ~2.0 dk
   - Kara Delik & Final: ~1.5–2.5 dk

---

## 6. 4 Farklı Final & Anlatı Akışı

### Canlı Tarihsel Kayıt Şeridi (Historical Dispatch)
Ekranın üstünde veya altında tek satırlık sakin bir `mono-note` günlük akar (*A Dark Room* / *Universal Paperclips* tarzı). Önemli eşiklerde ve seçimlerde güncellenir:
- *"2034 · Global solar cooperatives overtake coal output."*
- *"2089 · Lunar Mine 3 reports 18-hour shifts under private charter."*
- *"2142 · Mars Habitat 7 disconnects from corporate oxygen metering."*
- *"2610 · First Dyson arc dims the Sun by 0.01%."*

### Sonlar
1. **Büyük Filtre Çöküşü (`S = 0%`):** Dünya/Ay/Mars aşamasında biyosfer çöker. WebGL kara delik ince karanlık bir halkaya daralır; Rosa Luxemburg'un sözü ekrana düşer. Tek tıkla 2026'ya dönüş veya enkazdan devam seçeneği sunulur.
2. **Evrensel Müşterekler (`K ≥ 3.00` ve `R ≥ +25`):** Zorunluluk alanından özgürlük alanına geçiş. Kara delik dingin altın korona ile parlar; oyuncunun gerçek `K` yolculuk grafiği mevcut teorik eğriyle yan yana gösterilir.
3. **Sermayenin Tekilliği (`K ≥ 3.00` ve `R ≤ -25`):** Sonsuz birikim kendi olay ufkuna ulaşır — şirket hanedanları bile kendi yarattıkları yerçekiminde sıkışıp yok olur. Ekrandaki son cümleler mevcut `<Gravity>` efektiyle kara deliğe doğru çekilip söner.
4. **Çözülmemiş Diyalektik (`K ≥ 3.00` ve `-25 < R < +25`):** Uygarlık galaktik enerjiye ulaşır ama sınıf çelişkisi yıldızlar arasında sürer; açık uçlu final.

---

## 7. Arayüz Düzeni & Teknik Entegrasyon (`blackhole-site`)

### Ekran Yerleşimi (Masaüstü / Mobil)
- **Üst Bar:** Mevcut `SiteHeader` korunur (yalnızca `Play` linki eklenir).
- **Üst Orta — Canlı Telemetry:** Dev `display-serif` Kardashev sayısı (`0.732418...`), altında `mono-note` toplam güç (`TW/PW/...`), saniye başı üretim (`+W/s`), aktif aşama adı (`STAGE I · EARTH`) ve iki ince gösterge çizgisi:
  - **Biyosfer Dengesi (`S%`)**
  - **Sosyalizm ↔ Barbarlık Ekseni (`R`)**
- **Orta Sahne:** Tıklanabilir gök cismi (Dünya / Ay / Mars / Güneş procedural görseli; Aşama 5'te doğrudan WebGL Kara Delik). Etrafında sıfır kalabalık, sadece tıklamada sade `+Watt` yükselen yazı ve hafif ışık darbesi.
- **Sağ / Alt Panel (Hairline Rail):**
  - İki temiz kolon veya filtrelenmiş tek ray: **Müşterek (Sosyalizm)** ve **Sermaye (Barbarlık)** yükseltmeleri + bir sonraki gök cismine geçiş butonu (kilitli iken gereken `K` hedefini gösterir).
  - En altta tek satırlık **Tarihsel Kayıt** ve küçük `Reset Run` düğmesi.

### Mevcut Kod Tabanıyla Uyum
- **Mevcut Matematik:** `powerToKardashev`, `kardashevToPower` (`src/lib/kardashev.ts`) doğrudan yeniden kullanılır.
- **Tek Ticker:** Oyun simülasyon adımı (`dt` bazlı pasif üretim, stabilite değişimi) `@/lib/universe/store` içindeki `subscribeFrame` üzerinden GSAP ticker'ına bağlanır; React arayüzü ~10 Hz throttle ile güncellenir, tıklamalar anlık işlenir.
- **Kara Delik Kamera Koreografisi:** `src/lib/universe/views.ts` içine `play` görünümü eklenir; aşama değişimlerinde `setViewOverride` (veya yeni hafif bir `setStageCamera` yaması) ile kara deliğin `distance`, `disk`, `ring`, `jet` ve `exposure` parametreleri yumuşak yaylarla (`CAMERA_OMEGA`) geçiş yapar.

### Önerilen Dosya Yapısı (Minimal / YAGNI)
```
src/
├── pages/
│   └── play.tsx                       # Oyun sayfası (/play)
├── lib/
│   └── game/
│       ├── types.ts                   # GameState, StageId, UpgradeDef, EndingId
│       ├── content.ts                 # 5 aşama, yükseltmeler, tarihsel kayıtlar, finaller
│       └── engine.ts                  # Saf hesaplama (click, tick, buy, transition, save/load)
└── components/
    └── game/
        ├── celestial-body.tsx         # Dünya / Ay / Mars / Güneş çizimi + Kara Delik tık alanı
        └── game-screen.tsx            # HUD, eksen göstergeleri, yükseltme rayı, final ekranı
```

---

## 8. Benim Aldığım Varsayılan Kararlar (Onayına Açık)

Aşağıdaki 4 kararı tasarım belgesini somutlaştırmak için kendi tercihim olarak yazdım; istediğini tek cümleyle değiştirebilirsin:

1. **Sayfa Konumu (Benim Tercihim):** Oyun `/play` rotasında ayrı bir sayfa olarak yaşasın, `SiteHeader` ve anasayfa hero'dan doğrudan `Play` bağlantısı verilsin; mevcut Kardashev sayacı + grafik + Marksist okuma sayfası (`/`) bozulmadan kalsın. *(Alternatif: `/` doğrudan oyun olsun.)*
2. **Arayüz Dili (Benim Tercihim):** Mevcut site (`index.tsx`, `kardashev.ts`) İngilizce olduğu için oyun içi metinler İngilizce düşünüldü. *(İstersen tamamen Türkçe ya da TR/EN seçenekli yapılabilir.)*
3. **Oturum Süresi (Benim Tercihim):** 8–12 dakikalık tek oturuşta Kara Delik finaline ulaşan tempolu bir deneyim (*Spaceplan* hissi). *(Alternatif: daha uzun soluklu klasik idle.)*
4. **Kaybetme Durumu (Benim Tercihim):** Biyosfer Dengesi (`S`) `0%`'a inerse gerçek bir **Büyük Filtre Çöküşü** yenilgi sonu olsun. *(Alternatif: hiç kaybetmeden sadece Sosyalizm vs. Barbarlık sonuna dallanmak.)*
