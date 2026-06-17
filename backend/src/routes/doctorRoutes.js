const express = require('express');
const {
  getDoctors,
  getDoctorById,
  updateDoctorProfile,
  getAvailabilities,
  addAvailability,
  deleteAvailability,
} = require('../controllers/doctorController');
const { authenticateToken, requireRole } = require('../middlewares/auth');

const router = express.Router();

router.get('/', getDoctors);
router.get('/:id', getDoctorById);
router.put('/profile', authenticateToken, requireRole('DOCTOR'), updateDoctorProfile);

// Availability
router.get('/:doctorId/availabilities', getAvailabilities);
router.post('/availabilities', authenticateToken, requireRole('DOCTOR'), addAvailability);
router.delete('/availabilities/:id', authenticateToken, requireRole('DOCTOR'), deleteAvailability);

module.exports = router;
