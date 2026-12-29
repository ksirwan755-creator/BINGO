import { auth, database, storage } from "./firebase.js";
import { onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { ref as dbRef, set, update, onValue, serverTimestamp, onDisconnect } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";
import { ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

const header = document.querySelector(".topbar");
const profileButton = document.createElement("button");
profileButton.type = "button";
profileButton.textContent = "پرۆفایل";
profileButton.style.cssText = "border:1px solid #ffffff30;border-radius:12px;padding:9px 12px;background:#24263a;color:#fff;font:inherit;font-size:13px";
const playersButton = document.createElement("button");
playersButton.type = "button";
playersButton.textContent = "یاریزانەکان";
playersButton.style.cssText = profileButton.style.cssText;
header.append(profileButton, playersButton);

let activeUser = null;
let profileData = {};
let stopPlayers = null;

function modal(title, html) {
  const layer = document.createElement("div");
  layer.style.cssText = "position:fixed;inset:0;z-index:120;background:#080911ed;display:grid;place-items:center;padding:18px;overflow:auto";
  layer.innerHTML = '<section style="width:min(100%,440px);max-height:90vh;overflow:auto;background:#191b28;border:1px solid #ffffff25;border-radius:20px;padding:20px;color:#fff"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">'+title+'</h2><button type="button" data-close style="border:0;border-radius:9px;padding:8px 12px;background:#292b3b;color:#fff">✕</button></div><div style="margin-top:18px">'+html+'</div></section>';
  document.body.appendChild(layer);
  layer.querySelector("[data-close]").onclick = () => layer.remove();
  layer.addEventListener("click", e => { if (e.target === layer) layer.remove(); });
  return layer;
}
const fieldStyle = "box-sizing:border-box;width:100%;padding:12px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit;margin:8px 0 14px";

async function ensureProfile(user) {
  const node = dbRef(database, "profiles/" + user.uid);
  const name = user.displayName || (user.email ? user.email.split("@")[0] : "یاریزان");
  await set(node, {
    uid: user.uid,
    displayName: name,
    photoURL: user.photoURL || "",
    updatedAt: serverTimestamp()
  });
}

function openProfile() {
  if (!activeUser) return alert("سەرەتا بچۆ ژوورەوە.");
  const layer = modal("پرۆفایلی من", `
    <div style="text-align:center;margin-bottom:16px">
      <img id="myAvatar" src="${profileData.photoURL || "https://www.gravatar.com/avatar/?d=mp"}" alt="وێنەی پرۆفایل" style="width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid #8b6cff">
    </div>
    <label>ناوی یاریزان</label><input id="myName" maxlength="40" value="${escapeAttr(profileData.displayName || activeUser.displayName || "")}" style="${fieldStyle}">
    <label>وێنەی خۆت هەڵبژێرە</label><input id="myPhoto" type="file" accept="image/*" style="${fieldStyle}">
    <p style="font-size:11px;color:#a2a5b8">تەنها وێنەی JPG، PNG یان WebP تا ٢ مێگابایت.</p>
    <button id="saveProfile" style="width:100%;padding:13px;border:0;border-radius:11px;background:#795be8;color:#fff;font-weight:800">پاشەکەوتکردن</button>
    <p id="profileStatus" role="status" style="font-size:13px;color:#d7d7e2"></p>`);
  const fileInput = layer.querySelector("#myPhoto");
  fileInput.onchange = () => { const file=fileInput.files?.[0]; if(file) layer.querySelector("#myAvatar").src=URL.createObjectURL(file); };
  layer.querySelector("#saveProfile").onclick = async () => {
    const button=layer.querySelector("#saveProfile"), status=layer.querySelector("#profileStatus");
    const name=layer.querySelector("#myName").value.trim(), file=fileInput.files?.[0];
    if(!name) { status.textContent="تکایە ناو بنووسە."; return; }
    if(file && (!file.type.startsWith("image/") || file.size > 2*1024*1024)) { status.textContent="وێنەکە دەبێت جۆری دروست و قەبارەی کەمتر لە ٢ مێگابایت بێت."; return; }
    button.disabled=true; status.textContent="پاشەکەوت دەکرێت...";
    try {
      let photoURL=activeUser.photoURL || "";
      if(file) {
        const path="profilePhotos/"+activeUser.uid+"/avatar";
        const target=storageRef(storage,path);
        await uploadBytes(target,file,{contentType:file.type});
        photoURL=await getDownloadURL(target);
      }
      await updateProfile(activeUser,{displayName:name,photoURL});
      await update(dbRef(database,"profiles/"+activeUser.uid),{displayName:name,photoURL,uid:activeUser.uid,updatedAt:serverTimestamp()});
      profileData={...profileData,displayName:name,photoURL};
      status.textContent="پرۆفایلەکەت بە سەرکەوتوویی پاشەکەوت کرا.";
      setTimeout(()=>layer.remove(),900);
    } catch(error) {
      status.textContent="پاشەکەوت نەکرا: "+(error.code||error.message)+" — ڕێکخستنی Firebase Storage/Database بپشکنە.";
    } finally { button.disabled=false; }
  };
}

function escapeAttr(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function openPlayers() {
  if (!activeUser) return alert("بۆ بینینی یاریزانەکان سەرەتا بچۆ ژوورەوە.");
  const layer=modal("یاریزانەکانی BINGO",'<p id="playersStatus" style="color:#a2a5b8;font-size:13px">لیستەکە بار دەکرێت...</p><div id="playersList"></div>');
  const list=layer.querySelector("#playersList");
  const status=layer.querySelector("#playersStatus");
  if(stopPlayers) stopPlayers();
  stopPlayers=onValue(dbRef(database,"profiles"),snapshot=>{
    const people=[];
    snapshot.forEach(child=>people.push(child.val()));
    people.sort((a,b)=>(a.displayName||"").localeCompare(b.displayName||""));
    status.textContent=people.length ? people.length+" یاریزان تۆمارکراون." : "هێشتا یاریزانێک نییە.";
    list.innerHTML=people.map(p=>'<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #ffffff15"><img src="'+escapeAttr(p.photoURL||"https://www.gravatar.com/avatar/?d=mp")+'" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;background:#292b3b"><strong>'+escapeAttr(p.displayName||"یاریزان")+'</strong></div>').join("");
  },error=>{status.textContent="لیستەکە نەهات: "+(error.code||error.message);});
  layer.querySelector("[data-close]").addEventListener("click",()=>{if(stopPlayers){stopPlayers();stopPlayers=null;}});
}

profileButton.onclick=openProfile;
playersButton.onclick=openPlayers;
onAuthStateChanged(auth, async user=>{
  activeUser=user;
  profileButton.hidden=!user;
  playersButton.hidden=!user;
  if(!user) { profileData={}; if(stopPlayers){stopPlayers();stopPlayers=null;} return; }
  profileButton.textContent=user.displayName ? "پرۆفایل" : "پرۆفایلم";
  try {
    await ensureProfile(user);
    onValue(dbRef(database,"profiles/"+user.uid),snapshot=>{profileData=snapshot.val()||{};},{onlyOnce:true});
    onValue(dbRef(database,".info/connected"),async snap=>{
      if(snap.val()!==true) return;
      const presenceRef=dbRef(database,"presence/"+user.uid);
      await onDisconnect(presenceRef).remove();
      await set(presenceRef,{online:true,lastSeen:serverTimestamp()});
    });
  } catch(error) {
    console.error("BINGO profile sync failed:",error);
  }
});
