# Stage 7 — Negative test

Attempt to sell deadstock; confirm no cash is posted and record whether the failure is explicit or silent.

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Scoped dead ids rejected | `registry-livestock.ts` (2793-2814) | source-verified | Explicit |
| Gate deadstock | `livestock-sale-gate.ts` (602-619) | source-verified | Explicit |
| Engine gate code | `livestock-cohorts.ts#saleGateForHerd` (1736-1783) | source-verified | Explicit |
| Cull outlet forwards code | `animal-care.ts#cull_livestock` via `liveHeadSaleGateBlock` (1044-1050) | source-verified | Explicit |
| Registered code | `DEADSTOCK_NOT_SALEABLE` (tool-codes.ts:207) | source-verified | Works |

## Trace

A sale naming dead animal ids is refused with `DEADSTOCK_NOT_SALEABLE` (domain code echoed). A herd-wide sale is refused by the sale gate's dead-individual check before any quote or ledger write. The cull outlet reuses the same gate. No cash is posted on rejection.

## Agent view

- **Works:** the negative test is explicit, not silent, and settles no money.
- **Broken:** the gate's dead check reads individual records; an aggregate herd with deaths recorded only as movements is not caught there (see F47-4).
- **Fix:** also refuse when undisposed death movements exist for the herd.
