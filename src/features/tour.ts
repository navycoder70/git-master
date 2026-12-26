export const tour = [
  [
    "git init",
    "Klasörünü bir Git deposuna dönüştür.",
    "Turn your folder into a Git repository.",
  ],
  [
    "echo Hello > app",
    "app dosyasına Hello yaz.",
    "Create app with the text Hello.",
  ],
  [
    "git add .",
    "Dosyayı sonraki kayda hazırla.",
    "Stage the file for the next snapshot.",
  ],
  [
    "git commit -m Start",
    "İlk anlık görüntüyü kaydet.",
    "Save your first snapshot.",
  ],
  [
    "git remote add origin demo",
    "Deneme sunucusuna origin adını ver.",
    "Name the practice server origin.",
  ],
  [
    "git push -u origin main",
    "İlk kaydı uzak depoya gönder.",
    "Send your first commit to the remote.",
  ],
  [
    "peer",
    "Ekip arkadaşın Ada da aynı dala bir kayıt göndersin.",
    "Let teammate Ada push a change to the same branch.",
  ],
  [
    "echo Code > app",
    "Sen de kendi dosyanı değiştir.",
    "Make an edit to your own file.",
  ],
  ["git add .", "Değişikliğini seç.", "Select your edit."],
  [
    "git commit -m Code",
    "Değişikliğini yerel geçmişe ekle.",
    "Record the change in your local history.",
  ],
  [
    "git push",
    "Şimdi göndermeyi dene. Ada senden önce davrandığı için push reddedilecek.",
    "Try pushing now. It will be rejected because Ada pushed first.",
  ],
  [
    "git pull",
    "Ada’nın kaydıyla kendi kaydını birleştir. İki çizgi tek kayıtta buluşacak.",
    "Merge Ada’s work with yours. Two lines will meet at one commit.",
  ],
  [
    "git push",
    "İki çalışmayı da sunucuya gönder.",
    "Publish both changes together.",
  ],
];
export const sample =
  "git init;echo Hello > README.md;git add .;git commit -m Init;echo blue > theme.css;git add .;git commit -m Theme;git switch -c dev;echo login > auth.ts;git add .;git commit -m Login;echo session > api.ts;git add .;git commit -m API;git switch main;echo Guide >> README.md;git add .;git commit -m Docs;git remote add origin demo;git push";
