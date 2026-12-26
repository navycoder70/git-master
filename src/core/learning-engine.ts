import { Engine, ancestry } from "./git-engine";
export type Task = {
  title: string[];
  goal: string[];
  setup: string;
  steps: string[];
  done: (e: Engine) => boolean;
};
export function task(
  title: string,
  goal: string,
  setup: string,
  steps: string,
  test: (e: Engine) => unknown,
): Task {
  return {
    title: title.split("|"),
    goal: goal.split("|"),
    setup,
    steps: steps.split(";"),
    done: (e) => Boolean(test(e)),
  };
}
export const blank = "git init",
  file = blank + ";echo Hello > app",
  stage = file + ";git add .",
  base = stage + ";git commit -m Start",
  next = "echo New > app;git add .;git commit -m Update",
  two = base + ";" + next,
  feature = "git switch -c dev;echo Pay > pay;git add .;git commit -m Pay",
  fork = base + ";" + feature,
  back = fork + ";git switch main",
  split = back + ";" + next,
  cloud = "git clone demo",
  local = "echo Code > app;git add .;git commit -m Code",
  diverge = cloud + ";peer;" + local,
  conflicting =
    base +
    ";git switch -c dev;echo Red > app;git add .;git commit -m Red;git switch main;" +
    next;
export const tip = (e: Engine) => e.s.commits[e.id];
export const merged = (e: Engine) =>
  e.s.branch === "main" &&
  e.clean &&
  !!e.files.pay &&
  ancestry(e.s, e.id).includes(e.s.branches.dev);
export const synced = (e: Engine) =>
  e.clean &&
  e.id === e.s.upstream.main &&
  e.files.app === "Code" &&
  e.files["team.txt"] === "+";
export const rebased = (e: Engine) =>
  e.s.branch === "dev" &&
  tip(e)?.parents.length === 1 &&
  tip(e).parents[0] === e.s.branches.main &&
  e.files.pay === "Pay" &&
  e.files.app === "New";
export const read = (key: string, part: string) => (e: Engine) =>
  e.s.lastRead === key && e.s.observed.includes(part);
export async function prepare(e: Engine, commands: string) {
  for (const line of commands.split(";").filter(Boolean)) await e.execute(line);
}
export const lessons = [
  task(
    "Depo aç|Start a repo",
    "Git klasörün geçmişini tutar. Boş klasörde takibi başlat.|Git tracks folder history. Initialize the empty folder.",
    "",
    blank,
    (e) => e.s.initialized,
  ),
  task(
    "Dosya yaz|Write a file",
    "Çalışma alanı taslağındır. app dosyasına Hello yaz.|The working tree is your draft. Write Hello into app.",
    blank,
    "echo Hello > app",
    (e) => e.s.work.app === "Hello",
  ),
  task(
    "Durumu oku|Check status",
    "? yeni dosyayı gösterir. app dosyasının durumuna bak.|A ? marks an untracked file. Check the status of app.",
    file,
    "git status",
    read("status", "? app"),
  ),
  task(
    "Kayda hazırla|Stage a snapshot",
    "Hazırlık alanı sonraki kayda girecek içeriği tutar. app dosyasını ekle.|The index holds the next snapshot. Stage app.",
    file,
    "git add app",
    (e) => e.s.index.app === "Hello" && !e.id,
  ),
  task(
    "İlk commit|First commit",
    "Commit kalıcı bir fotoğraf gibidir. Hazırlanan dosyayı Start adıyla kaydet.|A commit freezes a snapshot. Save the staged file as Start.",
    stage,
    "git commit -m Start",
    (e) => e.files.app === "Hello" && tip(e)?.message === "Start",
  ),
  task(
    "Değişeni bul|Find the edit",
    "+ eklenen metindir. app içindeki hazırlanmamış New değerini incele.|A + marks an addition. Inspect the unstaged New value in app.",
    base + ";echo New > app",
    "git diff",
    read("diff", "+ New"),
  ),
  task(
    "Son kontrol|Check the index",
    "Kaydetmeden önce hazırlık alanını son commit ile karşılaştır.|Compare the index with the last commit before saving.",
    base + ";echo New > app;git add .",
    "git diff --staged",
    read("diff", "+ New"),
  ),
  task(
    "Geçmiş|History",
    "Kısa kimlik bir kaydı bulmana yardım eder. İki kaydı listele.|A short ID helps locate a commit. List both commits.",
    two,
    "git log --oneline",
    (e) => read("log", "Start")(e) && e.s.observed.includes("Update"),
  ),
  task(
    "Yeni dal|New branch",
    "Dal bir kayda işaret eder. main üzerinde kalıp dev dalını oluştur.|A branch points at a commit. Create dev while staying on main.",
    base,
    "git branch dev",
    (e) => e.s.branch === "main" && e.s.branches.dev === e.id && e.id,
  ),
  task(
    "Dal değiştir|Switch branches",
    "HEAD etkin konumu gösterir. dev dalına geç.|HEAD shows your current position. Switch to dev.",
    base + ";git branch dev",
    "git switch dev",
    (e) => e.s.branch === "dev",
  ),
  task(
    "Ana dala dön|Back to main",
    "Checkout dosyaları seçilen dala uyarlar. main dalına dön.|Checkout restores files for a branch. Return to main.",
    fork,
    "git checkout main",
    (e) => e.s.branch === "main" && !e.s.work.pay,
  ),
  task(
    "Hızlı ileri|Fast-forward",
    "main ilerlemedi. Yeni kayıt üretmeden dev seviyesine taşı.|main has no new work. Advance it to dev without a new commit.",
    back,
    "git merge dev",
    (e) => merged(e) && e.id === e.s.branches.dev,
  ),
  task(
    "İki geçmiş|Two histories",
    "İki dal da değişti. Pay ve New değerlerini iki ebeveynli bir kayıtta birleştir.|Both branches changed. Join Pay and New in a two-parent commit.",
    split,
    "git merge dev",
    (e) => merged(e) && tip(e).parents.length === 2 && e.files.app === "New",
  ),
  task(
    "Sürümü işaretle|Mark a version",
    "Etiket sabit kalır. Son kayda v1 etiketi ver.|A tag stays put. Label the latest commit v1.",
    two,
    "git tag v1",
    (e) => e.s.tags.v1 === e.id && e.id,
  ),
  task(
    "Taslağı sakla|Shelve work",
    "Dal değiştirmeden taslağı geçici rafa kaldır. Çalışma alanı temiz kalsın.|Shelve your draft before switching. Leave the working tree clean.",
    base + ";echo Draft > app",
    "git stash",
    (e) => e.clean && e.s.stash[0]?.work.app === "Draft",
  ),
  task(
    "Taslağı getir|Restore work",
    "Pop son taslağı geri getirip raftan kaldırır. Draft metnini geri al.|Pop restores and removes the top entry. Bring Draft back.",
    base + ";echo Draft > app;git stash",
    "git stash pop",
    (e) => !e.s.stash.length && e.s.work.app === "Draft",
  ),
  task(
    "Yeni temel|Rebase",
    "Dev değişikliğini güncel main üzerine taşı. Kayıt kimliğinin değişimini izle.|Replay dev on the latest main. Watch its commit ID change.",
    split + ";git switch dev",
    "git rebase main",
    rebased,
  ),
  task(
    "Kaydı aç|Soft reset",
    "Son kaydı geri al. New hazırlık alanında kalsın.|Undo the last commit. Keep New staged.",
    two,
    "git reset --soft HEAD~1",
    (e) =>
      e.files.app === "Hello" &&
      e.s.index.app === "New" &&
      e.s.work.app === "New",
  ),
  task(
    "Hazırlığı kaldır|Mixed reset",
    "Son kaydı geri al. New yalnızca dosyada kalsın.|Undo the tip. Keep New only in the working tree.",
    two,
    "git reset --mixed HEAD~1",
    (e) =>
      e.files.app === "Hello" &&
      e.s.index.app === "Hello" &&
      e.s.work.app === "New",
  ),
  task(
    "Ters kayıt|Revert",
    "Geçmişi koruyarak Update değişikliğini yeni bir kayıtla geri al.|Undo Update in a new commit while preserving history.",
    two,
    "git revert HEAD",
    (e) =>
      e.files.app === "Hello" &&
      e.s.commits[tip(e)?.parents[0]]?.message === "Update",
  ),
  task(
    "Tek kaydı taşı|Cherry-pick",
    "Dalın tamamı yerine yalnız Pay değişikliğini main üzerine uygula.|Apply just the Pay change to main.",
    split,
    "git cherry-pick dev",
    (e) =>
      e.s.branch === "main" &&
      e.files.pay === "Pay" &&
      e.files.app === "New" &&
      tip(e).parents.length === 1,
  ),
  task(
    "Hareket günlüğü|Reflog",
    "HEAD önceki konumlarını hatırlar. Silinen Update kaydını günlükte bul.|HEAD remembers previous positions. Find Update in its movement log.",
    two + ";git reset --hard HEAD~1",
    "git reflog",
    read("reflog", "Update"),
  ),
  task(
    "Daldan ayrıl|Detach HEAD",
    "Eski kaydı dalları hareket ettirmeden aç. Hello sürümüne git.|Inspect the Hello snapshot without moving a branch.",
    two,
    "git switch --detach HEAD~1",
    (e) =>
      e.s.detached && e.files.app === "Hello" && e.s.branches.main !== e.id,
  ),
  task(
    "Bağlantıyı kur|Reconnect",
    "Bağımsız HEAD üzerinde çalışmanı korumak için rescue dalına bağlan.|Protect detached work by creating and entering rescue.",
    two + ";git checkout HEAD~1",
    "git switch -c rescue",
    (e) => e.s.branch === "rescue" && e.files.app === "Hello",
  ),
  task(
    "Ekibe katıl|Join the team",
    "Klonlama uzak geçmişi yerelde açar. demo deposunun kopyasını al.|Cloning brings remote history home. Copy demo.",
    "",
    cloud,
    (e) =>
      e.s.remote &&
      e.files["README.md"] === "Hello" &&
      e.s.tracking["origin/main"] === e.id,
  ),
  task(
    "Git Flow|Git Flow",
    "Sürümü izole etmek için develop üzerinden release dalı aç.|Isolate a release by branching release off develop.",
    base + ";git switch -c develop;" + next,
    "git switch -c release",
    (e) => e.s.branch === "release" && e.id === e.s.branches.develop,
  ),
  task(
    "GitHub Flow|GitHub Flow",
    "Kısa ömürlü dev dalını inceleme için origin üzerine gönder.|Publish short-lived dev to origin for review.",
    cloud + ";" + feature,
    "git push -u origin dev",
    (e) => e.s.upstream.dev && e.s.upstream.dev === e.s.branches.dev,
  ),
  task(
    "Küçük teslim|Trunk-based development",
    "Küçük Code değişikliğini doğrudan ana dala gönder.|Ship the small Code change directly on main.",
    cloud + ";" + local,
    "git push",
    (e) => e.files.app === "Code" && e.id === e.s.upstream.main,
  ),
  task(
    "Kod inceleme|Code review",
    "Önce dev farkını incele. review komutu ekip onayını canlandırır.|Inspect the dev diff first. review simulates team approval.",
    fork,
    "git diff main dev;review",
    (e) => e.s.reviewed === e.id && read("diff", "+ Pay")(e),
  ),
  task(
    "Onaylı PR|Approved PR",
    "Onaylanan dev dalını ayrı bir birleşim kaydıyla main içine al.|Merge the approved dev into main with an explicit merge commit.",
    fork + ";review;git switch main",
    "git merge --no-ff dev",
    (e) => merged(e) && tip(e).parents[1] === e.s.reviewed,
  ),
  task(
    "Sürüm adayı|Release candidate",
    "Test ekibinin sabit bir adresi olsun. release dalında rc1 etiketi oluştur.|Give QA a stable target. Tag the release branch rc1.",
    two + ";git switch -c release",
    "git tag rc1",
    (e) => e.s.tags.rc1 && e.s.tags.rc1 === e.s.branches.release,
  ),
  task(
    "Acil düzeltme|Urgent fix",
    "Yeni geliştirme devam ediyor. v1 sürümünden hotfix dalına geç.|Feature work continues. Branch hotfix from v1.",
    base + ";git tag v1;" + next,
    "git switch -c hotfix v1",
    (e) => e.s.branch === "hotfix" && e.id === e.s.tags.v1,
  ),
  task(
    "Blob|Blob",
    "Blob tek dosyanın içeriğidir. HEAD içindeki app nesnesini oku.|A blob holds file content. Read app at HEAD.",
    base,
    "git cat-file -p HEAD:app",
    (e) => e.s.observed === "Hello" && e.s.lastRead === "cat-file",
  ),
  task(
    "Dosya ağacı|Tree",
    "Tree dosya adlarını nesne kimliklerine bağlar. Kök ağacı aç.|A tree maps names to object IDs. Open the root tree.",
    base,
    "git cat-file -p HEAD^{tree}",
    read("cat-file", "100644"),
  ),
  task(
    "Commit nesnesi|Commit object",
    "Bir kayıt ağaca ve ebeveynlerine bağlanır. Update nesnesindeki alanları oku.|A commit links a tree and parents. Inspect the Update object.",
    two,
    "git cat-file -p HEAD",
    read("cat-file", '"tree"'),
  ),
  task(
    "Tam kimlik|Full hash",
    "HEAD işaretçisini tam nesne kimliğine çevir.|Resolve HEAD into its full object ID.",
    base,
    "git rev-parse HEAD",
    (e) => e.id && e.s.lastRead === "rev-parse" && e.s.observed === e.id,
  ),
  task(
    "İkinci ebeveyn|Second parent",
    "Birleşimin ikinci ebeveyni gelen daldır. Kimliğini bul.|The incoming branch is the second parent. Find its ID.",
    split + ";git merge dev",
    "git rev-parse HEAD^2",
    (e) => e.s.observed === e.s.branches.dev && e.s.lastRead === "rev-parse",
  ),
  task(
    "Uzak işaretçi|Remote ref",
    "Yerel dalı oynatmadan origin/main bilgisini güncelle.|Refresh origin/main without moving local main.",
    cloud + ";peer",
    "git fetch",
    (e) =>
      e.s.tracking["origin/main"] === e.s.upstream.main &&
      !e.files["team.txt"] &&
      e.id,
  ),
  task(
    "İlk ebeveyn|First parent",
    "Önceki anlık görüntünün mesajını ve dosya farkını incele.|Inspect the message and patch of the preceding snapshot.",
    two,
    "git show HEAD~1",
    read("show", "+ Hello"),
  ),
  task(
    "Kurtarma dalı|Recovery ref",
    "Geçmişten düşen Update kaydına backup işaretçisi ekle.|Point backup at the unreachable Update commit.",
    two + ";git reset --hard HEAD~1",
    "git reflog;git branch backup HEAD@{1}",
    (e) => e.s.commits[e.s.branches.backup]?.message === "Update",
  ),
];
