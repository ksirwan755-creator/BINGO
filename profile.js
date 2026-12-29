import { auth, database } from "./firebase.js";
import { onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { ref as dbRef, get, update, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const header = document.querySelector(".topbar");
const buttonStyle = "border:1px solid #ffffff30;border-radius:12px;padding:9px 12px;background:#24263a;color:#fff;font:inherit;font-size:13px";
const profileButton = document.createElement("button");
profileButton.type = "button";
profileButton.textContent = "پرۆفایل";
profileButton.style.cssText = buttonStyle;
header.append(profileButton);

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

let activeUser = null;
let profileData = {};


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
  if (!activeUser) return alert("سەرەتا بچۆ ژوورەوە.");
  const photo = profileData.photoURL || avatarOptions[0].url;
  const name = profileData.displayName || activeUser.displayName || "یاریزان";
  const layer = modal("پرۆفایل", `
    <div style="text-align:center;margin-bottom:18px">
      <img src="${escapeAttr(photo)}" alt="وێنەی پرۆفایل" style="width:82px;height:82px;border-radius:50%;object-fit:cover;border:3px solid #a98bff;background:#fff">
      <h3 style="margin:9px 0 3px">${escapeAttr(name)}</h3>
      <p style="margin:0;color:#c9baff;font-size:12px">پرۆفایلی یاریزان</p>
    </div>
    <button id="openCharacters" style="width:100%;padding:14px;border:1px solid #a98bff66;border-radius:14px;background:linear-gradient(100deg,#7541c8,#422477);color:#fff;font-weight:900;font-size:16px">🎭 جديد — ٣٦ کەسایەتی و گۆڕینی ناو</button>
    <button id="openFriends" style="width:100%;margin-top:10px;padding:13px;border:1px solid #ffffff25;border-radius:13px;background:#24263a;color:#fff;font-weight:800;font-size:15px">👥 هاوڕێ</button>
    <button id="openTransfer" style="width:100%;margin-top:10px;padding:13px;border:1px solid #ffffff25;border-radius:13px;background:#24263a;color:#fff;font-weight:800;font-size:15px">💸 ناردنی پارە</button>
  `);
  layer.querySelector("#openCharacters").onclick = () => { layer.remove(); openCharacterEditor(); };
  layer.querySelector("#openFriends").onclick = () => {
    const panel = modal("👥 هاوڕێ", '<p style="text-align:center;color:#eee">بەشی هاوڕێکان ئامادە دەکرێت.</p>');
  };
  layer.querySelector("#openTransfer").onclick = () => {
    modal("💸 ناردنی پارە", '<p style="text-align:center;color:#eee">ئەم بەشە تا ئامادەبوونی سیستەمی پارەدان تەنها ڕووکارە؛ هیچ پارەیەک نانێردرێت.</p>');
  };
}

function openCharacterEditor() {
  if (!activeUser) return alert("سەرەتا بچۆ ژوورەوە.");
  const current = profileData.photoURL || avatarOptions[0].url;
  const layer = modal("وێنەی پرۆفایل", `
    <div style="text-align:center;margin-bottom:13px">
      <img id="chosenAvatar" src="${escapeAttr(current)}" alt="وێنەی پرۆفایل" style="width:88px;height:88px;border-radius:50%;object-fit:cover;border:3px solid #a98bff;background:#fff;box-shadow:0 0 25px #8b5cff88">
      <p style="font-size:12px;color:#c9baff;margin:9px 0 0">وێنەی دڵخوازت هەڵبژێرە</p>
    </div>
    <label>ناوی یاریزان</label><input id="myName" maxlength="40" value="${escapeAttr(profileData.displayName || activeUser.displayName || "")}" style="${fieldStyle}">
    <div id="avatarGrid" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;max-height:43vh;overflow:auto;padding:3px"></div>
    <button id="saveProfile" style="width:100%;margin-top:15px;padding:14px;border:0;border-radius:13px;background:linear-gradient(100deg,#9a54ff,#6334d8);color:#fff;font-weight:900;font-size:15px">✓ پاشەکەوتکردن</button>
    <p id="profileStatus" role="status" style="font-size:12px;color:#ddd;text-align:center"></p>`);
  let selected = current;
  const grid = layer.querySelector("#avatarGrid");
  avatarOptions.forEach(option => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.setAttribute("aria-label",option.label);
    tile.style.cssText = "position:relative;border:2px solid "+(option.url===selected?"#d3a5ff":"#ffffff25")+";border-radius:15px;padding:4px;background:"+(option.url===selected?"#5933a8":"#25243a")+";min-width:0;aspect-ratio:1";
    const img = document.createElement("img");
    img.src=option.url; img.alt=option.label; img.loading="lazy";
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
    if(!name){status.textContent="تکایە ناوی یاریزان بنووسە.";return;}
    save.disabled=true;status.textContent="پاشەکەوت دەکرێت...";
    try{
      await updateProfile(activeUser,{displayName:name,photoURL:selected});
      await update(dbRef(database,"profiles/"+activeUser.uid),{uid:activeUser.uid,displayName:name,photoURL:selected,updatedAt:serverTimestamp()});
      profileData={...profileData,displayName:name,photoURL:selected};
      status.textContent="پرۆفایلەکەت پاشەکەوت کرا ✓";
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
  profileButton.hidden=!user;
  if(!user){profileData={};return;}
  try{
    await ensureProfile(user);
    profileButton.textContent="پرۆفایل";
  }catch(error){console.error("BINGO profile setup failed:",error);}
});
