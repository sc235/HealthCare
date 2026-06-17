const prisma = require('../config/prisma');

const createAppointment = async (req, res) => {
  try {
    const { doctorProfileId, dateTime, reason } = req.body;

    if (!doctorProfileId || !dateTime) {
      return res.status(400).json({ error: 'doctorProfileId et dateTime sont obligatoires.' });
    }

    // Find the patient profile of current user
    const patientProfile = await prisma.patientProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!patientProfile) {
      return res.status(403).json({ error: 'Seuls les patients peuvent réserver des rendez-vous.' });
    }

    // Check if slot is already booked for this doctor
    const parsedDateTime = new Date(dateTime);
    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        doctorProfileId,
        dateTime: parsedDateTime,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });

    if (existingAppointment) {
      return res.status(400).json({ error: 'Ce créneau est déjà réservé.' });
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientProfileId: patientProfile.id,
        doctorProfileId,
        dateTime: parsedDateTime,
        status: 'PENDING',
        reason,
      },
    });

    res.status(201).json({ message: 'Rendez-vous créé avec succès.', appointment });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la réservation du rendez-vous. ' + error.message });
  }
};

const getAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let appointments = [];

    if (role === 'PATIENT') {
      const patientProfile = await prisma.patientProfile.findUnique({
        where: { userId },
      });

      if (!patientProfile) {
        return res.status(404).json({ error: 'Profil patient non trouvé.' });
      }

      appointments = await prisma.appointment.findMany({
        where: { patientProfileId: patientProfile.id },
        include: {
          doctorProfile: {
            include: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
        },
        orderBy: { dateTime: 'asc' },
      });
    } else if (role === 'DOCTOR') {
      const doctorProfile = await prisma.doctorProfile.findUnique({
        where: { userId },
      });

      if (!doctorProfile) {
        return res.status(404).json({ error: 'Profil médecin non trouvé.' });
      }

      appointments = await prisma.appointment.findMany({
        where: { doctorProfileId: doctorProfile.id },
        include: {
          patientProfile: {
            include: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
        },
        orderBy: { dateTime: 'asc' },
      });
    }

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: 'Erreur de récupération des rendez-vous.' });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'CONFIRMED', 'CANCELLED', 'COMPLETED'

    if (!['CONFIRMED', 'CANCELLED', 'COMPLETED', 'PENDING'].includes(status)) {
      return res.status(400).json({ error: 'Statut invalide.' });
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patientProfile: true,
        doctorProfile: true,
      },
    });

    if (!appointment) {
      return res.status(404).json({ error: 'Rendez-vous non trouvé.' });
    }

    // Auth check: patient or doctor of this appointment
    const userProfile = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { patientProfile: true, doctorProfile: true },
    });

    const isPatientOwner = userProfile.patientProfile?.id === appointment.patientProfileId;
    const isDoctorOwner = userProfile.doctorProfile?.id === appointment.doctorProfileId;

    if (!isPatientOwner && !isDoctorOwner) {
      return res.status(403).json({ error: 'Action non autorisée.' });
    }

    // Patients can only cancel their own appointments
    if (req.user.role === 'PATIENT' && status !== 'CANCELLED') {
      return res.status(403).json({ error: 'Les patients ne peuvent que modifier le statut à CANCELLED.' });
    }

    const updatedAppointment = await prisma.appointment.update({
      where: { id },
      data: { status },
    });

    res.json({ message: 'Statut du rendez-vous mis à jour.', appointment: updatedAppointment });
  } catch (error) {
    res.status(500).json({ error: 'Erreur de mise à jour du statut.' });
  }
};

const updateNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!doctorProfile) {
      return res.status(403).json({ error: 'Seuls les médecins peuvent enregistrer des notes de consultation.' });
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
    });

    if (!appointment || appointment.doctorProfileId !== doctorProfile.id) {
      return res.status(404).json({ error: 'Rendez-vous non trouvé ou non attribué à ce médecin.' });
    }

    const updatedAppointment = await prisma.appointment.update({
      where: { id },
      data: { notes, status: 'COMPLETED' }, // Auto-complete when adding notes
    });

    res.json({ message: 'Notes de consultation enregistrées.', appointment: updatedAppointment });
  } catch (error) {
    res.status(500).json({ error: 'Erreur d’enregistrement des notes.' });
  }
};

module.exports = {
  createAppointment,
  getAppointments,
  updateStatus,
  updateNotes,
};
