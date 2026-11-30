# Stage 05 — Application gates and setbacks

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `MANURE_SETBACK_M` water/well 30 m, house 90 m; 200/50/800 ft | `manure-application.ts:560,630` | source-verified |
| `manureSetbackCheck` "free will with fines" | `:630-673` | source-verified |
| `manureWinterSpreadAssessment` split bans + variance | `:205` | source-verified |
| Spread changes field nutrient state via `applySoilAmendment` | `soil-amendments.ts`; `applyFinishedCompost:900` | source-verified |

**Trace:** spread order → setback/winter gate → `applySoilAmendment` → soil nutrient state → ledger. A caller-supplied nutrient or variance flag is ignored in favour of state-derived values.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-application.ts gates`, `agronomy.ts winter gate`. No dispatcher probe, live provider, `bun test` or full suite was run.
