const express = require('express');
const {
  login,
  logout,
  getAllEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations
} = require('../controllers/adminController');
const { requireAdminAuth } = require('../middleware/authMiddleware');
const {
  validateObjectIdParam,
  validateEventBody,
  validateAdminLoginBody
} = require('../middleware/validationMiddleware');

const router = express.Router();

router.post('/login', validateAdminLoginBody, login);
router.post('/logout', requireAdminAuth, logout);
router.get('/events', requireAdminAuth, getAllEvents);
router.post('/events', requireAdminAuth, validateEventBody, createEvent);
router.put('/events/:id', requireAdminAuth, validateObjectIdParam('id'), validateEventBody, updateEvent);
router.delete('/events/:id', requireAdminAuth, validateObjectIdParam('id'), deleteEvent);
router.get(
  '/events/:id/registrations',
  requireAdminAuth,
  validateObjectIdParam('id'),
  getEventRegistrations
);

module.exports = router;
