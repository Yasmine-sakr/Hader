const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');

async function getRegistrationCountsMap(eventIds) {
  if (!eventIds.length) {
    return new Map();
  }

  const counts = await Registration.aggregate([
    { $match: { eventId: { $in: eventIds } } },
    { $group: { _id: '$eventId', count: { $sum: 1 } } }
  ]);

  const map = new Map();
  for (const row of counts) {
    map.set(String(row._id), row.count);
  }
  return map;
}

const getUpcomingEvents = asyncHandler(async (req, res) => {
  const now = new Date();
  const events = await Event.find({ date: { $gt: now } }).sort({ date: 1 }).lean();

  const countsMap = await getRegistrationCountsMap(events.map((event) => event._id));

  const data = events.map((event) => {
    const registrationsCount = countsMap.get(String(event._id)) || 0;
    const availableSeats = Math.max(0, event.capacity - registrationsCount);
    return {
      ...event,
      registrationsCount,
      availableSeats
    };
  });

  res.status(200).json({
    success: true,
    data
  });
});

const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id).lean();
  if (!event) {
    throw new AppError('الفعالية غير موجودة', 404);
  }

  const registrationsCount = await Registration.countDocuments({ eventId: event._id });
  const availableSeats = Math.max(0, event.capacity - registrationsCount);
  const isPast = new Date(event.date).getTime() <= Date.now();

  res.status(200).json({
    success: true,
    data: {
      ...event,
      registrationsCount,
      availableSeats,
      isPast
    }
  });
});

module.exports = {
  getUpcomingEvents,
  getEventById,
  getRegistrationCountsMap
};
