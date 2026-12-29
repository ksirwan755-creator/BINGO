import { auth } from "./firebase.js";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  onAuthStateChanged,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile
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
let authMethod = "email";
let emailMode = "signin";
let authFlowBusy = false;

// Admin access is limited to the verified owner email.
const ADMIN_EMAILS = new Set(["ksirwan755@gmail.com"]);
function applyAdminAccess(user) {
  const allowed = Boolean(user && user.email && user.emailVerified && ADMIN_EMAILS.has(user.email.trim().toLowerCase()));
  window.bingoSetAdminAccess?.(allowed);
}

function openAuth() {
  closeAuth(true);
  modal = document.createElement("div");
  modal.style.cssText = "position:fixed;inset:0;z-index:100;background:#080911eF;display:grid;place-items:center;padding:18px;overflow:auto";
  modal.innerHTML = `
    <section style="width:min(100%,440px);background:#191b28;border:1px solid #ffffff25;border-radius:20px;padding:20px;color:#fff;max-height:90vh;overflow:auto">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2 style="margin:0;font-size:20px">چوونەژوورەوە بۆ BINGO</h2>
        <button id="authClose" type="button" style="border:0;border-radius:9px;padding:8px 12px;background:#292b3b;color:#fff">✕</button>
      </div>
      <div style="display:flex;gap:8px;margin:18px 0 14px">
        <button id="emailTab" type="button" style="flex:1;padding:11px;border:1px solid #795be8;border-radius:10px;background:#795be8;color:#fff;font:inherit">ئیمەیڵ</button>
        <button id="phoneTab" type="button" style="flex:1;padding:11px;border:1px solid #ffffff25;border-radius:10px;background:#24263a;color:#fff;font:inherit">ژمارەی مۆبایل</button>
      </div>
      <div id="emailPanel">
        <p id="emailIntro" style="color:#b8b9c8;font-size:13px;line-height:1.7">بە ئیمەیڵ و وشەی نهێنی بچۆ ژوورەوە.</p>
        <div id="signupFields" hidden>
          <label for="authFirstName">ناو</label>
          <input id="authFirstName" type="text" autocomplete="given-name" placeholder="ناوی خۆت" style="box-sizing:border-box;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
          <label for="authLastName">پاشناو</label>
          <input id="authLastName" type="text" autocomplete="family-name" placeholder="پاشناوی خۆت" style="box-sizing:border-box;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
          <label for="authSignupPhone">ژمارەی مۆبایل</label>
          <input id="authSignupPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+9647500000000" style="box-sizing:border-box;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
        </div>
        <label for="authEmail">ئیمەیڵ</label>
        <input id="authEmail" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" style="box-sizing:border-box;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
        <label for="authPassword">وشەی نهێنی</label>
        <input id="authPassword" type="password" autocomplete="current-password" placeholder="وشەی نهێنی" style="box-sizing:border-box;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
        <div id="confirmPasswordWrap" hidden>
          <label for="authPasswordConfirm">دووبارە وشەی نهێنی</label>
          <input id="authPasswordConfirm" type="password" autocomplete="new-password" placeholder="هەمان وشەی نهێنی دووبارە بنووسە" style="box-sizing:border-box;width:100%;margin:8px 0 14px;padding:13px;border:1px solid #ffffff25;border-radius:11px;background:#10111a;color:#fff;font:inherit">
        </div>
        <button id="emailSubmit" type="button" style="width:100%;padding:13px;border:0;border-radius:11px;background:#795be8;color:#fff;font-weight:800">چوونەژوورەوە</button>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button id="emailMode" type="button" style="border:0;background:transparent;color:#c7baff;font:inherit;font-size:13px">هەژماری نوێ دروست بکە</button>
          <button id="forgotPassword" type="button" style="border:0;background:transparent;color:#b8b9c8;font:inherit;font-size:13px">وشەی نهێنیت لەبیرچووە؟</button>
        </div>
      </div>
      <div id="phonePanel" hidden>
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
      </div>
      <p id="authStatus" role="status" style="color:#d7d7e2;font-size:13px;line-height:1.6"></p>
    </section>`;
  document.body.appendChild(modal);
  modal.querySelector("#authClose").hidden = !auth.currentUser;
  modal.querySelector("#authClose").onclick = () => closeAuth();
  modal.addEventListener("click", e => { if (e.target === modal) closeAuth(); });
  modal.querySelector("#emailTab").onclick = () => switchMethod("email");
  modal.querySelector("#phoneTab").onclick = () => switchMethod("phone");
  modal.querySelector("#emailSubmit").onclick = submitEmail;
  modal.querySelector("#emailMode").onclick = toggleEmailMode;
  modal.querySelector("#forgotPassword").onclick = resetPassword;
  modal.querySelector("#authSend").onclick = sendCode;
  modal.querySelector("#authVerify").onclick = verifyCode;
}
function setStatus(message) {
  const node = modal?.querySelector("#authStatus");
  if (node) node.textContent = message;
}
function closeAuth(force = false) {
  if (!force && !auth.currentUser) return;
  if (verifier) verifier.clear();
  verifier = null;
  confirmation = null;
  modal?.remove();
  modal = null;
}
function switchMethod(method) {
  authMethod = method;
  modal.querySelector("#emailPanel").hidden = method !== "email";
  modal.querySelector("#phonePanel").hidden = method !== "phone";
  modal.querySelector("#emailTab").style.background = method === "email" ? "#795be8" : "#24263a";
  modal.querySelector("#phoneTab").style.background = method === "phone" ? "#795be8" : "#24263a";
  if (method === "phone" && !verifier) {
    try {
      verifier = new RecaptchaVerifier(auth, "bingo-recaptcha", { size: "normal" });
      verifier.render().catch(error => setStatus(error.message));
    } catch (error) { setStatus(error.message); }
  }
  setStatus("");
}
function toggleEmailMode() {
  emailMode = emailMode === "signin" ? "signup" : "signin";
  modal.querySelector("#emailIntro").textContent = emailMode === "signin"
    ? "ئیمەیڵ و وشەی نهێنی بنووسە؛ ڕاستەوخۆ دەچیتە ژوورەوە."
    : "زانیارییەکان پڕ بکەرەوە بۆ دروستکردنی هەژماری نوێ.";
  modal.querySelector("#signupFields").hidden = emailMode !== "signup";
  modal.querySelector("#confirmPasswordWrap").hidden = emailMode !== "signup";
  modal.querySelector("#emailSubmit").textContent = emailMode === "signin" ? "چوونەژوورەوە" : "دروستکردنی هەژمار";
  modal.querySelector("#emailMode").textContent = emailMode === "signin" ? "هەژماری نوێ دروست بکە" : "هەژمارت هەیە؟ بچۆ ژوورەوە";
  modal.querySelector("#forgotPassword").hidden = emailMode !== "signin";
  modal.querySelector("#authPassword").autocomplete = emailMode === "signin" ? "current-password" : "new-password";
  setStatus("");
}
async function submitEmail() {
  const email = modal.querySelector("#authEmail").value.trim();
  const password = modal.querySelector("#authPassword").value;
  const firstName = emailMode === "signup" ? modal.querySelector("#authFirstName").value.trim() : "";
  const lastName = emailMode === "signup" ? modal.querySelector("#authLastName").value.trim() : "";
  const phone = emailMode === "signup" ? modal.querySelector("#authSignupPhone").value.trim() : "";
  const passwordConfirm = emailMode === "signup" ? modal.querySelector("#authPasswordConfirm").value : "";
  if (emailMode === "signup" && (!firstName || !lastName)) return setStatus("تکایە ناو و پاشناو بنووسە.");
  if (emailMode === "signup" && !/^\+[1-9]\d{7,14}$/.test(phone)) return setStatus("ژمارەی مۆبایل بە کۆدی وڵات بنووسە، وەک +9647500000000.");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setStatus("تکایە ئیمەیڵێکی دروست بنووسە.");
  if (password.length < 6) return setStatus("وشەی نهێنی دەبێت لانیکەم ٦ پیت بێت.");
  if (emailMode === "signup" && password !== passwordConfirm) return setStatus("دوو وشەی نهێنییەکە وەک یەک نین.");
  const button = modal.querySelector("#emailSubmit");
  button.disabled = true;
  authFlowBusy = true;
  setStatus("تکایە چاوەڕێ بکە...");
  try {
    if (emailMode === "signup") {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: firstName + " " + lastName });
      await sendEmailVerification(credential.user);
      await signOut(auth);
      emailMode = "signin";
      openAuth();
      setStatus("هەژمارەکەت دروست بوو. لینکێکی پشتڕاستکردنەوەمان بۆ ئیمەیڵەکەت نارد. سەرەتا ئیمەیڵەکەت پشتڕاست بکەرەوە، پاشان بچۆ ژوورەوە.");
      return;
    } else {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      if (!credential.user.emailVerified) {
        try {
          await sendEmailVerification(credential.user);
          await signOut(auth);
          return setStatus("ئیمەیڵەکەت هێشتا پشتڕاست نەکراوەتەوە. داواکاریی ناردنەوەی لینکەکە دووبارە کرا. Inbox و Spam/Junk بپشکنە.");
        } catch (verificationError) {
          await signOut(auth);
          const verificationMessages = {
            "auth/too-many-requests": "داواکاریی ناردن زۆر کراوە. کەمێک چاوەڕێ بکە و دووبارە هەوڵ بدەوە.",
            "auth/network-request-failed": "ئینتەرنێنت کێشەی هەیە. دووبارە هەوڵ بدەوە."
          };
          return setStatus(verificationMessages[verificationError.code] || "ناردنەوەی لینک سەرکەوتوو نەبوو: " + (verificationError.code || verificationError.message));
        }
      }
    }
    closeAuth();
  } catch (error) {
    const messages = {
      "auth/email-already-in-use": "ئەم ئیمەیڵە پێشتر هەژماری هەیە. بچۆ ژوورەوە.",
      "auth/invalid-credential": "ئیمەیڵ یان وشەی نهێنی هەڵەیە.",
      "auth/weak-password": "وشەی نهێنی بەهێزتر هەڵبژێرە.",
      "auth/operation-not-allowed": "چوونەژوورەوە بە ئیمەیڵ لە Firebase چالاک نییە.",
      "auth/network-request-failed": "پەیوەندی ئینتەرنێت کێشەی هەیە."
    };
    setStatus(messages[error.code] || "هەڵە ڕوویدا: " + error.message);
  } finally {
    authFlowBusy = false;
    if (button.isConnected) button.disabled = false;
  }
}
async function resetPassword() {
  const emailInput = modal.querySelector("#authEmail");
  const email = emailInput.value.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return setStatus("تکایە سەرەتا ئیمەیڵێکی دروست بنووسە.");
  }

  const button = modal.querySelector("#forgotPassword");
  button.disabled = true;
  setStatus("داواکاریی گۆڕینی وشەی نهێنی دەنێردرێت...");

  try {
    await sendPasswordResetEmail(auth, email, {
      url: "https://ksirwan755-creator.github.io/BINGO/",
      handleCodeInApp: false
    });
    setStatus("داواکاریی گۆڕینی وشەی نهێنی نێردرا. Inbox و Spam ـی ئیمەیڵەکەت بپشکنە. ئەگەر نامەکە نەهات، دڵنیابە ئەم ئیمەیڵە لە هەژمارەکانی Firebase تۆمارکراوە.");
  } catch (error) {
    const messages = {
      "auth/invalid-email": "شێوەی ئیمەیڵەکە دروست نییە.",
      "auth/user-not-found": "هیچ هەژمارێک بەو ئیمەیڵە نییە.",
      "auth/too-many-requests": "داواکاری زۆر کراوە. کەمێک چاوەڕێ بکە و دووبارە هەوڵ بدەوە.",
      "auth/network-request-failed": "ئینتەرنێتەکەت پەیوەندی نییە.",
      "auth/unauthorized-continue-uri": "ناونیشانی گەڕانەوە لە Firebase ڕێگەپێدراو نییە. Authorized domains بپشکنە.",
      "auth/invalid-continue-uri": "لینکی گەڕانەوە دروست نییە."
    };
    setStatus(messages[error.code] || "ناردنی داواکاری سەرکەوتوو نەبوو: " + (error.code || error.message));
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}
async function sendCode() {
  const phone = modal.querySelector("#authPhone").value.trim();
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) return setStatus("ژمارەکە بە شێوەی نێودەوڵەتی بنووسە، وەک +9647500000000");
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
  } finally { button.disabled = false; }
}
async function verifyCode() {
  const code = modal.querySelector("#authCode").value.trim();
  if (!/^\d{6}$/.test(code) || !confirmation) return setStatus("کۆدی ٦ ژمارەیی دروست بنووسە.");
  try {
    await confirmation.confirm(code);
    closeAuth();
  } catch (error) { setStatus("کۆدەکە دروست نییە یان بەسەرچووە: " + error.message); }
}

signInButton.addEventListener("click", async () => {
  if (auth.currentUser) {
    if (confirm("دەتەوێت لە هەژمارەکەت بچیتە دەرەوە؟")) await signOut(auth);
  } else openAuth();
});
onAuthStateChanged(auth, user => {
  applyAdminAccess(user);
  signInButton.textContent = user ? "چوونەدەرەوە" : "چوونەژوورەوە";
  signInButton.title = user ? "هەژماری پشتڕاستکراوە" : "بە ئیمەیڵ یان ژمارەی مۆبایل بچۆ ژوورەوە";
  if (authFlowBusy) return;
  if (user) {
    closeAuth(true);
  } else if (!modal) {
    openAuth();
  } else {
    const closeButton = modal.querySelector("#authClose");
    if (closeButton) closeButton.hidden = true;
  }
});
