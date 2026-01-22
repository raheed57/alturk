// dashboard.js
// 1) يعرض أسئلة المستخدم وردود الأدمن
// 2) يرسم دائرة الأسماء ويطبق شرط عدم التكرار
// 3) مراجعة الشرح داخل مودال

import { apiGet, apiPost } from "./api.js";
import { applyLang, getLang, setLang, t } from "./i18n.js";
import { applyTheme, getTheme, setTheme } from "./theme.js";
import { launchConfetti } from "./confetti.js";

applyTheme();
applyLang();

// حماية الدخول
let currentUser = null;

(async () => {
  try {
    const me = await apiGet("/api/me");
    if (me.user.role === "admin") return location.href = "/admin.html";
    currentUser = me.user;
    document.getElementById("helloUser").textContent = `مرحباً ${currentUser.username} 👋`;
    await loadMyQuestions();
    await initWheel();
  } catch {
    location.href = "/index.html";
  }
})();

// أزرار الأعلى
document.getElementById("langBtn").addEventListener("click", () => {
  setLang(getLang() === "ar" ? "en" : "ar");
  // نعيد رسم الدائرة لأن اتجاه/نصوص قد تختلف
  drawWheel();
});
document.getElementById("themeBtn").addEventListener("click", () => {
  setTheme(getTheme() === "light" ? "dark" : "light");
  drawWheel();
});
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await apiPost("/api/auth/logout", {});
  location.href = "/index.html";
});

/* ===== Q&A ===== */
async function loadMyQuestions() {
  const box = document.getElementById("qaList");
  box.textContent = "...";

  try {
    const data = await apiGet("/api/questions/mine");
    const items = data.items || [];

    if (items.length === 0) {
      box.className = "notice";
      box.textContent = "لا يوجد أسئلة بعد.";
      return;
    }

    // بناء HTML بسيط
    const html = items.map(q => {
      const ans = q.answer_text ? q.answer_text : t("noAnswerYet");
      return `
        <div style="padding:10px;border:1px solid var(--border);border-radius:14px;background:var(--cardSolid);margin-top:10px;">
          <div style="font-weight:800;margin-bottom:6px;">${t("yourQuestion")}: ${escapeHtml(q.question_text)}</div>
          <div style="color:var(--muted);">${t("ourAnswer")}: ${escapeHtml(ans)}</div>
        </div>
      `;
    }).join("");

    box.className = "";
    box.innerHTML = html;
  } catch {
    box.className = "error";
    box.textContent = "تعذر تحميل الأسئلة.";
  }
}

document.getElementById("sendQ").addEventListener("click", async () => {
  const ta = document.getElementById("newQ");
  const q = ta.value.trim();
  const msg = document.getElementById("qaMsg");
  msg.textContent = "";
  msg.className = "";

  if (!q) {
    msg.className = "error";
    msg.textContent = "اكتبي السؤال أولاً.";
    return;
  }

  try {
    await apiPost("/api/questions", { question: q });
    ta.value = "";
    msg.className = "success";
    msg.textContent = "تم إرسال سؤالك.";
    await loadMyQuestions();
  } catch {
    msg.className = "error";
    msg.textContent = "تعذر الإرسال.";
  }
});

/* ===== Wheel ===== */

let wheelNames = [];
let myPickedName = null;

const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", () => {
  resizeCanvas();
  drawWheel();
});

async function initWheel() {
  // نعرف هل عنده اسم مسبق؟
  const mine = await apiGet("/api/wheel/mine");
  myPickedName = mine.myName;

  if (myPickedName) {
    document.getElementById("pickedLabel").textContent = `${t("yourPick")} ${myPickedName}`;
    document.getElementById("wheelTitle").textContent = myPickedName; // استبدال عنوان المربع بالاسم
    document.getElementById("spinBtn").disabled = true;
  }

  const namesRes = await apiGet("/api/wheel/names");
  wheelNames = namesRes.names || [];

  resizeCanvas();
  drawWheel();

  // إذا ما فيه أسماء متبقية
  if (!myPickedName && wheelNames.length === 0) {
    document.getElementById("spinBtn").disabled = true;
  }
}

function drawWheel(rotation = 0) {
  // رسم دائرة بسيطة مقسمة على عدد الأسماء
  const w = canvas.getBoundingClientRect().width;
  const h = canvas.getBoundingClientRect().height;
  const r = Math.min(w, h) / 2;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(rotation);

  const n = Math.max(1, wheelNames.length);
  const angleStep = (Math.PI * 2) / n;

  for (let i = 0; i < n; i++) {
    // قطاعات بألوان عشوائية خفيفة (بدون تحديد ثابت)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, i * angleStep, (i + 1) * angleStep);
    ctx.closePath();

    ctx.fillStyle = `hsla(${(i * 360) / n}, 80%, 60%, 0.35)`;
    ctx.fill();

    ctx.strokeStyle = "rgba(0,0,0,0.10)";
    ctx.stroke();

    // كتابة الاسم
    const label = wheelNames[i] || "—";
    ctx.save();
    ctx.rotate(i * angleStep + angleStep / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--text");
    ctx.font = "700 14px ui-sans-serif";
    ctx.fillText(label, r - 16, 6);
    ctx.restore();
  }

  ctx.restore();
}

let spinning = false;

document.getElementById("spinBtn").addEventListener("click", async () => {
  if (spinning) return;
  spinning = true;

  const btn = document.getElementById("spinBtn");
  btn.disabled = true;

  // حركة دوران شكلية (Front) ثم نعتمد اسم السيرفر (Back) لمنع التكرار
  let rot = 0;
  const start = performance.now();
  const duration = 1300 + Math.random() * 600;

  const animate = (now) => {
    const t01 = Math.min(1, (now - start) / duration);
    // ease-out
    const ease = 1 - Math.pow(1 - t01, 3);
    rot = ease * (Math.PI * 10 + Math.random() * Math.PI * 2);
    drawWheel(rot);
    if (t01 < 1) requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);

  // طلب الاسم الحقيقي من السيرفر
  try {
    const out = await apiPost("/api/wheel/spin", {});
    const name = out.name;

    // نعرض مودال احتفالي + قصاصات
    myPickedName = name;
    document.getElementById("wheelTitle").textContent = myPickedName;
    document.getElementById("pickedLabel").textContent = `${t("yourPick")} ${myPickedName}`;

    openPickModal(name);
    launchConfetti(1600);

    // بعد الاختيار: نوقف الزر
    btn.disabled = true;
  } catch (e) {
    // لو صار تعارض لحظي أو الأسماء انتهت
    btn.disabled = false;
    alert("تعذر اختيار اسم الآن. حاولي مرة ثانية.");
  } finally {
    spinning = false;
  }
});

/* مودال اختيار الاسم */
const pickModal = document.getElementById("pickModal");
document.getElementById("closePick").addEventListener("click", () => pickModal.classList.remove("show"));
pickModal.addEventListener("click", (e) => {
  if (e.target === pickModal) pickModal.classList.remove("show");
});

function openPickModal(name) {
  document.getElementById("pickTitle").textContent = name;
  document.getElementById("pickDesc").textContent = "مبروك! هذا الاسم تم حجزه لك ولن يظهر لأي مستخدم آخر.";
  pickModal.classList.add("show");
}

/* مراجعة الشرح */
const reviewModal = document.getElementById("reviewModal");
document.getElementById("reviewBtn").addEventListener("click", () => reviewModal.classList.add("show"));
document.getElementById("closeReview").addEventListener("click", () => reviewModal.classList.remove("show"));
reviewModal.addEventListener("click", (e) => {
  if (e.target === reviewModal) reviewModal.classList.remove("show");
});

/* حماية بسيطة ضد XSS */
function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

setInterval(loadMyQuestions, 10000);
