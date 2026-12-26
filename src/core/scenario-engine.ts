import {
  task,
  next,
  fork,
  back,
  split,
  two,
  diverge,
  conflicting,
  merged,
  synced,
  tip,
} from "./learning-engine";
export const scenarios = [
  task(
    "Yanlış dal|Wrong branch",
    "Update yanlışlıkla main üzerine gitti. Kaydı fix dalında tut ve main dalını Start konumuna al.|Update landed on main by mistake. Preserve it on fix and return main to Start.",
    two,
    "git branch fix;git reset --hard HEAD~1",
    (e) =>
      e.s.branch === "main" &&
      e.clean &&
      e.files.app === "Hello" &&
      e.s.commits[e.s.branches.fix]?.files.app === "New",
  ),
  task(
    "Silinen dal|Deleted branch",
    "Ödeme dalı silindi. Pay kaydını hareket günlüğünden bulup dev dalını kurtar.|The payments branch was deleted. Recover dev at Pay from the movement log.",
    back + ";git branch -D dev",
    "git reflog;git branch dev HEAD@{1}",
    (e) => e.s.commits[e.s.branches.dev]?.files.pay === "Pay",
  ),
  task(
    "Renk çakışması|Color conflict",
    "İki tasarımcı app dosyasını değiştirdi. dev dalını birleştir. Sonuçta yalnız Red kalsın. Sonra kaydet.|Two designers changed app. Merge dev, keep only Red and commit.",
    conflicting,
    "git merge dev;echo Red > app;git add app;git commit -m Red",
    (e) =>
      e.clean &&
      e.files.app === "Red" &&
      tip(e)?.parents[1] === e.s.branches.dev &&
      e.s.branch === "main",
  ),
  task(
    "Canlı sürüm hatası|Production bug",
    "Update hatalı. main geçmişini koruyup Hello değerine geri dön.|Update broke production. Restore Hello while keeping main history.",
    two,
    "git revert HEAD",
    (e) =>
      e.files.app === "Hello" &&
      e.s.commits[tip(e)?.parents[0]]?.message === "Update" &&
      e.clean,
  ),
  task(
    "Acil yama|Hotfix",
    "Ödeme düzeltmesini test dalından tek kayıtla main üzerine taşı. New korunmalı.|Bring the payment fix to main as one patch. Preserve New.",
    split,
    "git cherry-pick dev",
    (e) =>
      e.s.branch === "main" &&
      e.files.pay === "Pay" &&
      e.files.app === "New" &&
      tip(e).parents.length === 1,
  ),
  task(
    "Temiz geçmiş|Clean history",
    "İnceleme öncesi son iki kaydı tek Ship kaydı yap. Start korunsun.|Squash the last two commits into Ship before review. Keep Start.",
    two + ";echo Pay > pay;git add .;git commit -m Pay",
    "git reset --soft HEAD~2;git commit -m Ship",
    (e) =>
      tip(e)?.message === "Ship" &&
      e.files.pay === "Pay" &&
      e.files.app === "New" &&
      e.s.commits[tip(e).parents[0]]?.message === "Start",
  ),
  task(
    "Kayıp iş|Lost work",
    "Yanlış reset ile Update kayboldu. Günlükten eski main ucunu geri getir.|A reset hid Update. Restore the old main tip from the reflog.",
    two + ";git reset --hard HEAD~1",
    "git reflog;git reset --hard HEAD@{1}",
    (e) => tip(e)?.message === "Update" && e.clean && e.s.branch === "main",
  ),
  task(
    "Push reddedildi|Rejected push",
    "Ada değişiklik gönderdi. İki çalışmayı birleştir ve main dalını yayımla.|Ada pushed first. Combine both changes and publish main.",
    diverge,
    "git pull;git push",
    synced,
  ),
  task(
    "Paralel işler|Parallel work",
    "Ödeme ve arayüz iki dalda hazır. dev ve ui dallarını main içine al.|Payments and UI are ready. Integrate dev and ui into main.",
    back + ";git switch -c ui;" + next + ";git switch main",
    "git merge dev;git merge ui",
    (e) =>
      merged(e) &&
      e.files.app === "New" &&
      tip(e).parents.includes(e.s.branches.ui),
  ),
  task(
    "Rebase geri alma|Undo rebase",
    "Ekibin kullandığı dev geçmişi değişti. Pay kaydının eski kimliğine dön.|A shared dev history changed. Restore the original Pay commit.",
    split + ";git switch dev;git rebase main",
    "git reflog;git reset --hard HEAD@{2}",
    (e) =>
      e.s.branch === "dev" &&
      e.files.app === "Hello" &&
      e.files.pay === "Pay" &&
      e.clean &&
      e.s.trail.slice(1).includes(e.id),
  ),
  task(
    "Yayın günü|Release day",
    "Onaylı ödeme dalını main ile birleştir ve v2 etiketi ekle.|Integrate approved payments into main and tag v2.",
    fork + ";review;git switch main",
    "git merge dev;git tag v2",
    (e) => merged(e) && e.s.tags.v2 === e.id,
  ),
  task(
    "Eş zamanlı düzenleme|Concurrent edits",
    "İki ekip app satırını değiştirdi. dev ile birleşimde önce New sonra Red ayrı satırlarda kalsın.|Both teams edited app. Merge dev keeping New then Red on separate lines.",
    conflicting,
    "git merge dev;echo New > app;echo Red >> app;git add .;git commit -m Both",
    (e) =>
      e.files.app === "New\nRed" &&
      e.clean &&
      tip(e).parents[1] === e.s.branches.dev,
  ),
];
