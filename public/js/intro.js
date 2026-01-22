// intro.js
// صفحة شرح الفعاليتين: لازم فهمت الاثنين لتفعيل Next
// وزر "لم أفهم" يفتح مودال ويرسل سؤال للأدمن

import { apiGet, apiPost } from "./api.js";
import { applyLang, getLang, setLang } from "./i18n.js";
import { applyTheme, getTheme, setTheme } from "./theme.js";

applyTheme();
applyLang();

// حماية: لازم يكون المستخدم مسجل
(async () => {
  try {
    const me = await apiGet("/api/me");
    if (me.user.role === "admin") location.href = "/admin.html";
  } catch {
    location.href = "/index.html";
  }
})();

// أزرار الأعلى
document.getElementById("langBtn").addEventListener("click", () => {
  setLang(getLang() === "ar" ? "en" : "ar");
});
document.getElementById("themeBtn").addEventListener("click", () => {
  setTheme(getTheme() === "light" ? "dark" : "light");
});
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await apiPost("/api/auth/logout", {});
  location.href = "/index.html";
});

// تفعيل زر next عند تحقق الشرط
const u1 = document.getElementById("u1");
const u2 = document.getElementById("u2");
const nextBtn = document.getElementById("nextBtn");

function updateNext() {
  nextBtn.disabled = !(u1.checked && u2.checked);
}
u1.addEventListener("change", updateNext);
u2.addEventListener("change", updateNext);

nextBtn.addEventListener("click", () => {
  location.href = "/dashboard.html";
});

/* مودال الأسئلة */
const qModal = document.getElementById("qModal");
const qText = document.getElementById("qText");
const qMsg = document.getElementById("qMsg");

function openQ() {
  qMsg.textContent = "";
  qMsg.className = "";
  qText.value = "";
  qModal.classList.add("show");
}
function closeQ() {
  qModal.classList.remove("show");
}

document.getElementById("not1").addEventListener("click", openQ);
document.getElementById("not2").addEventListener("click", openQ);

document.getElementById("closeQ").addEventListener("click", closeQ);
document.getElementById("cancelQ").addEventListener("click", closeQ);
qModal.addEventListener("click", (e) => {
  if (e.target === qModal) closeQ();
});

document.getElementById("submitQ").addEventListener("click", async () => {
  const question = qText.value.trim();
  if (!question) {
    qMsg.className = "error";
    qMsg.textContent = "اكتبي سؤالك أولاً.";
    return;
  }

  try {
    await apiPost("/api/questions", { question });
    qMsg.className = "success";
    qMsg.textContent = "تم إرسال سؤالك للأدمن. تقدري تكملي للخطوة التالية.";

    // 1) نسمح له يكمل حتى لو ما فعل "فهمت"
    nextBtn.disabled = false;

    // 2) اختياري: نعلّم الصح تلقائيًا على الجزءين (أو فقط جزء واحد)
    // إذا تبينها على الاثنين:
    // u1.checked = true;
    // u2.checked = true;

    // 3) نقفل المودال بعد ثانيتين (اختياري)
    setTimeout(() => {
      closeQ();
    }, 1200);

  } catch {
    qMsg.className = "error";
    qMsg.textContent = "تعذر الإرسال. حاولي مرة أخرى.";
  }
});

