# Smart Expense Tracker API

A REST API built with **Node.js** and **Express** for tracking personal expenses. Data is stored **in-memory** — no database required.

---

## Features

- Add an expense with title, amount, category, and date
- View all expenses
- Filter expenses by category
- Get total expenditure overall and broken down by category
- Delete an expense by ID
- **Monthly summary** — total and category breakdown grouped by month _(optional)_

---

## Project Structure

```
.
├── README.md
├── AI_NOTES.md
├── package.json
├── src/
│   ├── app.js       # Express app and route handlers
│   ├── server.js    # Starts the HTTP server
│   └── store.js     # In-memory expense store
└── tests/
    └── expenses.test.js
```

---

## Installation

Requires **Node.js v18+**.

```bash
git clone https://github.com/TejeshTawania/Smart-Expense-Tracker-API.git
cd Smart-Expense-Tracker-API
npm install
```

---

## Run the Server

```bash
npm start
```

Server runs at `http://localhost:3000`.

---

## Run Tests

```bash
npm test
```

---

## API Reference

### `POST /expenses`

Add a new expense. All fields are required.

| Field      | Type   | Notes               |
| ---------- | ------ | ------------------- |
| `title`    | string | Non-empty           |
| `amount`   | number | Must be positive    |
| `category` | string | Non-empty           |
| `date`     | string | e.g. `"2026-07-31"` |

**Request:**

```json
{
  "title": "Grocery Shopping",
  "amount": 85.5,
  "category": "Food",
  "date": "2026-07-15"
}
```

**Response `201`:**

```json
{
  "id": "3f6d9c1a-...",
  "title": "Grocery Shopping",
  "amount": 85.5,
  "category": "Food",
  "date": "2026-07-15"
}
```

**Response `400`** (missing or invalid fields):

```json
{ "message": "Missing fields" }
```

---

### `GET /expenses`

Returns all expenses. Optionally filter by category (case-insensitive).

```
GET /expenses
GET /expenses?category=Food
```

**Response `200`:**

```json
[
  {
    "id": "3f6d9c1a-...",
    "title": "Grocery Shopping",
    "amount": 85.5,
    "category": "Food",
    "date": "2026-07-15"
  }
]
```

Returns an empty array `[]` if no expenses exist or no category matches.

---

### `GET /expenses/total`

Returns the overall total and a breakdown by category.

**Response `200`:**

```json
{
  "total": 180.75,
  "byCategory": {
    "Food": 120.75,
    "Utilities": 60.0
  }
}
```

Returns `{ "total": 0, "byCategory": {} }` on an empty dataset.

---

### `DELETE /expenses/:id`

Delete an expense by its ID.

```
DELETE /expenses/3f6d9c1a-...
```

- `204 No Content` — deleted successfully
- `404 Not Found` — no expense with that ID

**Response `404`:**

```json
{ "message": "Expense not found" }
```

---

### `GET /expenses/monthly-summary` _(bonus)_

Returns spending grouped by month (`YYYY-MM`). Pass `?month=YYYY-MM` to get a single month.

```
GET /expenses/monthly-summary
GET /expenses/monthly-summary?month=2026-07
```

**Response — all months:**

```json
{
  "2026-07": {
    "total": 350,
    "count": 2,
    "byCategory": {
      "Food": 250,
      "Travel": 100
    }
  },
  "2026-06": {
    "total": 800,
    "count": 1,
    "byCategory": {
      "Housing": 800
    }
  }
}
```

**Response — single month (`?month=2026-07`):**

```json
{
  "month": "2026-07",
  "total": 350,
  "count": 2,
  "byCategory": {
    "Food": 250,
    "Travel": 100
  }
}
```

Returns `{ month, total: 0, count: 0, byCategory: {} }` if the month has no expenses.
