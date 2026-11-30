# Stage 05 — Application gates and setbacks

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `MANURE_SETBACK_M` 30/30/90 m + 200/50/800 ft | `manure-application.ts:560,630` | source-verified |
| `manureSetbackCheck` / `manureWinterSpreadAssessment` | `:630,205` | source-verified |
| `manureVarianceActive` requires state-issued stamp | `manure-application.ts` | Now-fixed — source-verified |
| Spread changes soil state via `applySoilAmendment` | `manure-storage.ts:900` | source-verified |

**Trace:** `applyFinishedCompost` → shared setback/winter gates → `applySoilAmendment` → soil nutrient state → ledger. A caller-supplied variance boolean is ignored.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-application.ts gates`, `agronomy.ts winter gate`. No dispatcher probe, live provider, `bun test` or full suite was run.
