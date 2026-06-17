const express = require('express');
const {
  createAppointment,
  getAppointments,
  updateStatus,
  updateNotes,
} = require('../controllers/appointmentController');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.post('/', createAppointment);
router.get('/', getAppointments);
router.patch('/:id/status', updateStatus);
router.patch('/:id/notes', updateNotes);

module.exports = router;
