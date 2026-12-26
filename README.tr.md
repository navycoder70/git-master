# GitMaster – Etkileşimli Git Atölyesi

[Atölyeyi aç](https://navycoder70.github.io/git-master/) · [English](README.md)

Bir ekip arkadaşın senden önce değişiklik gönderirse ne olur? **Adım adım öğren** turunda kendi deponu kur, ilk dosyanı kaydet ve gönder. Ada aynı dala yeni bir kayıt eklediğinde senin gönderimin reddedilir. `git pull` ile iki çalışmayı birleştir. Grafikte iki çizginin birleştiği kayda tıkla ve `git push` ile yeniden gönder.

![GitMaster çalışma ekranı](docs/desktop.png)

## Nereden başlamalı?
- Örnek depoda `git merge dev` çalıştır. Bir noktaya tıklayarak önceki kayıtları ve değişen dosyaları gör.
- 13 adımlık tur serbest çalışma alanını yeniler. Dersler ise ayrı deneme alanları açar.
- Akademi bölümünde beş seviyede 40 ders var. 12 ekip senaryosunda silinen dalı kurtarabilir, hatalı sürümü geri alabilir ve çakışma çözebilirsin.
- Senaryolar → Renk çakışması içinde `git merge dev` yaz. Gelen sürümü kabul et, hazırla ve `git commit -m Red` çalıştır.
- Ctrl K komutları açar. Tab tamamlar. Yukarı ok önceki komutu getirir. İlerleme ekranından tamamladığın görevlerin listesini indirip geri yükleyebilirsin.

![Üç sürüm ve sonuç editörü](docs/conflict.png)

[Telefon görünümü](docs/mobile.png)

## Mimari
Angular bileşenleri, Signals, TypeScript, Tailwind, xterm.js ve D3 kullanıldı. Komut ayrıştırıcı yalnızca tanımlı işlemleri kabul eder. isomorphic-git dosya içeriklerini, ağaçları ve kayıtları LightningFS üzerinde Git nesneleri olarak oluşturur. Serbest çalışma alanı IndexedDB içinde, ilerleme localStorage içinde kalır. [Mimari şemaları ve isteğe bağlı LLM bağlantısı](docs/architecture.md).

## Kurulum
Node 22 ve npm ile aşağıdaki komutları çalıştırıp Vite adresinde /git-master/ yolunu aç.
```sh
git clone https://github.com/navycoder70/git-master.git
cd git-master
npm ci
npm run dev
```
## Test ve yayın
```sh
npm run lint
npm test
npm run build
npm run e2e
```
61 Vitest testinde çekirdek satır kapsamı %98,77 ve dal kapsamı %90,11 ölçüldü. Playwright varsayılan olarak Edge kullanır. Chrome için BROWSER ortam değişkenini chrome yap. Görselleri yenilemek için SHOTS değerini 1 yap.

GitHub Pages kaynağını GitHub Actions olarak seç. main dalına gönderildiğinde bağımlılıklar kurulur, kod denetlenir, testler ve derleme çalışır. Başarılı olursa dist yayımlanır.

## Sınırlar
Uzak depo, ekip arkadaşı, dal işaretçileri, geçici raf ve inceleme eğitim amaçlı simülasyonlardır. Küçük metin dosyaları kullan. Birleştirme dosya düzeyindedir. Rebase doğrusal geçmişle sınırlıdır. Derslerden çıkınca deneme alanı yenilenir. Rehberli tur gösterilen komut sırasını izler. Mentor varsayılan olarak yerel kurallarla çalışır. İsteğe bağlı LLM bağlantısı yalnızca sınırlı öneriler seçer.

Sonraki hedefler satır düzeyinde birleştirme ve daha fazla komut seçeneği. [Yol haritası](docs/ROADMAP.md) · [Katkı](CONTRIBUTING.md) · [MIT](LICENSE)
