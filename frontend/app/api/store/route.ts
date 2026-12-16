import { PrismaClient } from "@prisma/client";
import { timingSafeEqual } from "node:crypto";
const db = new PrismaClient();
const json = Response.json.bind(Response);
function admin(req: Request) {
  const expected = Buffer.from(process.env.ADMIN_KEY || "");
  const key = Buffer.from(req.headers.get("x-admin-key") || "");
  return (
    expected.length >= 16 &&
    key.length === expected.length &&
    timingSafeEqual(key, expected)
  );
}
export async function GET(req: Request) {
  if (new URL(req.url).searchParams.has("orders")) {
    if (!admin(req)) return json([], { status: 401 });
    return json(
      await db.purchase.findMany({ orderBy: { created: "desc" }, take: 30 }),
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  return json(await db.product.findMany({ orderBy: { id: "asc" } }));
}
const bad = () => json({ error: "Invalid request" }, { status: 400 });
export async function PATCH(req: Request) {
  if (!admin(req)) return json({}, { status: 401 });
  const body = await req.json().catch(() => null);
  if (
    typeof body?.id !== "string" ||
    !Number.isInteger(body.stock) ||
    body.stock < 0 ||
    body.stock > 9999
  )
    return bad();
  const result = await db.product.updateMany({
    where: { id: body.id },
    data: { stock: body.stock },
  });
  return result.count ? json(result) : bad();
}
export async function POST(req: Request) {
  const cart = await req.json().catch(() => null);
  if (!cart || typeof cart !== "object" || Array.isArray(cart)) return bad();
  const ids = Object.keys(cart).sort();
  if (
    !ids.length ||
    ids.length > 20 ||
    ids.some(
      (id) => !Number.isInteger(cart[id]) || cart[id] < 1 || cart[id] > 99,
    )
  )
    return bad();
  try {
    const order = await db.$transaction(async (tx) => {
      const items = [];
      let total = 0;
      for (const id of ids) {
        const qty = cart[id];
        const result = await tx.product.updateMany({
          where: { id, stock: { gte: qty } },
          data: { stock: { decrement: qty } },
        });
        if (!result.count) throw new Error("stock");
        const { price, name } = await tx.product.findUniqueOrThrow({
          where: { id },
        });
        items.push({ id, name, price, qty });
        total += price * qty;
      }
      return tx.purchase.create({ data: { items, total } });
    });
    return json(order, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "stock")
      return json(
        { error: "Stock changed. Review your bag." },
        { status: 409 },
      );
    throw err;
  }
}
