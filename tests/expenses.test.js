const request = require("supertest");
const app = require("../src/app");
const { setExpenses } = require("../src/store");

async function createExpense(overrides = {}) {
  const defaults = {
    title: "Lunch",
    amount: 250,
    category: "Food",
    date: "2026-07-31",
  };
  return request(app)
    .post("/expenses")
    .send({ ...defaults, ...overrides });
}

beforeEach(() => {
  setExpenses([]);
});

// Tests creating an expense — checks status, returned fields, ID format, persistence, and validation
describe("POST /expenses", () => {
  it("should create an expense and return 201", async () => {
    const res = await createExpense({
      title: "Grocery Shopping",
      amount: 85.5,
      category: "Food",
      date: "2026-07-15",
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Grocery Shopping",
      amount: 85.5,
      category: "Food",
      date: "2026-07-15",
    });
  });

  it("should generate a UUID for each expense", async () => {
    const res = await createExpense();

    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("should generate unique IDs across expenses", async () => {
    const r1 = await createExpense({ title: "A" });
    const r2 = await createExpense({ title: "B" });

    expect(r1.body.id).not.toBe(r2.body.id);
  });

  it("should return all five required fields", async () => {
    const res = await createExpense();

    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("title");
    expect(res.body).toHaveProperty("amount");
    expect(res.body).toHaveProperty("category");
    expect(res.body).toHaveProperty("date");
  });

  it("should persist the expense so GET /expenses returns it", async () => {
    const created = await createExpense({ title: "Coffee" });
    const listRes = await request(app).get("/expenses");
    const found = listRes.body.find((e) => e.id === created.body.id);

    expect(found).toBeDefined();
    expect(found.title).toBe("Coffee");
  });

  it("should return 400 when title is missing", async () => {
    const res = await request(app)
      .post("/expenses")
      .send({ amount: 50, category: "Food", date: "2026-07-15" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  it("should return 400 when title is empty", async () => {
    const res = await createExpense({ title: "" });

    expect(res.status).toBe(400);
  });

  it("should return 400 when amount is missing", async () => {
    const res = await request(app)
      .post("/expenses")
      .send({ title: "Lunch", category: "Food", date: "2026-07-15" });

    expect(res.status).toBe(400);
  });

  it("should return 400 when amount is negative", async () => {
    const res = await createExpense({ amount: -10 });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  it("should return 400 when amount is zero", async () => {
    const res = await createExpense({ amount: 0 });

    expect(res.status).toBe(400);
  });

  it("should return 400 when amount is not a number", async () => {
    const res = await createExpense({ amount: "abc" });

    expect(res.status).toBe(400);
  });

  it("should return 400 when category is missing", async () => {
    const res = await request(app)
      .post("/expenses")
      .send({ title: "Lunch", amount: 50, date: "2026-07-15" });

    expect(res.status).toBe(400);
  });

  it("should return 400 when date is missing", async () => {
    const res = await request(app)
      .post("/expenses")
      .send({ title: "Lunch", amount: 50, category: "Food" });

    expect(res.status).toBe(400);
  });

  it("should not store the expense when validation fails", async () => {
    await createExpense({ amount: -99 });

    const listRes = await request(app).get("/expenses");
    expect(listRes.body).toHaveLength(0);
  });

  it("should return 400 for malformed JSON", async () => {
    const res = await request(app)
      .post("/expenses")
      .set("Content-Type", "application/json")
      .send("{ invalid }");

    expect(res.status).toBe(400);
  });
});

// Tests listing all expenses — empty state, multiple records, and field correctness
describe("GET /expenses", () => {
  it("should return an empty array when no expenses exist", async () => {
    const res = await request(app).get("/expenses");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("should return all expenses", async () => {
    await createExpense({ title: "Lunch" });
    await createExpense({ title: "Taxi" });

    const res = await request(app).get("/expenses");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it("should return expenses with the correct fields", async () => {
    await createExpense({ title: "Lunch", amount: 250, category: "Food", date: "2026-07-31" });

    const res = await request(app).get("/expenses");
    const expense = res.body[0];

    expect(expense).toHaveProperty("id");
    expect(expense.title).toBe("Lunch");
    expect(expense.amount).toBe(250);
    expect(expense.category).toBe("Food");
    expect(expense.date).toBe("2026-07-31");
  });
});

// Tests category filtering — exact match, case-insensitivity, no match, and unfiltered list
describe("GET /expenses?category=", () => {
  beforeEach(async () => {
    await createExpense({ title: "Lunch", amount: 250, category: "Food" });
    await createExpense({ title: "Dinner", amount: 150, category: "Food" });
    await createExpense({ title: "Taxi", amount: 500, category: "Travel" });
    await createExpense({ title: "T-shirt", amount: 300, category: "Shopping" });
  });

  it("should return only expenses in the requested category", async () => {
    const res = await request(app).get("/expenses?category=Food");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((e) => e.category === "Food")).toBe(true);
  });

  it("should be case-insensitive", async () => {
    const res = await request(app).get("/expenses?category=food");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it("should return empty array when category has no matches", async () => {
    const res = await request(app).get("/expenses?category=Entertainment");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("should return all expenses when no category is specified", async () => {
    const res = await request(app).get("/expenses");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
  });
});

// Tests overall and per-category totals — empty dataset, multiple categories, decimal amounts
describe("GET /expenses/total", () => {
  it("should return total 0 with empty byCategory on empty dataset", async () => {
    const res = await request(app).get("/expenses/total");

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
    expect(res.body.byCategory).toEqual({});
  });

  it("should return the correct overall total", async () => {
    await createExpense({ amount: 250, category: "Food" });
    await createExpense({ amount: 500, category: "Travel" });
    await createExpense({ amount: 150, category: "Food" });

    const res = await request(app).get("/expenses/total");

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(900);
  });

  it("should return per-category totals", async () => {
    await createExpense({ amount: 250, category: "Food" });
    await createExpense({ amount: 150, category: "Food" });
    await createExpense({ amount: 500, category: "Travel" });
    await createExpense({ amount: 300, category: "Shopping" });

    const res = await request(app).get("/expenses/total");

    expect(res.body.byCategory).toEqual({
      Food: 400,
      Travel: 500,
      Shopping: 300,
    });
  });

  it("should correctly handle decimal amounts", async () => {
    await createExpense({ amount: 100.5, category: "Food" });
    await createExpense({ amount: 20.25, category: "Food" });
    await createExpense({ amount: 60.0, category: "Utilities" });

    const res = await request(app).get("/expenses/total");

    expect(res.body.total).toBe(180.75);
    expect(res.body.byCategory.Food).toBe(120.75);
  });
});

// Tests deletion — successful delete, store integrity, 404 on missing ID
describe("DELETE /expenses/:id", () => {
  it("should return 204 on successful delete", async () => {
    const created = await createExpense();
    const res = await request(app).delete(`/expenses/${created.body.id}`);

    expect(res.status).toBe(204);
  });

  it("should remove the expense from the store", async () => {
    const created = await createExpense();
    await request(app).delete(`/expenses/${created.body.id}`);

    const listRes = await request(app).get("/expenses");
    expect(listRes.body.find((e) => e.id === created.body.id)).toBeUndefined();
  });

  it("should not remove other expenses", async () => {
    const r1 = await createExpense({ title: "A" });
    const r2 = await createExpense({ title: "B" });
    const r3 = await createExpense({ title: "C" });

    await request(app).delete(`/expenses/${r2.body.id}`);

    const listRes = await request(app).get("/expenses");
    const ids = listRes.body.map((e) => e.id);

    expect(ids).toContain(r1.body.id);
    expect(ids).toContain(r3.body.id);
    expect(ids).not.toContain(r2.body.id);
  });

  it("should return 404 when deleting a non-existent ID", async () => {
    const res = await request(app).delete("/expenses/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("message");
  });

  it("should not modify the store when ID is not found", async () => {
    await createExpense({ title: "Should Remain" });
    await request(app).delete("/expenses/nonexistent");

    const listRes = await request(app).get("/expenses");
    expect(listRes.body).toHaveLength(1);
  });
});

// Full flows simulating real usage — create/read/delete sequence, multi-category totals, invalid input rejection
describe("end-to-end flows", () => {
  it("create → list → total → delete → list", async () => {
    const created = await createExpense({ title: "Lunch", amount: 250, category: "Food" });
    const id = created.body.id;

    expect((await request(app).get("/expenses")).body).toHaveLength(1);

    const total = await request(app).get("/expenses/total");
    expect(total.body.total).toBe(250);
    expect(total.body.byCategory.Food).toBe(250);

    expect((await request(app).delete(`/expenses/${id}`)).status).toBe(204);
    expect((await request(app).get("/expenses")).body).toEqual([]);
  });

  it("multi-category totals are calculated correctly", async () => {
    await createExpense({ amount: 250, category: "Food" });
    await createExpense({ amount: 150, category: "Food" });
    await createExpense({ amount: 500, category: "Travel" });
    await createExpense({ amount: 500, category: "Travel" });
    await createExpense({ amount: 300, category: "Shopping" });

    const res = await request(app).get("/expenses/total");

    expect(res.body.total).toBe(1700);
    expect(res.body.byCategory).toEqual({
      Food: 400,
      Travel: 1000,
      Shopping: 300,
    });
  });

  it("invalid requests are rejected and nothing is stored", async () => {
    await createExpense({ title: "" });
    await createExpense({ amount: -1 });
    await createExpense({ amount: 0 });

    const list = await request(app).get("/expenses");
    expect(list.body).toHaveLength(0);
  });
});

// Tests the bonus monthly summary endpoint — grouping by month, filtering by ?month=, empty cases
describe("GET /expenses/monthly-summary", () => {
  it("should return an empty object when no expenses exist", async () => {
    const res = await request(app).get("/expenses/monthly-summary");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
  });

  it("should group expenses by month with total, count, and byCategory", async () => {
    await createExpense({ amount: 100, category: "Food", date: "2026-07-05" });
    await createExpense({ amount: 50, category: "Travel", date: "2026-07-20" });
    await createExpense({ amount: 200, category: "Housing", date: "2026-06-01" });

    const res = await request(app).get("/expenses/monthly-summary");

    expect(res.status).toBe(200);
    expect(res.body["2026-07"]).toEqual({
      total: 150,
      count: 2,
      byCategory: { Food: 100, Travel: 50 },
    });
    expect(res.body["2026-06"]).toEqual({
      total: 200,
      count: 1,
      byCategory: { Housing: 200 },
    });
  });

  it("should return a single month's summary when ?month= is provided", async () => {
    await createExpense({ amount: 100, category: "Food", date: "2026-07-05" });
    await createExpense({ amount: 200, category: "Housing", date: "2026-06-01" });

    const res = await request(app).get("/expenses/monthly-summary?month=2026-07");

    expect(res.status).toBe(200);
    expect(res.body.month).toBe("2026-07");
    expect(res.body.total).toBe(100);
    expect(res.body.count).toBe(1);
    expect(res.body.byCategory).toEqual({ Food: 100 });
  });

  it("should return zero values for a month that has no expenses", async () => {
    await createExpense({ amount: 100, category: "Food", date: "2026-07-05" });

    const res = await request(app).get("/expenses/monthly-summary?month=2026-01");

    expect(res.status).toBe(200);
    expect(res.body.month).toBe("2026-01");
    expect(res.body.total).toBe(0);
    expect(res.body.count).toBe(0);
    expect(res.body.byCategory).toEqual({});
  });

  it("should accumulate multiple categories within the same month", async () => {
    await createExpense({ amount: 250, category: "Food", date: "2026-07-01" });
    await createExpense({ amount: 150, category: "Food", date: "2026-07-15" });
    await createExpense({ amount: 500, category: "Travel", date: "2026-07-20" });

    const res = await request(app).get("/expenses/monthly-summary?month=2026-07");

    expect(res.body.total).toBe(900);
    expect(res.body.count).toBe(3);
    expect(res.body.byCategory).toEqual({ Food: 400, Travel: 500 });
  });
});
