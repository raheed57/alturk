// i18n.js
// قاموس ترجمة بسيط (عربي/إنجليزي)
// كل عنصر بالـ HTML عليه data-i18n="key" بيتغير تلقائيًا

const dict = {
  ar: {
    brandTitle: "موقع العيد للعائلة",
    brandSub: "تجربة لطيفة + حساب لكل شخص + فعاليتين",
    lang: "EN",
    theme: "ليلي/نهاري",
    logout: "تسجيل خروج",

    welcomeTitle: "أهلاً وسهلاً",
    welcomeText: "هذا الموقع مخصص لفعاليات العيد للعائلة. اضغطي التالي للبدء.",
    next: "التالي",
    back: "رجوع",

    loginTitle: "تسجيل الدخول",
    loginText: "اكتبي اسم المستخدم وكلمة المرور. إذا كان المستخدم جديد سيتم إنشاء حساب تلقائيًا.",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    remember: "تذكرني",
    loginBtn: "دخول",

    introTitle: "شرح الفعاليتين",
    introText: "اقرئي الشرح، ثم فعّلي (فهمت) في الجزئين حتى يظهر زر التالي.",
    activity1Title: "الفعالية الأولى: دائرة الأسماء",
    activity1Desc: "تدور العصا وتختار اسمًا واحدًا. الاسم إذا انختار من أي مستخدم لن يظهر لغيره مرة ثانية.",
    activity2Title: "الفعالية الثانية: (اكتبي شرحك هنا)",
    activity2Desc: "ضعي هنا وصف الفعالية الثانية بالتفصيل حسب رغبتك.",
    understood: "فهمت",
    notUnderstood: "لم أفهم",
    askQuestionTitle: "وش سؤالك؟",
    submit: "إرسال",
    cancel: "إلغاء",

    dashTitle: "لوحة حسابك",
    qnaBox: "أسئلتك وردّنا",
    askAnother: "اسأل سؤال جديد",
    yourQuestion: "سؤالك",
    ourAnswer: "ردنا",
    noAnswerYet: "لم يتم الرد بعد",

    wheelBox: "ابدأ الفعالية الأولى",
    startSpin: "ابدأ",
    spinningNote: "ملاحظة: إذا انتهت الأسماء، لن يتبقى شيء للاختيار.",
    yourPick: "اسمك المختار:",
    reviewBox: "مراجعة شرح الفعاليتين",

    adminTitle: "لوحة الأدمن",
    adminHint: "هنا تظهر أسئلة الجميع ويمكنك الرد عليها."
  },

  en: {
    brandTitle: "Family Eid Website",
    brandSub: "Nice experience + per-user account + two activities",
    lang: "AR",
    theme: "Day/Night",
    logout: "Logout",

    welcomeTitle: "Welcome",
    welcomeText: "This website is for Eid family activities. Click Next to start.",
    next: "Next",
    back: "Back",

    loginTitle: "Sign in",
    loginText: "Enter username and password. New usernames will be created automatically.",
    username: "Username",
    password: "Password",
    remember: "Remember me",
    loginBtn: "Sign in",

    introTitle: "Activities Overview",
    introText: "Read both sections, then tick “I understood” for both to enable Next.",
    activity1Title: "Activity 1: Name Wheel",
    activity1Desc: "The pointer spins and picks one name. Once picked by any user, it will never appear for others again.",
    activity2Title: "Activity 2: (write your description here)",
    activity2Desc: "Put the second activity description here as you like.",
    understood: "I understood",
    notUnderstood: "I didn’t understand",
    askQuestionTitle: "What is your question?",
    submit: "Submit",
    cancel: "Cancel",

    dashTitle: "Your Dashboard",
    qnaBox: "Your questions & our replies",
    askAnother: "Ask another question",
    yourQuestion: "Your question",
    ourAnswer: "Our answer",
    noAnswerYet: "Not answered yet",

    wheelBox: "Start Activity 1",
    startSpin: "Start",
    spinningNote: "Note: if all names are taken, no choices remain.",
    yourPick: "Your selected name:",
    reviewBox: "Review activities description",

    adminTitle: "Admin Panel",
    adminHint: "You can see all questions and reply here."
  }
};

export function getLang() {
  return localStorage.getItem("lang") || "ar";
}

export function setLang(lang) {
  localStorage.setItem("lang", lang);
  applyLang();
}

export function applyLang() {
  const lang = getLang();
  const t = dict[lang];

  // اتجاه الصفحة
  document.documentElement.dir = (lang === "ar") ? "rtl" : "ltr";
  document.documentElement.lang = lang;

  // تغيير النصوص
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (t[key] !== undefined) el.textContent = t[key];
  });

  // تغيير placeholder
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (t[key] !== undefined) el.setAttribute("placeholder", t[key]);
  });

  // زر اللغة يظهر النص المعاكس (AR/EN)
  const langBtn = document.getElementById("langBtn");
  if (langBtn) langBtn.textContent = t.lang;
}

export function t(key) {
  const lang = getLang();
  return dict[lang][key] ?? key;
}
