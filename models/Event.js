const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'اسم الفعالية مطلوب'],
    trim: true,
    minlength: [3, 'اسم الفعالية يجب أن يكون 3 أحرف على الأقل'],
    maxlength: [150, 'اسم الفعالية يجب ألا يتجاوز 150 حرفًا']
  },
  description: {
    type: String,
    required: [true, 'وصف الفعالية مطلوب'],
    trim: true,
    minlength: [10, 'وصف الفعالية يجب أن يكون 10 أحرف على الأقل'],
    maxlength: [2000, 'وصف الفعالية يجب ألا يتجاوز 2000 حرف']
  },
  date: {
    type: Date,
    required: [true, 'تاريخ ووقت الفعالية مطلوب']
  },
  location: {
    type: String,
    required: [true, 'مكان الفعالية مطلوب'],
    trim: true,
    minlength: [2, 'مكان الفعالية يجب أن يكون حرفين على الأقل'],
    maxlength: [200, 'مكان الفعالية يجب ألا يتجاوز 200 حرف']
  },
  capacity: {
    type: Number,
    required: [true, 'السعة الإجمالية للفعالية مطلوبة'],
    min: [1, 'السعة يجب أن تكون 1 على الأقل'],
    validate: {
      validator: Number.isInteger,
      message: 'السعة يجب أن تكون عددًا صحيحًا'
    }
  },
  createdAt: {
    type: Date,
    required: true,
    default: Date.now
  }
});

eventSchema.index({ date: 1 });

module.exports = mongoose.model('Event', eventSchema, 'events');
