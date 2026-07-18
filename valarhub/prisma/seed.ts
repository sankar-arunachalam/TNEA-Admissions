import { PrismaClient } from "@prisma/client";
import { createHash } from "crypto";

const prisma = new PrismaClient();

function hashPassword(pw: string): string {
  return createHash("sha256").update(pw).digest("hex");
}

async function main() {
  // Venue
  let venue = await prisma.venue.findFirst({ where: { name: "ValarHub" } });
  if (!venue) {
    venue = await prisma.venue.create({
      data: {
        name: "ValarHub",
        city: "Tirunelveli",
        state: "Tamil Nadu",
        country: "India",
        phone: "+91 90000 00000",
        whatsapp: "+919000000000",
        mapsUrl: "https://maps.google.com/?q=Tirunelveli+box+turf",
        openHour: 6,
        closeHour: 21,
        currency: "INR",
      },
    });
  }

  // Shared ground (Cricket + Football)
  let ground = await prisma.ground.findFirst({ where: { venueId: venue.id } });
  if (!ground) {
    ground = await prisma.ground.create({
      data: {
        venueId: venue.id,
        name: "Main Turf",
        sportsCsv: "CRICKET,FOOTBALL",
      },
    });
  }

  // Pricing rules — same ground, per sport, off-peak vs peak, weekday vs weekend.
  // Peak hours = 17:00–21:00 (evenings). Off-peak = 06:00–17:00.
  const existingRules = await prisma.pricingRule.count();
  if (existingRules === 0) {
    const rules = [
      // FOOTBALL
      { sport: "FOOTBALL", dayType: "WEEKDAY", startHour: 6, endHour: 17, price: 700, paymentMode: "ADVANCE_PERCENT", advanceValue: 30, label: "Off-peak" },
      { sport: "FOOTBALL", dayType: "WEEKDAY", startHour: 17, endHour: 21, price: 1000, paymentMode: "FULL", advanceValue: 0, label: "Peak" },
      { sport: "FOOTBALL", dayType: "WEEKEND", startHour: 6, endHour: 17, price: 900, paymentMode: "ADVANCE_PERCENT", advanceValue: 50, label: "Weekend off-peak" },
      { sport: "FOOTBALL", dayType: "WEEKEND", startHour: 17, endHour: 21, price: 1200, paymentMode: "FULL", advanceValue: 0, label: "Weekend peak" },
      // CRICKET
      { sport: "CRICKET", dayType: "WEEKDAY", startHour: 6, endHour: 17, price: 800, paymentMode: "ADVANCE_PERCENT", advanceValue: 30, label: "Off-peak" },
      { sport: "CRICKET", dayType: "WEEKDAY", startHour: 17, endHour: 21, price: 1100, paymentMode: "FULL", advanceValue: 0, label: "Peak" },
      { sport: "CRICKET", dayType: "WEEKEND", startHour: 6, endHour: 17, price: 1000, paymentMode: "ADVANCE_PERCENT", advanceValue: 50, label: "Weekend off-peak" },
      { sport: "CRICKET", dayType: "WEEKEND", startHour: 17, endHour: 21, price: 1300, paymentMode: "FULL", advanceValue: 0, label: "Weekend peak" },
    ] as const;

    for (const r of rules) {
      await prisma.pricingRule.create({ data: r as never });
    }
  }

  // Staff users
  const ownerUsername = process.env.SEED_OWNER_USERNAME ?? "owner";
  const ownerPassword = process.env.SEED_OWNER_PASSWORD ?? "valarhub123";
  const staffUsername = process.env.SEED_STAFF_USERNAME ?? "staff";
  const staffPassword = process.env.SEED_STAFF_PASSWORD ?? "staff123";

  await prisma.staffUser.upsert({
    where: { username: ownerUsername },
    update: {},
    create: {
      name: "Owner",
      username: ownerUsername,
      passHash: hashPassword(ownerPassword),
      role: "OWNER",
    },
  });
  await prisma.staffUser.upsert({
    where: { username: staffUsername },
    update: {},
    create: {
      name: "Ground Staff",
      username: staffUsername,
      passHash: hashPassword(staffPassword),
      role: "STAFF",
    },
  });

  console.log("Seed complete:");
  console.log(`  Venue: ${venue.name} (${venue.city})`);
  console.log(`  Ground: ${ground.name}`);
  console.log(`  Owner login: ${ownerUsername} / ${ownerPassword}`);
  console.log(`  Staff login: ${staffUsername} / ${staffPassword}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
