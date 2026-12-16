# Stage 2 — Opening and eligibility (futures)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Deliverable crop | `bushelOnlyCropBlock` refuses flower bunch crops | Pass |
| Valid quote | `INVALID_HEDGE` when no futures quote exists | Pass |
| Quantity/side | Positive finite quantity; side `long|short` | Pass |
| Cash gate | `INSUFFICIENT_FUNDS` with `requiredCents` and `borrow_operating_line` | Pass |
| Margin posts once | `margin` debit / `cash` credit plus a once-keyed exchange fee (`futures-exchange-fee:<id>:open`) | Pass |
| Unique position id | `FUT-<year>-<day>-<padded (positions.length + 1)>` | **Gap (FUT-A)** |

Finding **FUT-A** (Medium): the id sequence is array-length based. After a position is closed, the next open can reuse an id already held by a later position (e.g. keep `...-001` and `...-003`, length 2 → new `...-003`), breaking `close_position`, margin deposits and marks that resolve by id. Fix: allocate from a persisted high-water mark (as `nextOptionPositionSequence` does for options). Positive regression: open, close, open → three distinct ids. Negative regression: a duplicate id is rejected.
