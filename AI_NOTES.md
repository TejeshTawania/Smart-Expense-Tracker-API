# AI Collaboration & Engineering Notes

This document explains how AI tools were used during development of the Smart Expense Tracker API — what was generated, what I changed, and what I chose not to use.

---

## 1. What Was AI-Generated vs. Written by Me

### AI-Generated
- **Route skeleton** — AI drafted the initial Express route handlers for `POST /expenses`, `GET /expenses`, `GET /expenses/total`, and `DELETE /expenses/:id`, including the basic request/response structure.
- **In-memory store** — AI suggested the `store.js` pattern with `getExpenses` / `setExpenses` as a way to encapsulate shared state.
- **Monthly summary endpoint** — AI drafted the initial grouping logic using `forEach` and `slice(0, 7)` to extract the `YYYY-MM` key. I reviewed the logic and kept it as it correctly handles the `YYYY-MM-DD` date format stored by the API.
- **Test scaffolding** — AI generated the initial test file structure using Jest and Supertest, including the `beforeEach` reset pattern and basic happy-path test cases.

### Written by Me
- **Amount validation order** — I reordered the validation so the missing-field check runs before `Number()` conversion. Without this, `amount: 0` would fall through to the wrong guard and give a misleading error message.
- **Case-insensitive category filter** — AI's initial version used strict equality on category. I added `.toLowerCase()` on both sides since users shouldn't have to match capitalisation exactly.
- **`crypto.randomUUID()` for IDs** — AI suggested using `Date.now().toString()` for IDs. I switched to Node's built-in `crypto.randomUUID()` to generate proper UUIDs without adding a dependency.
- **Test isolation fix** — The AI-generated test file called `writeData([])` from a file store module that no longer existed after I switched to in-memory storage. I replaced this with `setExpenses([])` imported directly from `store.js`, which correctly resets state between tests.

---

## 2. What I Validated and Changed

### A. Module system
AI mixed ESM (`import`/`export`) and CommonJS (`require`) across different code snippets. I standardised everything on CommonJS so Jest works without Babel or experimental flags.

### B. Amount validation
AI's original check was `if (!amount)` which rejects `amount: 0` but accepts `amount: -5`. I replaced it with explicit type and bounds checks:
```js
if (
  typeof newExpense.amount !== "number" ||
  isNaN(newExpense.amount) ||
  newExpense.amount <= 0
) {
  return res.status(400).json({ message: "Amount must be a positive number" });
}
```

### C. Test file bugs
The AI-generated test file had several issues I caught and fixed:
- It imported `require('../src/services/data')` — a module that doesn't exist in the final codebase. This caused the entire suite to crash before any test ran.
- Tests hit `GET /expenses/totals` (wrong path — the actual endpoint is `/total`).
- Tests asserted `res.body.error` but the API returns `res.body.message`.
- Tests covered `GET /` which doesn't exist in the implementation.

I corrected all of these so the test suite accurately reflects what the API actually does.

### D. Storage strategy
AI proposed a JSON file store using `fs.readFileSync` and `fs.writeFileSync`. I replaced it with an in-memory array in `store.js`. The assignment explicitly allows this, and it simplifies test isolation — no file to clean up between test runs.

---

## 3. AI Suggestions I Didn't Use

**JSON file persistence** — AI suggested writing expenses to a local `expenses.json`. I went with in-memory storage instead. It's simpler, the assignment allows it, and tests don't need to manage file state.

**`joi` / `zod` for validation** — AI suggested using a validation library. For four fields, straightforward `if` checks are clearer and avoid adding unnecessary dependencies.

**`uuid` npm package** — AI suggested `npm install uuid`. Node.js has `crypto.randomUUID()` built in since v14.17, so there's no reason to add an external package for this.
