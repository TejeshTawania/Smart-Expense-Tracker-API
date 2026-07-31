const express = require("express");
const { getExpenses, setExpenses } = require("./store");
const crypto = require("crypto");
const app = express();

app.use(express.json());

// Adding an Expense
app.post("/expenses", (req, res) => {
  const { title, amount, category, date } = req.body;
  if (!title || amount === undefined || !category || !date) {
    return res.status(400).json({ message: "Missing fields" });
  }
  const expenses = getExpenses();
  const newExpense = {
    id: crypto.randomUUID(),
    title,
    amount: Number(amount),
    category,
    date,
  };
  if (
    typeof newExpense.amount !== "number" ||
    isNaN(newExpense.amount) ||
    newExpense.amount <= 0
  ) {
    return res
      .status(400)
      .json({ message: "Amount must be a positive number" });
  }

  expenses.push(newExpense);
  setExpenses(expenses);
  res.status(201).json(newExpense);
});
// View all expenses.
app.get("/expenses", (req, res) => {
  const { category } = req.query;
  let expenses = getExpenses();
  if (category) {
    expenses = expenses.filter(
      (expense) => expense.category.toLowerCase() === category.toLowerCase(),
    );
  }
  res.status(200).json(expenses);
});
// Calculate total expenses.

app.get("/expenses/total", (req, res) => {
  const expenses = getExpenses();
  const total = expenses.reduce((acc, e) => acc + e.amount, 0);
  const byCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});
  res.status(200).json({ total, byCategory });
});

// Delete a Expense
app.delete("/expenses/:id", (req, res) => {
  const { id } = req.params;
  const expenses = getExpenses();
  const filteredExpenses = expenses.filter((expense) => expense.id !== id);
  if (filteredExpenses.length === expenses.length) {
    return res.status(404).json({ message: "Expense not found" });
  }
  setExpenses(filteredExpenses);
  res.status(204).json({ message: "Expense deleted successfully" });
});
// Monthly summary — groups expenses by YYYY-MM month
app.get("/expenses/monthly-summary", (req, res) => {
  const { month } = req.query;
  const expenses = getExpenses();

  const summary = {};

  expenses.forEach((e) => {
    const monthKey = String(e.date).slice(0, 7);

    if (!summary[monthKey]) {
      summary[monthKey] = { total: 0, count: 0, byCategory: {} };
    }

    summary[monthKey].total += e.amount;
    summary[monthKey].count += 1;
    summary[monthKey].byCategory[e.category] =
      (summary[monthKey].byCategory[e.category] || 0) + e.amount;
  });

  if (month) {
    const data = summary[month] || { total: 0, count: 0, byCategory: {} };
    return res.status(200).json({ month, ...data });
  }

  res.status(200).json(summary);
});

module.exports = app;
