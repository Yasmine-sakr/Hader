const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');
const {
  ADMIN_COOKIE_NAME,
  verifyAdminPassword,
  signSessionToken,
  getCookieOptions
} = require('../middleware/authMiddleware');
const { getRegistrationCountsMap } = require('./eventController');

const login = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const isValid = verifyAdminPassword(password);

  if (!isValid) {
    throw new AppError('كلمة المرور غير صحيحة', 401);
  }

  const token = signSessionToken();
  res.cookie(ADMIN_COOKIE_NAME, token, getCookieOptions(req));

  res.status(200).json({
    success: true,
    message: 'تم تسجيل الدخول بنجاح'
  });
});

const logout = asyncHandler(async (req, res) => {
  const options = getCookieOptions(req);
  delete options.maxAge;
  res.clearCookie(ADMIN_COOKIE_NAME, options);

  res.status(200).json({
    success: true,
    message: 'تم تسجيل الخروج بنجاح'
  });
});

const getAllEvents = asyncHandler(async (req, res) => {
  const events = await Event.find().sort({ date: 1 }).lean();
  const countsMap = await getRegistrationCountsMap(events.map((event) => event._id));
  const now = Date.now();

  const data = events.map((event) => {
    const registrationsCount = countsMap.get(String(event._id)) || 0;
    return {
      ...event,
      registrationsCount,
      availableSeats: Math.max(0, event.capacity - registrationsCount),
      isPast: new Date(event.date).getTime() <= now
    };
  });

  res.status(200).json({
    success: true,
    data
  });
});

const createEvent = asyncHandler(async (req, res) => {
  const event = await Event.create(req.validatedEvent);

  res.status(201).json({
    success: true,
    message: 'تمت إضافة الفعالية بنجاح',
    data: {
      ...event.toObject(),
      registrationsCount: 0,
      availableSeats: event.capacity,
      isPast: new Date(event.date).getTime() <= Date.now()
    }
  });
});

const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await Event.findById(id).lean();
  if (!existing) {
    throw new AppError('الفعالية غير موجودة', 404);
  }

  const registrationsCount = await Registration.countDocuments({ eventId: id });
  if (req.validatedEvent.capacity < registrationsCount) {
    throw new AppError(
      `لا يمكن تقليل السعة إلى ${req.validatedEvent.capacity} لأن عدد المسجّلين الحاليين هو ${registrationsCount}`,
      400
    );
  }

  const updated = await Event.findByIdAndUpdate(id, req.validatedEvent, {
    new: true,
    runValidators: true
  }).lean();

  res.status(200).json({
    success: true,
    message: 'تم تحديث بيانات الفعالية بنجاح',
    data: {
      ...updated,
      registrationsCount,
      availableSeats: Math.max(0, updated.capacity - registrationsCount),
      isPast: new Date(updated.date).getTime() <= Date.now()
    }
  });
});

const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await Event.findByIdAndDelete(id).lean();

  if (!deleted) {
    throw new AppError('الفعالية غير موجودة', 404);
  }

  await Registration.deleteMany({ eventId: id });

  res.status(200).json({
    success: true,
    message: 'تم حذف الفعالية بنجاح'
  });
});

const getEventRegistrations = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const event = await Event.findById(id).lean();

  if (!event) {
    throw new AppError('الفعالية غير موجودة', 404);
  }

  const registrations = await Registration.find({ eventId: id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      event: {
        ...event,
        registrationsCount: registrations.length,
        availableSeats: Math.max(0, event.capacity - registrations.length)
      },
      registrations
    }
  });
});

module.exports = {
  login,
  logout,
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations
};
