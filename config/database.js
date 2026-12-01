const mongoose = require('mongoose');

/**
 * Connect to MongoDB using process.env.MONGODB_URI before accepting requests.
 * @returns {Promise<typeof mongoose>}
 */
async function connectDatabase() {
  const uri = process.env.MONGODB_URI && process.env.MONGODB_URI.trim();
  if (!uri) {
    throw new Error('متغير البيئة MONGODB_URI غير مضبوط. يرجى إضافته في ملف .env أو إعدادات البيئة.');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000
  });

  return mongoose;
}

/**
 * Close the active MongoDB connection gracefully.
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase
};
