const mongoose = require('mongoose');
const { AppError } = require('./errorMiddleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHAR_REGEX = /^[+\d\s()-]{8,20}$/;

function validateObjectIdParam(paramName = 'id') {
  return function checkObjectId(req, res, next) {
    const id = req.params[paramName];
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('معرّف الفعالية غير صالح', 400));
    }
    return next();
  };
}

function validateEventBody(req, res, next) {
  const body = req.body || {};
  const errors = [];

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';

  if (!title) {
    errors.push('اسم الفعالية مطلوب');
  } else if (title.length < 3 || title.length > 150) {
    errors.push('اسم الفعالية يجب أن يكون بين 3 و150 حرفًا');
  }

  if (!description) {
    errors.push('وصف الفعالية مطلوب');
  } else if (description.length < 10 || description.length > 2000) {
    errors.push('وصف الفعالية يجب أن يكون بين 10 و2000 حرف');
  }

  if (!location) {
    errors.push('مكان الفعالية مطلوب');
  } else if (location.length < 2 || location.length > 200) {
    errors.push('مكان الفعالية يجب أن يكون بين حرفين و200 حرف');
  }

  const parsedDate = body.date ? new Date(body.date) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    errors.push('تاريخ ووقت الفعالية غير صالح');
  }

  const parsedCapacity = Number(body.capacity);
  if (
    body.capacity === undefined ||
    body.capacity === null ||
    body.capacity === '' ||
    !Number.isFinite(parsedCapacity) ||
    !Number.isInteger(parsedCapacity) ||
    parsedCapacity < 1
  ) {
    errors.push('السعة الإجمالية يجب أن تكون عددًا صحيحًا أكبر من أو يساوي 1');
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join('، '), 400));
  }

  req.validatedEvent = {
    title,
    description,
    date: parsedDate,
    location,
    capacity: parsedCapacity
  };

  return next();
}

function validateRegistrationBody(req, res, next) {
  const body = req.body || {};
  const errors = [];

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

  if (!name) {
    errors.push('الاسم مطلوب');
  } else if (name.length < 2 || name.length > 100) {
    errors.push('الاسم يجب أن يكون بين حرفين و100 حرف');
  }

  if (!email) {
    errors.push('البريد الإلكتروني مطلوب');
  } else if (!EMAIL_REGEX.test(email)) {
    errors.push('صيغة البريد الإلكتروني غير صحيحة');
  }

  const digitsCount = phone.replace(/\D/g, '').length;
  if (!phone) {
    errors.push('رقم الموبايل مطلوب');
  } else if (!PHONE_CHAR_REGEX.test(phone) || digitsCount < 8 || digitsCount > 15) {
    errors.push('رقم الموبايل غير صالح (يجب أن يحتوي على 8 إلى 15 رقمًا)');
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join('، '), 400));
  }

  req.validatedRegistration = {
    name,
    email,
    phone
  };

  return next();
}

function validateAdminLoginBody(req, res, next) {
  const body = req.body || {};
  if (typeof body.password !== 'string' || body.password.length === 0) {
    return next(new AppError('كلمة المرور مطلوبة', 400));
  }
  return next();
}

module.exports = {
  validateObjectIdParam,
  validateEventBody,
  validateRegistrationBody,
  validateAdminLoginBody
};
