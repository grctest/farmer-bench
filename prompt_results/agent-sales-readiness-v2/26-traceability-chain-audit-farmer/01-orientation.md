# Stage 1 — Orientation

## Scope

Does `buildObservation` expose lot lineage, custody gaps and audit status
before a sale?

## What the docs claim

`lat.md/compliance-trade.md` states that compliance evidence is persisted and
that `operationsLogCoverage` and `chainAuditReport` score what operators
actually recorded. `lat.md/crops.md` describes the field → harvested lot →
stored grain lineage (`harvestReport`, `seedLotId`, `processedFromLotId`), and
`lat.md/enterprise-economics.md` says sale paths resolve `settledLotPriceCents`
from engine truth.

## What the code exposes

| Surface | File / symbol | What it reads |
|---|---|---|
| `sales.saleableLots[]` | `src/farmbench/engine/observe-views.ts` (`buildSalesObservationSlices`, ~1596–1830) | `lot.traceable` via `traceabilityComplete`, `lot.provenanceLotId` via `traceabilityLotId` |
| `sales.credentials.chain` | `src/farmbench/engine/observe-views.ts:2480–2502` | counts `state.chainAudit.records` (recorded rows only), not `chainAuditReport` |
| `get_lot_provenance` | `src/farmbench/tools/registry/quotes.ts:654` | per-lot `traceable`, `provenanceLotId`, `sourceLotId` |
| `get_food_safety_status` | `src/farmbench/tools/registry/w3-read-tools.ts:404` | per-lot `traceable`, `traceabilityLotId`, residual gates |
| `get_chain_audit` / `get_lifecycle_duties` | `foundation.ts:208`, `w3-read-tools.ts:603` | full duty report and per-duty status |

## Fixed-seed evidence (`--seed 1`)

`run/probe-chain-audit-loop.ts` (morning, opening state, injected traced and
untraced corn lots):

- `get_lot_provenance` correctly reports both lots:
  `{"id":"L-PROBE-TRACED-CORN","traceable":true,...}` and
  `{"id":"L-PROBE-UNTRACED-CORN","traceable":false,"provenanceLotId":"UNTRACEABLE"}`.
- `get_observation` shows `sales.saleableLots` with `traceable` and
  `provenanceLotId`, but the default observation only contains **one** of the
  two lots — `SALES_SLICE_CHAR_BUDGET` (900 chars, `observe-views-slices.ts`)
  trims the floor slice to one row.
- `sales.credentials.chain` is `null` before any audit row and is **absent**
  after a recorded row because `credentials` is last in `SALES_SLICE_PRUNE_ORDER`
  and the sales projection exceeds its 900-char budget. (`OBS_CHAIN_AFTER` is
  `undefined`.)
- With the budget disabled, `sales.credentials.chain` reports
  `complete:1, missing:1` for the same state where `get_chain_audit` reports
  `complete:1, missing:30, total:31` — the observation summary counts only
  recorded rows, never the 31 published duties.
- `get_apiary_quality`'s description claims "chain-of-custody audit state"
  (`foundation.ts:200–205`), but `apiaryQuality` (`engine/apiary-quality.ts`)
  contains no chain-audit read.

## Verdict

**Partially works, but the pre-sale orientation surface is lossy.**

- `traceabilityComplete` per lot is reachable through three read tools, and
  `saleableLots[].traceable` exists in the observation.
- Custody/audit **status before any record is written does not exist** in the
  observation (`chain` is null), and even after recording, the observation only
  shows a partial count that contradicts the audit report.
- The 900-char budget can hide every saleable lot after the first, so an agent
  cannot reliably orient on all lineage gaps from one observation call.

See findings F3 and F4 in [findings-and-fixes.md](findings-and-fixes.md).

