import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const spaces = [
  { name: 'Study Room A', capacity: 4 },
  { name: 'Study Room B', capacity: 6 },
  { name: 'Quiet Reading Hall', capacity: 30 },
  { name: 'Computer Lab', capacity: 20 },
  { name: 'Meeting Room', capacity: 10 },
];

async function main() {
  for (const s of spaces) {
    await prisma.space.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
  }
  console.log('Seeded spaces');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
