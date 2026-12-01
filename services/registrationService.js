const crypto = require('crypto');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { AppError } = require('../middleware/errorMiddleware');

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const eventLocks = new Map();

/**
 * Serialize concurrent registrations per eventId to prevent capacity race conditions.
 */
async function withEventLock(eventId, task) {
  const key = String(eventId);
  const previous = eventLocks.get(key) || Promise.resolve();

  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });

  const chained = previous.then(() => current);
  eventLocks.set(key, chained);

  await previous;
  try {
    return await task();
  } finally {
    release();
    if (eventLocks.get(key) === chained) {
      eventLocks.delete(key);
    }
  }
}

function generateRegistrationCode() {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `HDR-${suffix}`;
}

async function createUniqueRegistration(payload) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateRegistrationCode();
    try {
      return await Registration.create({ ...payload, code });
    } catch (err) {
      const isCodeCollision =
        err &&
        err.code === 11000 &&
        ((err.keyPattern && err.keyPattern.code) ||
          (err.keyValue && Object.prototype.hasOwnProperty.call(err.keyValue, 'code')));

      if (isCodeCollision && attempt < 4) {
        continue;
      }
      throw err;
    }
  }
  throw new AppError('تعذر إنشاء كود تسجيل فريد، يرجى المحاولة مرة أخرى', 500);
}

/**
 * Validate event availability, prevent duplicates, enforce capacity safely, and save registration.
 */
async function registerForEvent(eventId, { name, email, phone }) {
  return withEventLock(eventId, async () => {
    const event = await Event.findById(eventId).lean();
    if (!event) {
      throw new AppError('الفعالية غير موجودة', 404);
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError('عذرًا، انتهى تاريخ هذه الفعالية ولا يمكن التسجيل فيها', 400);
    }

    const existingRegistration = await Registration.findOne({ eventId, email }).lean();
    if (existingRegistration) {
      throw new AppError('هذا البريد الإلكتروني مسجّل بالفعل في هذه الفعالية', 409);
    }

    const currentCount = await Registration.countDocuments({ eventId });
    if (currentCount >= event.capacity) {
      throw new AppError('عذرًا، اكتملت سعة الفعالية ولا توجد أماكن متاحة', 409);
    }

    const registration = await createUniqueRegistration({
      eventId,
      name,
      email,
      phone
    });

    const updatedCount = await Registration.countDocuments({ eventId });
    if (updatedCount > event.capacity) {
      await Registration.deleteOne({ _id: registration._id });
      throw new AppError('عذرًا، اكتملت سعة الفعالية ولا توجد أماكن متاحة', 409);
    }

    return {
      registration: {
        _id: registration._id,
        eventId: registration.eventId,
        name: registration.name,
        email: registration.email,
        phone: registration.phone,
        code: registration.code,
        createdAt: registration.createdAt
      },
      event: {
        _id: event._id,
        title: event.title,
        date: event.date,
        location: event.location,
        capacity: event.capacity
      },
      availableSeats: Math.max(0, event.capacity - updatedCount)
    };
  });
}

module.exports = {
  registerForEvent
};
