import { auth, database } from "./firebase.js";
import { onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { ref as dbRef, get, update, serverTimestamp, onValue, push, set } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const header = document.querySelector(".topbar");
const buttonStyle = "border:1px solid #ffffff30;border-radius:12px;padding:9px 12px;background:#24263a;color:#fff;font:inherit;font-size:13px";
const profileButton = document.createElement("button");
profileButton.type = "button";
profileButton.textContent = "پرۆفایل";
profileButton.style.cssText = buttonStyle;
profileButton.hidden = true;
header.append(profileButton);
const navProfileButton = document.getElementById("navProfile");
if (navProfileButton) navProfileButton.onclick = () => openProfile();

const avatarSeeds = [
  ["شێری شاهانە","adventurer","LionKing"],["پڵنگی زێڕین","lorelei","GoldenTiger"],["گورگی شەو","adventurer","NightWolf"],["ڕێویی زیرەک","lorelei","CleverFox"],
  ["پشیلەی جوان","adventurer","CuteCat"],["کەروێشکی سپی","lorelei","WhiteRabbit"],["ورچی دۆستانە","adventurer","FriendlyBear"],["ئەسپە جوانەکە","lorelei","RoyalHorse"],
  ["پەپوولەی جوان","adventurer","Butterfly"],["هەڵۆی ئازا","lorelei","BraveEagle"],["شێری بچووک","adventurer","LittleLion"],["پاندا","lorelei","Panda"],
  ["گوڵی سوور","lorelei","RedRose"],["گوڵی سپی","adventurer","WhiteFlower"],["گوڵی زەرد","lorelei","Sunflower"],["گوڵی شین","adventurer","BlueFlower"],
  ["گوڵی بەهار","lorelei","SpringBloom"],["گوڵی جوان","adventurer","PrettyBlossom"],["گوڵی لاڤەندەر","lorelei","Lavender"],["گوڵی ڕەنگاوڕەنگ","adventurer","RainbowFlower"],
  ["مێسی","adventurer","MessiFan"],["یاریزانی بارسا","lorelei","BarcaStar"],["گەیمەری ئازا","adventurer","BraveGamer"],["شازادە","lorelei","Princess"],
  ["کاروان","adventurer","Karwan"],["دیار","lorelei","Diyar"],["باران","adventurer","Baran"],["ڕۆژین","lorelei","Rojin"],
  ["سیرۆان","adventurer","Sirwan"],["ئارام","lorelei","Aram"],["ژین","adventurer","Zhin"],["هانا","lorelei","Hana"],
  ["کەسایەتی ١","adventurer","Felix"],["کەسایەتی ٢","lorelei","Aneka"],["کەسایەتی ٣","adventurer","Jude"],["کەسایەتی ٤","lorelei","Milo"]
];
const avatarUrl = ([,style,seed]) => "https://api.dicebear.com/9.x/"+style+"/svg?seed="+encodeURIComponent(seed)+"&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf";
const avatarOptions = avatarSeeds.map(item => ({label:item[0],url:avatarUrl(item)}));


let profileLanguage = window.bingoLanguage || "ku";
const profileWords = {
 ar:{profile:"الملف الشخصي",player:"ملف اللاعب",edit:"👤 تعديل الملف الشخصي",friends:"👥 الأصدقاء",transfer:"💸 إرسال الأموال",avatars:"صور الملف الشخصي",choose:"اختر صورتك المفضلة",name:"اسم اللاعب",save:"✓ حفظ",saving:"جارٍ الحفظ...",saved:"تم حفظ ملفك الشخصي ✓",required:"يرجى كتابة اسم اللاعب.",login:"يرجى تسجيل الدخول أولاً.",friendsInfo:"قسم الأصدقاء قيد الإعداد.",transferInfo:"هذا القسم للعرض فقط حتى تجهيز نظام الدفع؛ لا يتم إرسال أي أموال.",avatar:["الأسد الملكي","النمر الذهبي","ذئب الليل","الثعلب الذكي","القطة الجميلة","الأرنب الأبيض","الدب الودود","الحصان الملكي","الفراشة الجميلة","النسر الشجاع","الأسد الصغير","الباندا","الوردة الحمراء","الزهرة البيضاء","عباد الشمس","الزهرة الزرقاء","زهرة الربيع","الزهرة الجميلة","الخزامى","زهرة قوس قزح","ميسي","نجم برشلونة","لاعب شجاع","الأميرة","كاروان","ديار","باران","روجين","سيروان","آرام","ژين","هانا","شخصية ١","شخصية ٢","شخصية ٣","شخصية ٤"]},
 en:{profile:"Profile",player:"Player profile",edit:"👤 Edit profile",friends:"👥 Friends",transfer:"💸 Send money",avatars:"Profile pictures",choose:"Choose your favorite picture",name:"Player name",save:"✓ Save",saving:"Saving...",saved:"Your profile has been saved ✓",required:"Please enter a player name.",login:"Please sign in first.",friendsInfo:"The friends section is coming soon.",transferInfo:"Preview only until payments are ready; no money will be sent.",avatar:["Lion King","Golden Tiger","Night Wolf","Clever Fox","Cute Cat","White Rabbit","Friendly Bear","Royal Horse","Beautiful Butterfly","Brave Eagle","Little Lion","Panda","Red Rose","White Flower","Sunflower","Blue Flower","Spring Bloom","Pretty Blossom","Lavender","Rainbow Flower","Messi","Barcelona Star","Brave Gamer","Princess","Karwan","Diyar","Baran","Rojin","Sirwan","Aram","Zhin","Hana","Character 1","Character 2","Character 3","Character 4"]}
};
function pt(key){const words=profileWords[profileLanguage];if(words&&words[key])return words[key];return ({profile:"پرۆفایل",player:"پرۆفایلی یاریزان",edit:"👤 پرۆفایل",friends:"👥 هاوڕێ",transfer:"💸 ناردنی پارە",avatars:"وێنەی پرۆفایل",choose:"وێنەی دڵخوازت هەڵبژێرە",name:"ناوی یاریزان",save:"✓ پاشەکەوتکردن",saving:"پاشەکەوت دەکرێت...",saved:"پرۆفایلەکەت پاشەکەوت کرا ✓",required:"تکایە ناوی یاریزان بنووسە.",login:"سەرەتا بچۆ ژوورەوە.",friendsInfo:"بەشی هاوڕێکان ئامادە دەکرێت.",transferInfo:"ئەم بەشە تا ئامادەبوونی سیستەمی پارەدان تەنها ڕووکارە؛ هیچ پارەیەک نانێردرێت."})[key];}

let activeUser = null;
let profileData = {};
let stopMessageNotifications = null;
const seenIncomingMessageIds = new Set();

function showMessageToast(message) {
  let toast = document.getElementById("bingoMessageToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "bingoMessageToast";
    toast.style.cssText = "position:fixed;z-index:9999;top:calc(env(safe-area-inset-top,0px) + 12px);left:12px;right:12px;max-width:440px;margin:auto;padding:13px 16px;border:1px solid #b99aff;border-radius:14px;background:#24183d;color:#fff;box-shadow:0 8px 30px #0009;font:inherit;text-align:center";
    document.body.appendChild(toast);
  }
  toast.textContent = "💬 " + message;
  toast.hidden = false;
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => { toast.hidden = true; }, 5000);
}

function startMessageNotifications(user) {
  if (stopMessageNotifications) stopMessageNotifications();
  seenIncomingMessageIds.clear();
  let firstSnapshot = true;
  stopMessageNotifications = onValue(dbRef(database, "messages/" + user.uid), snap => {
    const conversations = snap.val() || {};
    for (const [friendUid, messages] of Object.entries(conversations)) {
      for (const [messageId, message] of Object.entries(messages || {})) {
        if (seenIncomingMessageIds.has(messageId)) continue;
        seenIncomingMessageIds.add(messageId);
        if (!firstSnapshot && message && message.fromUid !== user.uid) {
          const senderName = message.fromName || "هاوڕێکەت";
          showMessageToast(senderName + " نامەیەکی نوێی نارد");
        }
      }
    }
    firstSnapshot = false;
  }, error => console.error("Message notification listener failed:", error));
}


function modal(title, html) {
  const layer = document.createElement("div");
  layer.style.cssText = "position:fixed;inset:0;z-index:120;background:#080911ed;display:grid;place-items:center;padding:14px;overflow:auto";
  layer.innerHTML = '<section style="width:min(100%,460px);max-height:92vh;overflow:auto;background:linear-gradient(160deg,#21183b,#151725 70%);border:1px solid #8b6cff66;border-radius:22px;padding:17px;color:#fff;box-shadow:0 15px 55px #0009"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">'+title+'</h2><button type="button" data-close style="border:0;border-radius:10px;padding:8px 12px;background:#39245f;color:#fff">✕</button></div><div style="margin-top:16px">'+html+'</div></section>';
  document.body.appendChild(layer);
  layer.querySelector("[data-close]").onclick = () => layer.remove();
  layer.addEventListener("click", e => { if (e.target === layer) layer.remove(); });
  return layer;
}
const fieldStyle = "box-sizing:border-box;width:100%;padding:12px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit;margin:8px 0 14px";

async function ensureProfile(user) {
  const node = dbRef(database, "profiles/" + user.uid);
  const snapshot = await get(node);
  const saved = snapshot.val() || {};
  const initial = {};
  if (!saved.uid) initial.uid = user.uid;
  if (!saved.displayName) initial.displayName = user.displayName || (user.email ? user.email.split("@")[0] : "یاریزان");
  if (!saved.photoURL && user.photoURL) initial.photoURL = user.photoURL;
  if (Object.keys(initial).length) await update(node, {...initial,updatedAt:serverTimestamp()});
  profileData = {...saved,...initial};
}

function openProfile() {
  if (!activeUser) return alert(pt("login"));
  const photo = profileData.photoURL || avatarOptions[0].url;
  const name = profileData.displayName || activeUser.displayName || "یاریزان";
  const layer = modal(pt("profile"), `
    <div style="text-align:center;margin-bottom:18px">
      <img src="${escapeAttr(photo)}" alt="وێنەی پرۆفایل" style="width:82px;height:82px;border-radius:50%;object-fit:cover;border:3px solid #a98bff;background:#fff">
      <h3 style="margin:9px 0 3px">${escapeAttr(name)}</h3>
      <p style="margin:0;color:#c9baff;font-size:12px">${pt("player")}</p>
    </div>
    <button id="openCharacters" style="width:100%;padding:14px;border:1px solid #a98bff66;border-radius:14px;background:linear-gradient(100deg,#7541c8,#422477);color:#fff;font-weight:900;font-size:16px">${pt("edit")}</button>
    <button id="openFriends" style="width:100%;margin-top:10px;padding:13px;border:1px solid #ffffff25;border-radius:13px;background:#24263a;color:#fff;font-weight:800;font-size:15px">${pt("friends")}</button>
    <button id="openTransfer" style="width:100%;margin-top:10px;padding:13px;border:1px solid #ffffff25;border-radius:13px;background:#24263a;color:#fff;font-weight:800;font-size:15px">${pt("transfer")}</button>
  `);
  layer.querySelector("#openCharacters").onclick = () => { layer.remove(); openCharacterEditor(); };
  layer.querySelector("#openFriends").onclick = () => { layer.remove(); openFriends(); };
  layer.querySelector("#openTransfer").onclick = () => {
    modal(pt("transfer"), '<p style="text-align:center;color:#eee">'+pt("transferInfo")+'</p>');
  };
}

function openCharacterEditor() {
  if (!activeUser) return alert(pt("login"));
  const current = profileData.photoURL || avatarOptions[0].url;
  const layer = modal(pt("avatars"), `
    <div style="text-align:center;margin-bottom:13px">
      <img id="chosenAvatar" src="${escapeAttr(current)}" alt="وێنەی پرۆفایل" style="width:88px;height:88px;border-radius:50%;object-fit:cover;border:3px solid #a98bff;background:#fff;box-shadow:0 0 25px #8b5cff88">
      <p style="font-size:12px;color:#c9baff;margin:9px 0 0">${pt("choose")}</p>
    </div>
    <label>${pt("name")}</label><input id="myName" maxlength="40" value="${escapeAttr(profileData.displayName || activeUser.displayName || "")}" style="${fieldStyle}">
    <div id="avatarGrid" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;max-height:43vh;overflow:auto;padding:3px"></div>
    <button id="saveProfile" style="width:100%;margin-top:15px;padding:14px;border:0;border-radius:13px;background:linear-gradient(100deg,#9a54ff,#6334d8);color:#fff;font-weight:900;font-size:15px">${pt("save")}</button>
    <p id="profileStatus" role="status" style="font-size:12px;color:#ddd;text-align:center"></p>`);
  let selected = current;
  const grid = layer.querySelector("#avatarGrid");
  avatarOptions.forEach(option => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.setAttribute("aria-label",profileWords[profileLanguage]?.avatar?.[avatarOptions.indexOf(option)] || option.label);
    tile.style.cssText = "position:relative;border:2px solid "+(option.url===selected?"#d3a5ff":"#ffffff25")+";border-radius:15px;padding:4px;background:"+(option.url===selected?"#5933a8":"#25243a")+";min-width:0;aspect-ratio:1";
    const img = document.createElement("img");
    img.src=option.url; img.alt=profileWords[profileLanguage]?.avatar?.[avatarOptions.indexOf(option)] || option.label; img.loading="lazy";
    img.style.cssText="width:100%;height:100%;object-fit:cover;border-radius:10px;background:#fff";
    tile.appendChild(img);
    if(option.url===selected){const mark=document.createElement("span");mark.textContent="✓";mark.style.cssText="position:absolute;top:3px;right:3px;background:#8c4dff;color:white;border-radius:50%;width:22px;height:22px;display:grid;place-items:center;font-weight:900";tile.appendChild(mark);}
    tile.onclick=()=>{
      selected=option.url;
      layer.querySelector("#chosenAvatar").src=selected;
      [...grid.children].forEach((el,index)=>{
        const active=avatarOptions[index].url===selected;
        el.style.borderColor=active?"#d3a5ff":"#ffffff25";
        el.style.background=active?"#5933a8":"#25243a";
        const old=el.querySelector("span"); if(old) old.remove();
        if(active){const mark=document.createElement("span");mark.textContent="✓";mark.style.cssText="position:absolute;top:3px;right:3px;background:#8c4dff;color:white;border-radius:50%;width:22px;height:22px;display:grid;place-items:center;font-weight:900";el.appendChild(mark);}
      });
    };
    grid.appendChild(tile);
  });
  layer.querySelector("#saveProfile").onclick=async()=>{
    const save=layer.querySelector("#saveProfile"),status=layer.querySelector("#profileStatus");
    const name=layer.querySelector("#myName").value.trim();
    if(!name){status.textContent=pt("required");return;}
    save.disabled=true;status.textContent=pt("saving");
    try{
      await updateProfile(activeUser,{displayName:name,photoURL:selected});
      await update(dbRef(database,"profiles/"+activeUser.uid),{uid:activeUser.uid,displayName:name,photoURL:selected,updatedAt:serverTimestamp()});
      profileData={...profileData,displayName:name,photoURL:selected};
      status.textContent=pt("saved");
      setTimeout(()=>layer.remove(),700);
    }catch(error){status.textContent="هەڵە ڕوویدا: "+(error.code||error.message);}
    finally{save.disabled=false;}
  };
}

function escapeAttr(value) {
  return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}


profileButton.onclick=openProfile;
onAuthStateChanged(auth,async user=>{
  activeUser=user;
  profileButton.hidden=true;
  if (navProfileButton) navProfileButton.hidden=false;
  if(stopMessageNotifications){stopMessageNotifications();stopMessageNotifications=null;}
  seenIncomingMessageIds.clear();
  if(!user){profileData={};return;}
  try{
    await ensureProfile(user);
    profileButton.textContent=pt("profile");
  const navLabel=document.getElementById("navProfileText");if(navLabel)navLabel.textContent=pt("profile");
    startMessageNotifications(user);
  }catch(error){console.error("BINGO profile setup failed:",error);}
});


async function openFriends() {
  if (!activeUser) return alert(pt("login"));
  const isEn=profileLanguage==="en", isAr=profileLanguage==="ar";
  const words=isAr
    ? {search:"بحث عن لاعب بالاسم",find:"بحث",requests:"الطلبات",friends:"الأصدقاء",send:"إضافة صديق",sent:"تم إرسال الطلب",none:"لم يتم العثور على لاعبين",incoming:"طلبات واردة",accept:"قبول",reject:"رفض",empty:"لا توجد طلبات",noFriends:"لا يوجد أصدقاء بعد",message:"رسالة",write:"اكتب رسالتك...",sendMessage:"إرسال",you:"أنت",error:"حدث خطأ"}
    : isEn
    ? {search:"Search player by name",find:"Search",requests:"Requests",friends:"Friends",send:"Add friend",sent:"Request sent",none:"No players found",incoming:"Incoming requests",accept:"Accept",reject:"Decline",empty:"No requests",noFriends:"No friends yet",message:"Message",write:"Write a message...",sendMessage:"Send",you:"You",error:"Something went wrong"}
    : {search:"بە ناوی یاریزان بگەڕێ",find:"گەڕان",requests:"داواکارییەکان",friends:"هاوڕێکان",send:"زیادکردنی هاوڕێ",sent:"داواکاری نێردرا",none:"یاریزان نەدۆزرایەوە",incoming:"داواکارییە هاتووەکان",accept:"قبوڵکردن",reject:"ڕەتکردنەوە",empty:"داواکاری نییە",noFriends:"هێشتا هاوڕێت نییە",message:"نامە",write:"نامەکەت بنووسە...",sendMessage:"ناردن",you:"تۆ",error:"هەڵە ڕوویدا"};

  const layer=modal(pt("friends"),
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:12px">'+
    '<button id="tabFriends" style="padding:10px 4px;border:1px solid #ffffff25;border-radius:10px;background:#7541c8;color:#fff">'+words.friends+'</button>'+
    '<button id="tabRequests" style="padding:10px 4px;border:1px solid #ffffff25;border-radius:10px;background:#24263a;color:#fff">'+words.requests+'</button>'+
    '<button id="tabSearch" style="padding:10px 4px;border:1px solid #ffffff25;border-radius:10px;background:#24263a;color:#fff">'+words.find+'</button></div>'+
    '<div id="friendsResults"></div>');
  const results=layer.querySelector("#friendsResults");
  const tabs=[layer.querySelector("#tabFriends"),layer.querySelector("#tabRequests"),layer.querySelector("#tabSearch")];
  function selectTab(active){tabs.forEach((b,i)=>{b.style.background=i===active?"#7541c8":"#24263a";});}
  function playerRow(p, actionLabel, action) {
    const row=document.createElement("div");
    row.style.cssText="display:flex;align-items:center;gap:9px;padding:9px;margin:7px 0;border:1px solid #ffffff20;border-radius:12px;background:#24263a";
    const img=document.createElement("img");img.src=p.photoURL||avatarOptions[0].url;img.alt="";img.style.cssText="width:42px;height:42px;border-radius:50%;object-fit:cover;background:#fff";
    const name=document.createElement("strong");name.textContent=p.displayName||"Player";name.style.flex="1";
    row.append(img,name);
    if(actionLabel){const btn=document.createElement("button");btn.textContent=actionLabel;btn.style.cssText="padding:9px;border:0;border-radius:9px;background:#7541c8;color:#fff";btn.onclick=action;row.append(btn);}
    return row;
  }

  async function showFriends(){
    selectTab(0);results.textContent="…";
    try{
      const profilesSnap=await get(dbRef(database,"profiles"));
      const profiles=profilesSnap.val()||{};
      const ids=Object.keys(profiles).filter(uid=>uid!==activeUser.uid);
      const ownSnap=await get(dbRef(database,"friendRequests/"+activeUser.uid));
      const ownRequests=ownSnap.val()||{};
      const accepted=new Set();
      Object.entries(ownRequests).forEach(([uid,r])=>{if(r&&r.status==="accepted")accepted.add(uid);});
      const outgoing=await Promise.all(ids.map(async uid=>{
        try{const s=await get(dbRef(database,"friendRequests/"+uid+"/"+activeUser.uid));const r=s.val();return r&&r.status==="accepted"?uid:null;}catch(e){return null;}
      }));
      outgoing.filter(Boolean).forEach(uid=>accepted.add(uid));
      results.innerHTML="";
      if(!accepted.size){results.textContent=words.noFriends;return;}
      for(const uid of accepted){
        const p=profiles[uid]||{};
        const row=playerRow(p,words.message,()=>openChat(uid,p));
        try {
          const [messagesSnap, readAt] = await Promise.all([
            get(dbRef(database,"messages/"+activeUser.uid+"/"+uid)),
            Promise.resolve(Number(profileData.messageReads?.[uid]||0))
          ]);
          const messages=messagesSnap.val()||{};
          const unread=Object.values(messages).filter(m=>m&&m.fromUid===uid&&Number(m.createdAt||0)>readAt).length;
          if(unread){
            const badge=document.createElement("span");
            badge.textContent=String(unread);
            badge.setAttribute("aria-label",unread+" unread messages");
            badge.style.cssText="min-width:22px;height:22px;padding:0 5px;border-radius:20px;background:#e53965;color:white;display:grid;place-items:center;font-size:12px;font-weight:900";
            row.insertBefore(badge,row.lastChild);
          }
        } catch(e) { console.warn("Unread count unavailable:",e); }
        results.appendChild(row);
      }
    }catch(e){results.textContent=words.error;console.error("Friend list failed",e);}
  }

  async function showRequests(){
    selectTab(1);results.textContent="…";
    try{
      const snap=await get(dbRef(database,"friendRequests/"+activeUser.uid)), requests=snap.val()||{};
      const pending=Object.entries(requests).filter(([,r])=>r&&r.status==="pending");
      results.innerHTML="<strong>"+words.incoming+"</strong>";
      if(!pending.length){results.innerHTML+="<p>"+words.empty+"</p>";return;}
      for(const [fromUid,r] of pending){
        const row=document.createElement("div");row.style.cssText="display:flex;align-items:center;gap:8px;padding:9px;margin:7px 0;border:1px solid #ffffff20;border-radius:12px;background:#24263a";
        const name=document.createElement("strong");name.textContent=r.fromName||"Player";name.style.flex="1";
        const accept=document.createElement("button");accept.textContent=words.accept;accept.style.cssText="padding:8px;border:0;border-radius:8px;background:#267d73;color:white";
        const reject=document.createElement("button");reject.textContent=words.reject;reject.style.cssText="padding:8px;border:0;border-radius:8px;background:#633747;color:white";
        accept.onclick=async()=>{accept.disabled=true;try{await update(dbRef(database,"friendRequests/"+activeUser.uid+"/"+fromUid),{status:"accepted",respondedAt:Date.now()});row.remove();}catch(e){accept.disabled=false;alert(words.error);}};
        reject.onclick=async()=>{reject.disabled=true;try{await update(dbRef(database,"friendRequests/"+activeUser.uid+"/"+fromUid),{status:"declined",respondedAt:Date.now()});row.remove();}catch(e){reject.disabled=false;alert(words.error);}};
        row.append(name,accept,reject);results.appendChild(row);
      }
    }catch(e){results.textContent=words.error;console.error(e);}
  }

  function showSearch(){
    selectTab(2);
    results.innerHTML='<input id="friendSearch" placeholder="'+words.search+'" style="'+fieldStyle+'"><button id="findPlayers" style="width:100%;padding:11px;border:0;border-radius:11px;background:#7541c8;color:#fff">'+words.find+'</button><div id="searchResults"></div>';
    const searchResults=results.querySelector("#searchResults");
    results.querySelector("#findPlayers").onclick=async()=>{
      const term=results.querySelector("#friendSearch").value.trim().toLocaleLowerCase();
      if(!term){searchResults.textContent=words.none;return;}
      searchResults.textContent="…";
      try{
        const snap=await get(dbRef(database,"profiles")),users=snap.val()||{};
        const matches=Object.entries(users).filter(([uid,p])=>uid!==activeUser.uid&&p&&String(p.displayName||"").toLocaleLowerCase().includes(term)).slice(0,20);
        searchResults.innerHTML="";
        if(!matches.length){searchResults.textContent=words.none;return;}
        for(const [uid,p] of matches){
          const row=playerRow(p,words.send,async()=>{
            const btn=row.querySelector("button");btn.disabled=true;
            try{await update(dbRef(database,"friendRequests/"+uid+"/"+activeUser.uid),{fromUid:activeUser.uid,fromName:profileData.displayName||activeUser.displayName||"Player",fromPhoto:profileData.photoURL||"",toUid:uid,status:"pending",createdAt:Date.now()});btn.textContent=words.sent;}
            catch(e){btn.disabled=false;btn.textContent=words.error;console.error(e);}
          });
          searchResults.appendChild(row);
        }
      }catch(e){searchResults.textContent=words.error;console.error(e);}
    };
  }

  function openChat(friendUid,friendProfile){
    const chat=modal(words.message,
      '<div id="chatMessages" style="height:48vh;overflow:auto;padding:8px;border:1px solid #ffffff20;border-radius:12px;background:#10111a"></div>'+
      '<div style="display:flex;gap:7px;margin-top:10px"><input id="chatInput" maxlength="1000" placeholder="'+words.write+'" style="'+fieldStyle+';margin:0;flex:1;min-width:0"><button id="chatSend" style="padding:10px 13px;border:0;border-radius:10px;background:#7541c8;color:#fff">'+words.sendMessage+'</button></div>');
    chat.querySelector("h2").textContent=friendProfile.displayName||words.message;
    const box=chat.querySelector("#chatMessages");
    const input=chat.querySelector("#chatInput");
    const send=chat.querySelector("#chatSend");
    let incoming=[],outgoing=[];
    const readAt=Date.now();
    profileData.messageReads={...(profileData.messageReads||{}),[friendUid]:readAt};
    update(dbRef(database,"profiles/"+activeUser.uid),{["messageReads/"+friendUid]:readAt}).catch(e=>console.warn("Could not mark messages read:",e));
    function renderMessages(){
      const all=[...incoming,...outgoing].sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
      box.innerHTML="";
      all.forEach(m=>{
        const bubble=document.createElement("div");
        bubble.textContent=(m.fromUid===activeUser.uid?words.you+": ":"")+(m.text||"");
        bubble.style.cssText="max-width:85%;margin:7px 0;padding:9px 11px;border-radius:12px;background:"+(m.fromUid===activeUser.uid?"#563b91":"#292b3d")+";margin-"+(m.fromUid===activeUser.uid?"left":"right")+":auto;overflow-wrap:anywhere";
        box.appendChild(bubble);
      });
      box.scrollTop=box.scrollHeight;
    }
    const stopIncoming=onValue(dbRef(database,"messages/"+activeUser.uid+"/"+friendUid),snap=>{incoming=Object.values(snap.val()||{});renderMessages();});
    const stopOutgoing=onValue(dbRef(database,"messages/"+friendUid+"/"+activeUser.uid),snap=>{outgoing=Object.values(snap.val()||{});renderMessages();});
    chat.querySelector("[data-close]").addEventListener("click",()=>{stopIncoming();stopOutgoing();},{once:true});
    send.onclick=async()=>{
      const text=input.value.trim();if(!text)return;
      send.disabled=true;
      try{
        const messageRef=push(dbRef(database,"messages/"+friendUid+"/"+activeUser.uid));
        await set(messageRef,{fromUid:activeUser.uid,toUid:friendUid,text,createdAt:Date.now()});
        input.value="";
      }catch(e){alert(words.error+" ("+(e.code||e.message||"unknown")+")");console.error("Message send failed",e);}
      finally{send.disabled=false;}
    };
    input.addEventListener("keydown",e=>{if(e.key==="Enter")send.click();});
  }

  layer.querySelector("#tabFriends").onclick=showFriends;
  layer.querySelector("#tabRequests").onclick=showRequests;
  layer.querySelector("#tabSearch").onclick=showSearch;
  await showFriends();
}

window.addEventListener("bingo-language-change",e=>{profileLanguage=e.detail?.language||"ku";profileButton.textContent=pt("profile");});
