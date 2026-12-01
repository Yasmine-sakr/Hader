const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'معرّف الفعالية مطلوب']
  },
  name: {
    type: String,
    required: [true, 'الاسم مطلوب'],
    trim: true,
    minlength: [2, 'الاسم يجب أن يكون حرفين على الأقل'],
    maxlength: [100, 'الاسم يجب ألا يتجاوز 100 حرف']
  },
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    trim: true,
    lowercase: true,
    match: [EMAIL_REGEX, 'صيغة البريد الإلكتروني غير صحيحة']
  },
  phone: {
    type: String,
    required: [true, 'رقم الموبايل مطلوب'],
    trim: true,
    minlength: [8, 'رقم الموبايل غير صالح'],
    maxlength: [20, 'رقم الموبايل غير صالح']
  },
  code: {
    type: String,
    required: [true, 'كود التسجيل مطلوب'],
    trim: true,
    unique: true
  },
  createdAt: {
    type: Date,
    required: true,
    default: Date.now
  }
});

registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema, 'registrations');
