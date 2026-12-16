import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const products: [string, string, string, string, number][] = [
  [
    "arc",
    "Arc One",
    "Audio",
    "Over-ear headphones · Active noise cancellation · 40 h battery",
    249,
  ],
  [
    "core",
    "Core AX",
    "Networking",
    "Mesh router · Wi-Fi 6 · Dual gigabit Ethernet",
    159,
  ],
  [
    "type",
    "Type 65",
    "Workspace",
    "Mechanical keyboard · Tactile switches · USB-C",
    129,
  ],
  [
    "link",
    "Link 8",
    "Networking",
    "Desktop switch · 8 gigabit ports · Fanless cooling",
    89,
  ],
  [
    "arc-s",
    "Arc Sand",
    "Audio",
    "Over-ear headphones · Transparency mode · 32 h battery",
    219,
  ],
  [
    "type-s",
    "Type Carbon",
    "Workspace",
    "Mechanical keyboard · Linear switches · Bluetooth",
    149,
  ],
];
async function seed() {
  for (const [id, name, category, spec, price] of products)
    await db.product.upsert({
      where: { id },
      update: {},
      create: { id, name, category, spec, price, stock: 12 },
    });
}
seed().finally(() => db.$disconnect());
