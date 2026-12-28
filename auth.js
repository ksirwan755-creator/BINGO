import { auth } from "./firebase.js";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const header = document.querySelector(".topbar");
const signInButton = document.createElement("button");
signInButton.id = "bingoAuthButton";
signInButton.type = "button";
signInButton.textContent = "چوونەژوورەوە";
signInButton.style.cssText = "border:1px solid #ffffff30;border-radius:12px;padding:9px 12px;background:#24263a;color:#fff;font:inherit;font-size:13px";
header.appendChild(signInButton);

let verifier = null;
let confirmation = null;
let modal = null;

function openAuth() {
  if (modal) modal.remove();
  modal = document.createElement("div");
  modal.style.cssText = "position:fixed;inset:0;z-index:100;background:#080911eF;display:grid;place-items:center;padding:18px";
  modal.innerHTML = `
    <section style="width:min(100%,440px);background:#191b28;border:1px solid #ffffff25;border-radius:20px;padding:20px;color:#fff">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2 style="margin:0;font-size:20px">چوونەژوورەوە بە ژمارەی مۆبایل</h2>
        <button id="authClose" type="button" style="border:0;border-radius:9px;padding:8px 12px;background:#292b3b;color:#fff">✕</button>
      </div>
      <p style="color:#b8b9c8;font-size:13px;line-height:1.7">ژمارەکەت بە کۆدی وڵات بنووسە، بۆ نموونە: +9647500000000</p>
      <label for="authPhone">ژمارەی مۆبایل</label>
      <input id="authPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+964..." style="box-sizing:border-box;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
      <div id="bingo-recaptcha" style="margin:8px 0"></div>
      <button id="authSend" type="button" style="width:100%;padding:13px;border:0;border-radius:11px;background:#795be8;color:#fff;font-weight:800">ناردنی کۆدی SMS</button>
      <div id="authCodeArea" hidden>
        <label for="authCode" style="display:block;margin-top:14px">کۆدی ٦ ژمارەیی</label>
        <input id="authCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" style="box-sizing:border-box;width:100%;margin:8px 0 12px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
        <button id="authVerify" type="button" style="width:100%;padding:13px;border:0;border-radius:11px;background:#267d73;color:#fff;font-weight:800">پشتڕاستکردنەوە</button>
      </div>
      <p id="authStatus" role="status" style="color:#d7d7e2;font-size:13px;line-height:1.6"></p>
    </section>`;
  document.body.appendChild(modal);
  modal.querySelector("#authClose").onclick = closeAuth;
  modal.addEventListener("click", e => { if (e.target === modal) closeAuth(); });
  modal.querySelector("#authSend").onclick = sendCode;
  modal.querySelector("#authVerify").onclick = verifyCode;
  try {
    verifier = new RecaptchaVerifier(auth, "bingo-recaptcha", { size: "normal" });
    verifier.render().catch(error => setStatus(error.message));
  } catch (error) {
    setStatus(error.message);
  }
}
function setStatus(message) {
  const node = modal?.querySelector("#authStatus");
  if (node) node.textContent = message;
}
function closeAuth() {
  if (verifier) verifier.clear();
  verifier = null;
  confirmation = null;
  modal?.remove();
  modal = null;
}
async function sendCode() {
  const phone = modal.querySelector("#authPhone").value.trim();
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    setStatus("ژمارەکە بە شێوەی نێودەوڵەتی بنووسە، وەک +9647500000000");
    return;
  }
  const button = modal.querySelector("#authSend");
  button.disabled = true;
  setStatus("کۆدی پشتڕاستکردنەوە دەنێردرێت...");
  try {
    confirmation = await signInWithPhoneNumber(auth, phone, verifier);
    modal.querySelector("#authCodeArea").hidden = false;
    setStatus("کۆدی SMS نێردرا. تکایە کۆدەکە بنووسە.");
  } catch (error) {
    setStatus("ناردنی کۆد سەرکەوتوو نەبوو: " + error.message);
    if (verifier) {
      verifier.clear();
      verifier = new RecaptchaVerifier(auth, "bingo-recaptcha", { size: "normal" });
      verifier.render().catch(() => {});
    }
  } finally {
    button.disabled = false;
  }
}
async function verifyCode() {
  const code = modal.querySelector("#authCode").value.trim();
  if (!/^\d{6}$/.test(code) || !confirmation) {
    setStatus("کۆدی ٦ ژمارەیی دروست بنووسە.");
    return;
  }
  try {
    await confirmation.confirm(code);
    closeAuth();
  } catch (error) {
    setStatus("کۆدەکە دروست نییە یان بەسەرچووە: " + error.message);
  }
}

signInButton.addEventListener("click", async () => {
  if (auth.currentUser) {
    if (confirm("دەتەوێت لە هەژمارەکەت بچیتە دەرەوە؟")) await signOut(auth);
  } else {
    openAuth();
  }
});
onAuthStateChanged(auth, user => {
  signInButton.textContent = user ? "چوونەدەرەوە" : "چوونەژوورەوە";
  signInButton.title = user ? "هەژماری پشتڕاستکراوە" : "بە ژمارەی مۆبایل بچۆ ژوورەوە";
});
