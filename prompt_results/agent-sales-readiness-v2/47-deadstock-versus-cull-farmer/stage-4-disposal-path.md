# Stage 4 - Disposal path

Question: can the agent actually dispose of deadstock, and does that action settle any cash or cost?

## What works

- Disposal is exposed as a husbandry task: `manage_livestock action:dispose` (handler in `src/farmbench/tools/registry/animal-care.ts:657-775`; direct-chore routing in `src/farmbench/tools/livestock/registry-livestock.ts:3000-3015` records a `dispose` care task after transport mortality).
- The action is priced, not free: renderer collection costs 5,000 cents to `losses`, on-farm compost costs 1,500 cents and requires a bedding task within 30 days (`animal-care.ts:720-745`, `COMPOST_COLD` refusal otherwise).
- Late disposal adds `LATE_DISPOSAL_FINE_CENTS` and a health penalty (`animal-care.ts:736-760`).
- A successful disposal removes the dead individual records, which clears the sale gate for the herd (`animal-care.ts:753-775`).
- `manage_feed_safety action:dispose` also settles an inventory disposal with a balanced ledger entry (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1339-1380`).

## What is broken or missing

- Disposal does not remove the death movement record, only the individual status and a care task is recorded; that is fine for pairing, but the agent sees `deathDay` remain in observation until `disposed` flips true. No defect.
- The disposal methods are limited to `render`/`compost`; the renderer is always available, so there is no dead end.

## Fix

No fix required. Optional: report the running disposal cost (method + fine) in the tool response so the agent can choose compost vs renderer knowingly - it already returns `method` and `methodCents`.
