const express = require('express');
const { createRegistration } = require('../controllers/registrationController');
const {
  validateObjectIdParam,
  validateRegistrationBody
} = require('../middleware/validationMiddleware');

const router = express.Router();

router.post(
  '/:id/registrations',
  validateObjectIdParam('id'),
  validateRegistrationBody,
  createRegistration
);

module.exports = router;
