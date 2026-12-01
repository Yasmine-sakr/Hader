const express = require('express');
const { getUpcomingEvents, getEventById } = require('../controllers/eventController');
const { validateObjectIdParam } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/', getUpcomingEvents);
router.get('/:id', validateObjectIdParam('id'), getEventById);

module.exports = router;
