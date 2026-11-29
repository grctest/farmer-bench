# Stage 05 — Application gates and setbacks

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `MANURE_SETBACK_M` 30/30/90 m + 200/50/800 ft | `manure-application.ts:560,630` | source-verified |
| `manureSetbackCheck` free-will-with-fines | `:630-673` | source-verified |
| `manureWinterSpreadAssessment` + `manureVarianceActive` | `:205` | source-verified |
| Spread changes soil state | `applySoilAmendment` via `applyFinishedCompost:900` | source-verified |

**Trace:** spread order → gates → soil nutrient state → ledger; caller flags ignored in favour of state authority.

**Findings:** none.
