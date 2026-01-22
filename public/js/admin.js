// admin.js
// لوحة الأدمن: عرض أسئلة الجميع + الرد عليها

import { apiGet, apiPost } from "./api.js";
import { applyLang, getLang, setLang } from "./i18n.js";
import { applyTheme, getTheme, setTheme } from "./theme.js";

applyTheme();
applyLang();

document.getElementById("langBtn").addEventListener("click", () => {
  setLang(getLang() === "ar" ? "en" : "ar");
  load();
});
document.getElementById("themeBtn").addEventListener("click", () => {
  setTheme(getTheme() === "light" ? "dark" : "light");
});
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await apiPost("/api/auth/logout", {});
  location.href = "/index.html";
});

// حماية: لازم أدمن
(async () => {
  try {
    const me = await apiGet("/api/me");
    if (me.user.role !== "admin") location.href = "/index.html";
    await load();
  } catch {
    location.href = "/index.html";
  }
})();

async function load() {
  const list = document.getElementById("list");
  list.className = "notice";
  list.textContent = "...";

  try {
    const data = await apiGet("/api/admin/questions");
    const items = data.items || [];

    if (items.length === 0) {
      list.textContent = "لا يوجد أسئلة حتى الآن.";
      return;
    }

    // نبني عناصر
    list.className = "";
    list.innerHTML = items.map(item => {
      const hasAnswer = !!item.answer_text;
      return `
        <div style="padding:14px;border:1px solid var(--border);border-radius:16px;background:var(--cardSolid);margin-top:12px;">
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div style="font-weight:900;">@${escapeHtml(item.asked_by)}</div>
            <div style="color:var(--muted);font-size:12px;">${escapeHtml(item.created_at)}</div>
          </div>

          <div style="margin-top:10px;font-weight:800;">السؤال:</div>
          <div style="margin-top:6px;">${escapeHtml(item.question_text)}</div>

          <div style="margin-top:12px;font-weight:800;">الرد:</div>
          <textarea id="ans_${item.id}" style="width:100%;margin-top:6px;border:1px solid var(--border);border-radius:12px;padding:10px;min-height:90px;">${escapeHtml(item.answer_text || "")}</textarea>

          <div style="display:flex;justify-content:flex-end;margin-top:10px;">
            <button class="btn" onclick="window.__sendAnswer(${item.id})">${hasAnswer ? "تحديث الرد" : "إرسال الرد"}</button>
          </div>
        </div>
      `;
    }).join("");

    // ربط دالة عالمية للزر (حل بسيط)
    window.__sendAnswer = async (id) => {
      const ta = document.getElementById(`ans_${id}`);
      const answer = (ta.value || "").trim();
      if (!answer) return alert("اكتبي الرد أولاً.");

      try {
        await apiPost(`/api/admin/questions/${id}/answer`, { answer });
        alert("تم حفظ الرد.");
        await load();
      } catch {
        alert("تعذر حفظ الرد.");
      }
    };

  } catch {
    list.className = "error";
    list.textContent = "تعذر تحميل الأسئلة.";
  }
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
