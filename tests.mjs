import test from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
const db = new PrismaClient();
const url = "http://127.0.0.1:8181/api/store";
const post = (cart) =>
  fetch(url, { method: "POST", body: JSON.stringify(cart) });
test("reject empty and negative quantities", async () => {
  for (const cart of [{}, { arc: -1 }, { arc: 1.5 }])
    assert.equal((await post(cart)).status, 400);
});
test("deny anonymous administration", async () => {
  assert.equal((await fetch(url + "?orders")).status, 401);
  assert.equal((await fetch(url, { method: "PATCH" })).status, 401);
});
test("rollback and serialize simultaneous purchases", async () => {
  const id = randomUUID();
  let order;
  try {
    await db.product.create({
      data: {
        id,
        name: "Test",
        price: 7,
        category: "Test",
        spec: "Test",
        stock: 1,
      },
    });
    assert.equal((await post({ [id]: 1, ["zz" + id]: 1 })).status, 409);
    const results = await Promise.all([post({ [id]: 1 }), post({ [id]: 1 })]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    order = await results.find((r) => r.ok).json();
    assert.equal(order.total, 7);
    assert.equal((await db.product.findUnique({ where: { id } })).stock, 0);
  } finally {
    if (order) await db.purchase.delete({ where: { id: order.id } });
    await db.product.deleteMany({ where: { id } });
    await db.$disconnect();
  }
});
