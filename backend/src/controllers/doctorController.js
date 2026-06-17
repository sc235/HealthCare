const prisma = require('../config/prisma');

const getDoctors = async (req, res) => {
  try {
    const { specialty, location } = req.query;

    const where = {};
    if (specialty) {
      where.specialty = { contains: specialty };
    }
    if (location) {
      where.location = { contains: location };
    }

    const doctors = await prisma.doctorProfile.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        availabilities: true,
      },
    });

    res.json(doctors);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération des médecins.' });
  }
};

const getDoctorById = async (req, res) => {
  try {
    const { id } = req.params;

    const doctor = await prisma.doctorProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        availabilities: true,
        appointments: {
          select: {
            dateTime: true,
            status: true,
          },
        },
      },
    });

    if (!doctor) {
      return res.status(404).json({ error: 'Médecin non trouvé.' });
    }

    res.json(doctor);
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la récupération du médecin.' });
  }
};

const updateDoctorProfile = async (req, res) => {
  try {
    const { specialty, location, bio, phoneNumber, avatarUrl } = req.body;

    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!doctorProfile) {
      return res.status(404).json({ error: 'Profil médecin non trouvé.' });
    }

    const updatedProfile = await prisma.doctorProfile.update({
      where: { id: doctorProfile.id },
      data: {
        specialty,
        location,
        bio,
        phoneNumber,
        avatarUrl,
      },
    });

    res.json({ message: 'Profil mis à jour avec succès.', profile: updatedProfile });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la mise à jour du profil.' });
  }
};

// Availability management
const getAvailabilities = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const availabilities = await prisma.availability.findMany({
      where: { doctorProfileId: doctorId },
    });
    res.json(availabilities);
  } catch (error) {
    res.status(500).json({ error: 'Erreur de récupération des disponibilités.' });
  }
};

const addAvailability = async (req, res) => {
  try {
    const { dayOfWeek, startTime, endTime, slotDuration } = req.body;

    if (dayOfWeek === undefined || !startTime || !endTime) {
      return res.status(400).json({ error: 'Les champs dayOfWeek, startTime et endTime sont obligatoires.' });
    }

    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!doctorProfile) {
      return res.status(404).json({ error: 'Seuls les médecins peuvent ajouter des disponibilités.' });
    }

    const availability = await prisma.availability.create({
      data: {
        doctorProfileId: doctorProfile.id,
        dayOfWeek: parseInt(dayOfWeek),
        startTime,
        endTime,
        slotDuration: parseInt(slotDuration) || 30,
      },
    });

    res.status(201).json({ message: 'Disponibilité ajoutée avec succès.', availability });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de l’ajout de la disponibilité.' });
  }
};

const deleteAvailability = async (req, res) => {
  try {
    const { id } = req.params;

    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!doctorProfile) {
      return res.status(403).json({ error: 'Action non autorisée.' });
    }

    const availability = await prisma.availability.findUnique({
      where: { id },
    });

    if (!availability || availability.doctorProfileId !== doctorProfile.id) {
      return res.status(404).json({ error: 'Disponibilité non trouvée ou non autorisée.' });
    }

    await prisma.availability.delete({
      where: { id },
    });

    res.json({ message: 'Disponibilité supprimée.' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors de la suppression.' });
  }
};

module.exports = {
  getDoctors,
  getDoctorById,
  updateDoctorProfile,
  getAvailabilities,
  addAvailability,
  deleteAvailability,
};
