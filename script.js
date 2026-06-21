/* ARKA PLAN ANIMASYONU */
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const particles = [];
const particleCount = 50;

for (let i = 0; i < particleCount; i++) {
  particles.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    radius: 10 + Math.random() * 20,
    speedX: (Math.random() - 0.5) * 2,
    speedY: (Math.random() - 0.5) * 2,
    color: `hsl(140, 70%, ${50 + Math.random() * 20}%)`
  });
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles.forEach(particle => {
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fillStyle = particle.color;
    ctx.shadowBlur = 20;
    ctx.shadowColor = particle.color;
    ctx.fill();
    ctx.shadowBlur = 0;

    particle.x += particle.speedX;
    particle.y += particle.speedY;

    if (particle.x < 0 || particle.x > canvas.width) particle.speedX *= -1;
    if (particle.y < 0 || particle.y > canvas.height) particle.speedY *= -1;
  });

  requestAnimationFrame(animateParticles);
}

animateParticles();
window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

/* YÜKLENEN RESMİ EKRANA YANSITMA VE BACKEND'E GÖNDERME */
async function previewImage(event) {
  const file = event.target.files[0];
  if (!file) {
    alert(currentLanguage === 'tr' ? 'Lütfen bir görsel seçin!' : 'يرجى اختيار صورة!');
    return;
  }

  const reader = new FileReader();

  reader.onload = async function (e) {
    const preview = document.getElementById('preview');
    preview.src = e.target.result;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:8002/process_plate/', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.error) {
        alert(data.error);
        return;
      }

      const taskId = data.task_id;
      await checkTaskStatus(taskId);
    } catch (error) {
      alert(currentLanguage === 'tr' ? 'Backend ile iletişim hatası: ' + error.message : 'خطأ في الاتصال بالخادم: ' + error.message);
      console.error('Error:', error);
    }
  };

  reader.readAsDataURL(file);
}

/* TASK DURUMUNU KONTROL ET (POLLING) */
async function checkTaskStatus(taskId) {
  const interval = setInterval(async () => {
    try {
      const response = await fetch(`http://localhost:8002/task_status/${taskId}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.status === 'Completed') {
        clearInterval(interval);
        if (data.result && data.result.plate_text && data.result.result_image) {
          const plateOutput = document.getElementById('plateOutput');
          const resultImage = document.getElementById('resultImage');
          plateOutput.innerText = data.result.plate_text;
          resultImage.src = data.result.result_image;
          resultImage.style.display = 'block';
        } else {
          alert(currentLanguage === 'tr' ? 'Sonuç formatı hatalı: plate_text veya result_image eksik' : 'تنسيق النتيجة غير صحيح: النص أو الصورة مفقودة');
          console.error('Result:', data.result);
        }
      } else if (data.status === 'Failed') {
        clearInterval(interval);
        alert(currentLanguage === 'tr' ? 'Tanıma başarısız: ' + (data.error || 'Bilinmeyen hata') : 'فشل التعرف: ' + (data.error || 'خطأ غير معروف'));
      }
    } catch (error) {
      clearInterval(interval);
      alert(currentLanguage === 'tr' ? 'Durum kontrolünde hata: ' + error.message : 'خطأ في التحقق من الحالة: ' + error.message);
      console.error('Error:', error);
    }
  }, 1000);
}

/* GERİ BİLDİRİM GÖNDERME */
async function submitFeedback() {
  const feedbackText = document.querySelector('.feedback-textarea').value;
  if (!feedbackText.trim()) {
    alert(currentLanguage === 'tr' ? 'Lütfen bir geri bildirim yazın!' : 'يرجى كتابة تعليق!');
    return;
  }

  try {
    const response = await fetch('http://localhost:8002/feedback/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'feedback': feedbackText
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (data.message) {
      alert(data.message);
      document.querySelector('.feedback-textarea').value = '';
    } else {
      alert(currentLanguage === 'tr' ? 'Hata: ' + (data.error || 'Bilinmeyen hata') : 'خطأ: ' + (data.error || 'خطأ غير معروف'));
    }
  } catch (error) {
    alert(currentLanguage === 'tr' ? 'Geri bildirim gönderilirken hata: ' + error.message : 'خطأ أثناء إرسال التعليق: ' + error.message);
    console.error('Error:', error);
  }
}

/* DİL ÇEVİRME KODU */
const translations = {
  tr: {
    welcome: "Irak Ülkesi Plaka Tanıma Sistemine",
    hello: "Hoşgeldiniz!",
    tryNow: "Denemek için Tıklayın!",
    systemTitle: "Irak Plaka Tanıma Sistemi",
    chooseLanguage: "Dil Seçiniz",
    home: "Ana Sayfa",
    about: "Hakkımızda",
    services: "Hizmetlerimiz",
    contact: "İletişim",
    description: "En Doğru Arap Alfabe Plaka Okuma Sistemi!",
    paragraph: "Irak Ülkesi Plaka Tanıma Sistemi olarak, YOLOv8 modelini kullanarak geliştirdiğimiz yüksek performanslı plaka tanıma sistemi ile doğru ve hızlı sonuçlar elde ediyorsunuz. Eğitim sürecinde Roboflow platformu üzerinden etiketlenmiş plakalar kullanarak, sistemimizin doğruluğunu ve hızını artırdık. YOLOv8’in son teknoloji yapısı sayesinde, araç plakalarını yüksek doğrulukla tanıyabiliyoruz. Kullanıcı odaklı hizmet anlayışımız ile her geçen gün daha fazla kullanıcıya hizmet veriyoruz. Sistemimizin hızlı yanıt süresi ve yüksek doğruluk oranı ile trafik takip ve güvenlik uygulamalarında en iyi çözümü sunuyoruz. Geliştirdiğimiz sistem, her türlü çevre koşulunda etkili çalışacak şekilde optimize edilmiştir.",
    servicesDesc: "Sistemimiz, yüksek doğruluk oranı ile Arap alfabesinde yazılmış plaka verilerini analiz eder. Araç güvenliği, trafik takibi ve daha fazlası için en iyi çözümü sunar.",
    instruction: "Denemek için verilen talimatlara uyarak gerçekleştiriniz!",
    uploadPhoto: "Plaka Fotoğrafı Yükle:",
    result: "Tanıma Sonucu:",
    uploadedImage: "Yüklenmemiş Görsel",
    chooseFile: "Dosya Seçin",
    feedbackTitle: "Sistemi nasıl buldunuz?",
    feedbackPlaceholder: "Görüşlerinizi buraya yazabilirsiniz...",
    feedbackButton: "Gönder",
    themeDark: "🌙 Tema: Karanlık",
    themeLight: "☀️ Tema: Aydınlık",
    placeholderText: "Lütfen resim yükleyin"
  },
  ar: {
    welcome: "في نظام التعرف على لوحات العراق",
    hello: "!أهلاً وسهلاً بكم",
    tryNow: "اضغط للتجربة!",
    systemTitle: "نظام التعرف على لوحات العراق",
    chooseLanguage: "اختر اللغة",
    home: "الصفحة الرئيسية",
    about: "حول",
    services: "خدماتنا",
    contact: "اتصال",
    description: "أدق نظام لقراءة لوحات السيارات بالأبجدية العربية!",
    paragraph: "نظام التعرف على لوحات العراق يستخدم نموذج YOLOv8 للحصول على نتائج دقيقة وسريعة. تم تدريب النموذج باستخدام صور موسومة عبر منصة Roboflow، مما زاد من دقته وسرعته. بفضل البنية الحديثة لـ YOLOv8، يمكنه التعرف على لوحات المركبات بدقة عالية. نحن نعمل على تقديم أفضل خدمة للمستخدمين من خلال الاستجابة السريعة والدقة العالية، والنظام الأمثل لمراقبة المرور والتطبيقات الأمنية. تم تحسين النظام ليعمل بكفاءة في جميع الظروف البيئية.",
    servicesDesc: "يحلل نظامنا بيانات اللوحات المكتوبة بالأبجدية العربية بدقة عالية. وهو الحل الأفضل لأمان المركبات وتتبع المرور والمزيد.",
    instruction: "يرجى اتباع التعليمات للتجربة!",
    uploadPhoto: "تحميل صورة اللوحة:",
    result: "النتيجة:",
    uploadedImage: "الصورة غير محملة",
    chooseFile: "اختر الملف",
    feedbackTitle: "ما رأيك في النظام؟",
    feedbackPlaceholder: "يمكنك كتابة رأيك هنا...",
    feedbackButton: "إرسال",
    themeDark: "🌙 الوضع: مظلم",
    themeLight: "☀️ الوضع: مضيء",
    placeholderText: "يرجى تحميل الصورة"
  }
};

/* MEVCUT DİLİ TAKİP ET */
let currentLanguage = 'tr';

/* DİL ÇEVİRME KODU */
function changeLanguage(lang) {
  currentLanguage = lang;
  document.documentElement.lang = lang;
  const elements = document.querySelectorAll('[data-key]');
  elements.forEach(el => {
    const key = el.getAttribute('data-key');
    if (translations[lang] && translations[lang][key]) {
      if (key === 'feedbackPlaceholder') {
        el.setAttribute('placeholder', translations[lang][key]);
      } else if (key === 'uploadedImage') {
        el.setAttribute('alt', translations[lang][key]);
      } else {
        el.innerText = translations[lang][key];
      }
    }
  });
  const themeToggle = document.getElementById('theme-toggle');
  themeToggle.textContent = document.body.classList.contains('dark-mode') ? translations[lang].themeDark : translations[lang].themeLight;
  const plateOutput = document.getElementById('plateOutput');
  if (plateOutput.innerText === translations[currentLanguage].placeholderText) {
    plateOutput.innerText = translations[lang].placeholderText;
  }
}

/* TEMA DEĞİŞTİRME */
const themeToggle = document.getElementById('theme-toggle');
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  themeToggle.textContent = document.body.classList.contains('dark-mode') ? translations[currentLanguage].themeDark : translations[currentLanguage].themeLight;
});

/* GERİ BİLDİRİM BUTONUNA İŞLEV EKLE */
document.querySelector('.button[style*="margin-top"]').addEventListener('click', submitFeedback);

/* MOBİL MENÜ TOGGLER */
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.querySelector('.nav__menu');
navToggle.addEventListener('change', () => {
  navMenu.style.display = navToggle.checked ? 'block' : 'none';
});

/* SAYFA YÜKLENDİĞİNDE VARSAYILAN DİLİ AYARLA */
window.onload = () => {
  changeLanguage('tr');
  document.getElementById('resultImage').style.display = 'none';
};