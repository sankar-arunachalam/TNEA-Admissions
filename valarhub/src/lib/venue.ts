import { prisma } from "./prisma";

// This deployment runs a single venue with a single shared ground.
export async function getVenue() {
  const venue = await prisma.venue.findFirst();
  if (!venue) throw new Error("Venue not seeded. Run `npm run db:seed`.");
  return venue;
}

export async function getGround() {
  const ground = await prisma.ground.findFirst();
  if (!ground) throw new Error("Ground not seeded. Run `npm run db:seed`.");
  return ground;
}
