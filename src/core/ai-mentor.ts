import { Engine, ancestry } from "./git-engine";
import { changes } from "./virtual-file-system";
export const errors: Record<string, string[]> = {
  init: ["Önce git init ile bir depo aç.", "Start a repository with git init."],
  unknown: [
    "Komut tanınmadı. Komutlar bölümünden bir örnek seç.",
    "Unknown command. Pick an example in Commands.",
  ],
  syntax: [
    "Parametreleri ve tırnakları kontrol et. Burada yalnızca desteklenen komutlar çalışır.",
    "Check arguments and quotes. Only the listed commands work here.",
  ],
  ref: [
    "Kayıt veya dal bulunamadı. Dal adlarını ve geçmişi kontrol et.",
    "Missing commit or branch. Check branch names and history.",
  ],
  name: [
    "Geçerli bir göreli yol veya dal adı kullan.",
    "Use a valid relative path or branch name.",
  ],
  remote: [
    "Önce demo deposunu bağla ve dalda bir kayıt oluştur.",
    "Connect demo first and create a commit on a branch.",
  ],
  dirty: [
    "Önce değişikliklerini kaydet veya git stash ile sakla.",
    "Commit or stash your changes first.",
  ],
  empty: [
    "Kaydedilecek değişiklik yok. Dosyayı değiştir ve git add ile hazırla.",
    "No changes to record. Edit a file and stage with git add.",
  ],
  exists: [
    "Bu isim kullanımda. Başka bir ad seç.",
    "Name already in use. Choose another.",
  ],
  file: [
    "Yol bulunamadı. ls ile dosyaları kontrol et.",
    "Path not found. Check files with ls.",
  ],
  conflict: [
    "Çakışan dosyayı düzenle, işaretleri kaldır ve git add ile hazırla.",
    "Edit the conflicted file, remove markers and stage with git add.",
  ],
  overlap: [
    "Bu işlem otomatik uygulanamıyor. Durum korundu. Basit bir dal birleştirmesi dene.",
    "Cannot replay automatically. State preserved. Try a simple branch merge.",
  ],
  diverged: [
    "Push reddedildi. Uzaktaki yeni kayıt sende yok. Önce git pull ile iki geçmişi birleştir.",
    "Push rejected. You lack the remote update. Run git pull to combine both histories first.",
  ],
  clone: [
    "Yalnız demo desteklenir. Klonlama boş bir alan gerektirir.",
    "Only demo is supported. Clone into an empty workspace.",
  ],
  unmerged: [
    "Bu dalda aktarılmamış kayıtlar var. Önce birleştir.",
    "The branch has unmerged work. Merge first.",
  ],
  limit: ["Küçük metin dosyaları kullan.", "Use smaller text files."],
  storage: ["Tarayıcı kayıt alanını kontrol et.", "Check browser storage."],
};
export const tips = {
  init: [
    "git init",
    "Bu klasörde geçmiş tutmaya başla.",
    "Start tracking history in this folder.",
  ],
  edit: [
    "echo Hello > app",
    "app dosyasına Hello yaz.",
    "Write Hello into app.",
  ],
  add: [
    "git add .",
    "Değişiklikleri bir sonraki kayıt için seç.",
    "Select changes for the next snapshot.",
  ],
  commit: [
    "git commit -m Update",
    "Hazırlanan içeriği yeni bir kayıtla sakla.",
    "Save the staged snapshot as a new commit.",
  ],
  remote: [
    "git remote add origin demo",
    "Yerel deneme sunucusuna origin adını ver.",
    "Name the simulated server origin.",
  ],
  pull: [
    "git pull",
    "Uzak kayıtları indir ve dalınla birleştir.",
    "Download remote commits and merge them into your branch.",
  ],
  push: [
    "git push",
    "Dalının yeni kayıtlarını deneme sunucusuna gönder.",
    "Send local commits to the simulated server.",
  ],
  merge: [
    "git merge dev",
    "dev dalındaki çalışmayı main ile birleştir. Grafikte iki yolun buluşmasını izle.",
    "Bring dev into main. Watch the two paths meet in the graph.",
  ],
  log: [
    "git log",
    "Geçmişteki mesajları ve kimlikleri oku.",
    "Read history, messages and IDs.",
  ],
  rescue: [
    "git switch -c rescue",
    "Bağımsız HEAD üzerindeki çalışmanı yeni dala bağla.",
    "Anchor detached work on a new branch.",
  ],
  conflict: [
    "git status",
    "Önce çakışma editöründe bir sonuç seç.",
    "Choose a result in the conflict editor first.",
  ],
};
export type Tip = keyof typeof tips;
export interface Mentor {
  recommend(e: Engine, error: string): Tip;
}
export class LocalMentor implements Mentor {
  recommend(e: Engine, error: string): Tip {
    const s = e.s;
    if (!s.initialized) return "init";
    if (s.conflicts.length) return "conflict";
    if (error === "diverged") return "pull";
    if (
      e.id &&
      s.upstream[s.branch] &&
      !ancestry(s, e.id).includes(s.upstream[s.branch]) &&
      e.clean
    )
      return "pull";
    if (changes(s.index, s.work).length) return "add";
    if (!e.clean || s.merging) return "commit";
    if (!e.id) return "edit";
    if (s.detached) return "rescue";
    if (
      s.branch === "main" &&
      s.branches.dev &&
      !ancestry(s, e.id).includes(s.branches.dev)
    )
      return "merge";
    if (!s.remote) return "remote";
    if (s.upstream[s.branch] !== e.id) return "push";
    return "log";
  }
}
export function validate(value: unknown, allowed: Tip[]): Tip {
  if (
    !value ||
    typeof value !== "object" ||
    Object.keys(value).length !== 1 ||
    !("tip" in value) ||
    !allowed.includes(value.tip as Tip)
  )
    throw Error("response");
  return value.tip as Tip;
}
export class ProxyMentor {
  async choose(url: string, tip: Tip, language: string) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tip, language }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw Error("mentor");
    return validate(await response.json(), [tip, "log"]);
  }
}
export const destructive = (line: string) =>
  /\b(reset\s+--hard|branch\s+-D|rebase\b|commit\s+--amend|rm\s|merge\s+--abort)/.test(
    line,
  );
