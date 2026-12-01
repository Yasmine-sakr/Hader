const { asyncHandler } = require('../middleware/errorMiddleware');
const { registerForEvent } = require('../services/registrationService');

const createRegistration = asyncHandler(async (req, res) => {
  const result = await registerForEvent(req.params.id, req.validatedRegistration);

  res.status(201).json({
    success: true,
    message: 'تم التسجيل في الفعالية بنجاح',
    data: result
  });
});

module.exports = {
  createRegistration
};
