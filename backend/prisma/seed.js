const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // Clean database
  await prisma.appointment.deleteMany({});
  await prisma.availability.deleteMany({});
  await prisma.patientProfile.deleteMany({});
  await prisma.doctorProfile.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Base de données nettoyée.');

  // Hash password
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Patient User
  const patientUser = await prisma.user.create({
    data: {
      email: 'moussa@gmail.com',
      password: passwordHash,
      name: 'Moussa Diop',
      role: 'PATIENT',
      patientProfile: {
        create: {
          phoneNumber: '+221 77 123 45 67',
          bloodGroup: 'O+',
          gender: 'M',
          dateOfBirth: new Date('1990-05-15'),
        },
      },
    },
  });

  console.log('Patient témoin créé : Moussa Diop');

  // 2. Create Doctors
  const doctorsData = [
    {
      name: 'Dr. Aicha Ndiaye',
      email: 'aicha.ndiaye@sante.sn',
      specialty: 'Pédiatre',
      location: 'Mermoz, Dakar',
      bio: 'Pédiatre avec plus de 10 ans d’expérience, spécialisée dans la nutrition infantile.',
      phoneNumber: '+221 77 987 65 43',
      availabilities: [
        { dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }, // Lundi matin
        { dayOfWeek: 3, startTime: '14:00', endTime: '17:00' }, // Mercredi après-midi
      ],
    },
    {
      name: 'Dr. Cheikh Tidiane Sow',
      email: 'cheikh.sow@sante.sn',
      specialty: 'Généraliste',
      location: 'Plateau, Dakar',
      bio: 'Médecin généraliste dévoué, disponible pour toute la famille. Consultations physiques et conseils.',
      phoneNumber: '+221 78 555 44 33',
      availabilities: [
        { dayOfWeek: 2, startTime: '09:00', endTime: '17:00' }, // Mardi toute la journée
        { dayOfWeek: 4, startTime: '09:00', endTime: '17:00' }, // Jeudi toute la journée
      ],
    },
    {
      name: 'Dr. Fatou Bensouda',
      email: 'fatou.bensouda@sante.sn',
      specialty: 'Cardiologue',
      location: 'Fann, Dakar',
      bio: 'Spécialiste en cardiologie et hypertension artérielle. Ancien interne des hôpitaux de Dakar.',
      phoneNumber: '+221 76 444 33 22',
      availabilities: [
        { dayOfWeek: 5, startTime: '10:00', endTime: '13:00' }, // Vendredi matin
      ],
    },
  ];

  for (const doc of doctorsData) {
    const user = await prisma.user.create({
      data: {
        email: doc.email,
        password: passwordHash,
        name: doc.name,
        role: 'DOCTOR',
        doctorProfile: {
          create: {
            specialty: doc.specialty,
            location: doc.location,
            bio: doc.bio,
            phoneNumber: doc.phoneNumber,
            availabilities: {
              create: doc.availabilities.map((avail) => ({
                dayOfWeek: avail.dayOfWeek,
                startTime: avail.startTime,
                endTime: avail.endTime,
                slotDuration: 30,
              })),
            },
          },
        },
      },
    });
    console.log(`Médecin créé : ${doc.name} (${doc.specialty})`);
  }

  console.log('Seed terminé avec succès !');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
