class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'المسار المطلوب غير موجود'
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'صيغة البيانات المرسلة (JSON) غير صالحة'
    });
  }

  if (err && err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: messages.join('، ') || 'البيانات المدخلة غير صالحة'
    });
  }

  if (err && err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'معرّف السجل غير صالح'
    });
  }

  if (err && err.code === 11000) {
    const isDuplicateEmail =
      (err.keyPattern && err.keyPattern.email) ||
      (err.keyValue && Object.prototype.hasOwnProperty.call(err.keyValue, 'email'));

    return res.status(409).json({
      success: false,
      message: isDuplicateEmail
        ? 'هذا البريد الإلكتروني مسجّل بالفعل في هذه الفعالية'
        : 'تعارض في البيانات، يرجى المحاولة مرة أخرى'
    });
  }

  console.error('Unhandled server error:', err);

  return res.status(500).json({
    success: false,
    message: 'حدث خطأ غير متوقع في الخادم، يرجى المحاولة لاحقًا'
  });
}

module.exports = {
  AppError,
  asyncHandler,
  notFoundHandler,
  errorHandler
};
