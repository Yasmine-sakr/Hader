require('dotenv').config();

const { connectDatabase, disconnectDatabase } = require('../config/database');
const Event = require('../models/Event');

function daysFromNow(days, hour = 18) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const sampleEvents = [
  {
    title: 'ورشة أساسيات تطوير الويب الحديث',
    description:
      'ورشة تطبيقية شاملة تغطي بناء صفحات ويب تفاعلية باستخدام HTML5 وCSS3 وJavaScript، مع تطبيقات عملية على تصميم الواجهات المتجاوبة وتجربة المستخدم العربية.',
    date: daysFromNow(7, 18),
    location: 'مركز الإبداع التقني - القاعة الرئيسية',
    capacity: 30
  },
  {
    title: 'لقاء مطوري الواجهات الخلفية وNode.js (Meetup)',
    description:
      'لقاء مجتمعي لمناقشة أفضل ممارسات بناء خدمات الويب باستخدام Node.js وExpress وMongoDB، مع استعراض حلول الأمان وإدارة قواعد البيانات في المشاريع الإنتاجية.',
    date: daysFromNow(14, 19),
    location: 'مساحة عمل مبتكرون - الدور الثالث',
    capacity: 45
  },
  {
    title: 'محاضرة: تصميم تجربة المستخدم للواجهات العربية (RTL)',
    description:
      'جلسة معرفية تتناول تحديات ومبادئ تصميم المنتجات الرقمية باللغة العربية، واختيار الخطوط العربية المناسبة، وبناء واجهات سهلة الاستخدام عبر الجوال وسطح المكتب.',
    date: daysFromNow(21, 17),
    location: 'قاعة المحاضرات - واحة المعرفة',
    capacity: 60
  }
];

async function seed() {
  try {
    await connectDatabase();
    console.log('تم الاتصال بقاعدة البيانات بنجاح.');

    let insertedCount = 0;

    for (const eventData of sampleEvents) {
      const existing = await Event.findOne({ title: eventData.title }).lean();
      if (!existing) {
        await Event.create(eventData);
        insertedCount += 1;
        console.log(`تمت إضافة الفعالية: ${eventData.title}`);
      } else {
        console.log(`الفعالية موجودة مسبقًا (تم التخطي): ${eventData.title}`);
      }
    }

    console.log(`اكتمل التهيئة (Seed): تمت إضافة ${insertedCount} فعاليات جديدة.`);
  } catch (error) {
    console.error('فشل تنفيذ سكريبت البيانات الأولية:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

seed();
