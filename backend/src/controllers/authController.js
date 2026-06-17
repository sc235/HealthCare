const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_sante_senegal_2026';

const register = async (req, res) => {
  try {
    const { email, password, name, role, phoneNumber, specialty, location, bio } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: 'Tous les champs obligatoires doivent être remplis (email, password, name, role).' });
    }

    if (!['PATIENT', 'DOCTOR'].includes(role)) {
      return res.status(400).json({ error: 'Rôle invalide. Doit être PATIENT ou DOCTOR.' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Cet email est déjà utilisé.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user with transaction to ensure profile creation
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role,
        },
      });

      if (role === 'PATIENT') {
        await tx.patientProfile.create({
          data: {
            userId: newUser.id,
            phoneNumber,
          },
        });
      } else if (role === 'DOCTOR') {
        if (!specialty || !location) {
          throw new Error('La spécialité et la localisation sont requises pour un médecin.');
        }
        await tx.doctorProfile.create({
          data: {
            userId: newUser.id,
            specialty,
            location,
            bio,
            phoneNumber,
          },
        });
      }

      return newUser;
    });

    res.status(201).json({ message: 'Utilisateur créé avec succès.', userId: user.id });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Une erreur est survenue lors de l’inscription.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Veuillez saisir votre email et mot de passe.' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        patientProfile: true,
        doctorProfile: true,
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'Identifiants incorrects.' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Identifiants incorrects.' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const profileId = user.role === 'PATIENT' ? user.patientProfile?.id : user.doctorProfile?.id;

    res.json({
      message: 'Connexion réussie.',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profileId,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Une erreur est survenue lors de la connexion.' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        patientProfile: true,
        doctorProfile: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    const profile = user.role === 'PATIENT' ? user.patientProfile : user.doctorProfile;

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      profile,
    });
  } catch (error) {
    res.status(500).json({ error: 'Impossible de récupérer le profil.' });
  }
};

module.exports = { register, login, getMe };
