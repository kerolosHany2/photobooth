const D = {
  ar: { title: 'فوتو بوث', mode: 'الوضع', m_single: 'صورة واحدة', m_strip3: 'شريط ٣', m_strip4: 'شريط ٤', m_grid: '٢×٢', m_custom: 'إطار مخصص',
    orient: 'الاتجاه', portrait: 'طولي', landscape: 'عرضي', frames: 'الإطارات المحفوظة', importFrame: 'استيراد إطار PNG', countdown: 'عد تنازلي ٣ ثوانٍ',
    start: 'ابدأ الكاميرا', privacy: 'كل المعالجة تتم على جهازك. لا يتم رفع أي صورة.', preview: 'المعاينة', back: 'رجوع', photo: 'الصورة', zoom: 'تكبير',
    cover: 'ملء الخانة', contain: 'احتواء', reset: 'إعادة ضبط', retake: 'إعادة التقاط', page: 'الصفحة', margin: 'الهوامش', pageFit: 'ملاءمة الإطار',
    fit: 'ملاءمة الصفحة', fill: 'ملء الصفحة', bg: 'الخلفية', format: 'الصيغة', save: 'حفظ', print: 'طباعة', editor: 'محرر الإطار', cancel: 'إلغاء',
    edHint: 'اسحب فوق الإطار لرسم مناطق الصور بالترتيب.', name: 'اسم الإطار', above: 'الإطار فوق الصور', undo: 'تراجع', clear: 'مسح', saveFrame: 'حفظ الإطار',
    errDenied: 'تم رفض إذن الكاميرا. فعّله من الإعدادات > Safari > الكاميرا.', errNoCam: 'الكاميرا غير متاحة أو مستخدمة من تطبيق آخر.',
    errInsecure: 'الكاميرا تحتاج اتصال HTTPS آمن. افتح التطبيق من رابط https.', needFrame: 'اختر أو استورد إطارًا أولًا', needSlots: 'ارسم منطقة صورة واحدة على الأقل',
    saved: 'تم الحفظ', badPng: 'تعذّر قراءة الصورة', del: 'حذف' },
  en: { title: 'Photo Booth', mode: 'Mode', m_single: 'Single', m_strip3: 'Strip 3', m_strip4: 'Strip 4', m_grid: '2×2', m_custom: 'Custom frame',
    orient: 'Orientation', portrait: 'Portrait', landscape: 'Landscape', frames: 'Saved frames', importFrame: 'Import PNG frame', countdown: '3-second countdown',
    start: 'Start camera', privacy: 'Everything is processed on your device. Nothing is uploaded.', preview: 'Preview', back: 'Back', photo: 'Photo', zoom: 'Zoom',
    cover: 'Fill slot', contain: 'Contain', reset: 'Reset', retake: 'Retake', page: 'Page', margin: 'Margins', pageFit: 'Frame fit',
    fit: 'Fit page', fill: 'Fill page', bg: 'Background', format: 'Format', save: 'Save', print: 'Print', editor: 'Frame editor', cancel: 'Cancel',
    edHint: 'Drag over the frame to draw photo areas in order.', name: 'Frame name', above: 'Frame above photos', undo: 'Undo', clear: 'Clear', saveFrame: 'Save frame',
    errDenied: 'Camera permission denied. Enable it in Settings > Safari > Camera.', errNoCam: 'Camera unavailable or in use by another app.',
    errInsecure: 'The camera needs a secure HTTPS connection. Open the app from an https link.', needFrame: 'Choose or import a frame first', needSlots: 'Draw at least one photo area',
    saved: 'Saved', badPng: 'Could not read the image', del: 'Delete' }
};
let lang = 'ar';
export const t = k => D[lang][k] ?? k;
export const getLang = () => lang;
export const setLang = l => { lang = l === 'en' ? 'en' : 'ar'; };
export function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
  document.getElementById('lang').textContent = lang === 'ar' ? 'EN' : 'عربي';
}
