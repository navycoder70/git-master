export const guide =
  `git init||Başlat|Initialize|Tekrar başlatmak geçmişi silmez.|Reinitializing keeps history.|∅ → main|git status
git status||Durumu incele|Inspect state|Dosyaları kendiliğinden hazırlamaz.|Does not stage files.|app → ? / M / +|git diff
git add|.|Sonraki kayda seç|Stage files|Nokta alt klasörleri de seçer.|The dot includes subfolders.|app → index|git commit
git commit|-m Start|Hazırlananları kaydet|Record the index|-m sonrası boşluklu mesajı tırnakla yaz.|Quote multiword messages after -m.|index → HEAD|git log
git log|--oneline|Kısa geçmişi göster|List short history|Ayrık kayıtlar listede görünmez.|Unreachable commits are omitted.|HEAD → parent|git show
git diff|--staged|Hazırlanan içeriği karşılaştır|Compare staged content|Bayraksız kullanım hazırlanmamış farkı verir.|Omit the flag for unstaged edits.|HEAD ↔ index|git status
git branch|dev|Dal oluştur|Create a branch|Oluşturmak dala geçirmez.|Creating does not switch.|HEAD → dev|git switch
git checkout|main|Kayıt veya dal aç|Visit a commit or branch|Kimlik seçersen dal bağlantısı kesilir.|Selecting an ID detaches HEAD.|HEAD → main|git switch
git switch|-c fix|Yeni dala geç|Enter a new branch|Mevcut dal için -c kullanma.|Omit -c for an existing branch.|main → fix|git branch
git merge|dev|Gelen dalı birleştir|Integrate a branch|Önce hedef dala geç.|Switch to the receiving branch first.|main + dev → main|git rebase
git rebase|main|Kayıtları yeni temel üzerinde tekrarla|Replay commits on a new base|Paylaşılan geçmişi yeniden yazma.|Avoid rewriting shared history.|A → B → A′|git merge
git reset|--soft HEAD~1|Dal ucunu taşı|Move the branch tip|--hard kaydedilmemiş izlenen içeriği siler.|--hard discards unsaved tracked edits.|B → A|git revert
git revert|HEAD|Ters değişiklik kaydet|Commit the inverse|Birleşim kaydı burada desteklenmez.|Merge commits are unsupported here.|A B → A B −B|git reset
git stash|pop|Son taslağı geri getir|Restore the last draft|Önce git stash ile sakla.|Shelve with git stash first.|stash → app|git status
git cherry-pick|dev|Tek kaydı uygula|Copy one change|Dalın yalnız son kaydı gelir.|Only the branch tip is copied.|A → A′|git merge
git reflog||HEAD hareketlerini listele|Inspect HEAD movements|Bu günlük yereldir.|This log is local.|HEAD ← HEAD@{1}|git reset
git tag|v1|Sabit sürüm işareti koy|Mark a release|Etiket dalla ilerlemez.|Tags stay fixed.|v1 → HEAD|git show
git clone|demo|Örnek depoyu kopyala|Copy the demo repo|Boş çalışma alanı gerekir.|Requires an empty workspace.|demo → main|git remote
git fetch|origin|Uzak işaretçileri güncelle|Refresh remote refs|Yerel dosyalar değişmez.|Local files stay unchanged.|demo → origin/main|git pull
git pull|origin main|İndir ve birleştir|Fetch and merge|Çakışma çıkabilir.|Conflicts may occur.|demo → main|git fetch
git push|-u origin main|Uzağa gönder|Publish commits|Önce uzak değişiklikleri birleştir.|Integrate remote changes first.|main → demo|git pull
git remote|add origin demo|Sunucuyu bağla|Register a remote|Bu ortamda tek hedef demo.|Only demo is supported.|origin → demo|git push
git show|HEAD|Kayıt farkına bak|Inspect one patch|İlk ebeveyne göre gösterilir.|Compared to the first parent.|parent ↔ HEAD|git log
git rev-parse|HEAD|Kimliği bul|Resolve an ID|Önce bir kayıt gerekir.|Requires a commit.|HEAD → hash|git show
git cat-file|-p HEAD^{tree}|Nesneyi oku|Read an object|Dosya içeriği için HEAD:app yaz.|Use HEAD:app for file content.|tree → blob|git rev-parse
ls||Dosyaları listele|List files|Klasör konumuna dikkat et.|Check your directory.|/ → app|cat
mkdir|src|Klasör oluştur|Create a folder|Üst klasör gerekli.|Parent required.|/ → src|cd
cd|src|Klasöre geç|Enter folder|Geri dönmek için cd .. yaz.|Use cd .. to go back.|/ → /src|ls
touch|app|Boş dosya oluştur|Create a file|Var olan içeriği korur.|Keeps existing content.|∅ → app|echo
echo|Hello > app|Dosyaya yaz|Write a file|> üzerine yazar, >> ekler.|> overwrites, >> appends.|Hello → app|cat
cat|app|Metni oku|Read text|Dosya önceden var olmalı.|File must exist.|app → Hello|ls
rm|app|Dosyayı sil|Delete a file|Geri almak için kayıt gerekir.|Recovery requires a snapshot.|app → ∅|git status
peer||Ada ana dala göndersin|Simulate a teammate push|Önce uzak main gerekir.|Requires remote main.|Ada → demo|git fetch
review||Ekip onayını canlandır|Simulate PR approval|Önce özellik dalına geç.|Switch to a feature branch first.|dev → ✓|git merge`
    .split("\n")
    .map((x) => x.split("|"));
export const comparisons = [
  [
    "Merge / Rebase",
    "Merge iki geçmişi birleştirir. Rebase değişiklikleri yeni kimliklerle taşır. Paylaşılan dalda merge tercih et.",
    "Merge joins histories. Rebase replays changes with new IDs. Prefer merge on shared branches.",
  ],
  [
    "Reset / Revert",
    "Reset dal ucunu taşır. Revert yayınlanmış hatayı yeni kayıtla geri alır.",
    "Reset moves a branch. Revert undoes a published mistake in a new commit.",
  ],
  [
    "Fetch / Pull",
    "Fetch uzak işaretçileri yeniler. Bu atölyede pull ardından merge yapar.",
    "Fetch updates tracking refs. Pull follows it with a merge here.",
  ],
  [
    "Checkout / Switch",
    "Checkout dal veya kayıt açabilir. Switch dal odaklıdır ve ayrılmak için --detach ister.",
    "Checkout visits branches or commits. Switch focuses on branches and requires --detach for commits.",
  ],
  [
    "Git Flow / Trunk",
    "Git Flow geliştirme ve sürüm dallarını ayırır. Trunk küçük işleri sık sık ana dala alır.",
    "Git Flow separates development and release branches. Trunk integrates small changes frequently.",
  ],
  [
    "Soft / Mixed / Hard",
    "Soft yalnız dalı, mixed ayrıca hazırlık alanını, hard izlenen dosyaları da geri alır.",
    "Soft moves the tip, mixed also resets the index, hard also restores tracked files.",
  ],
];
