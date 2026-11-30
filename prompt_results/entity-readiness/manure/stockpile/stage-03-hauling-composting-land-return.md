# Stage 03 — Hauling, composting and land return

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `haulManure` prices export, settled lot | `manure-storage.ts:664` | source-verified |
| Compost constants 3/60/0.55 | `:95-97,772,839` | source-verified |
| `applyFinishedCompost` → `applySoilAmendment` | `:885-900` | source-verified |
| Mass debited once | `drawManureFromStorage:429-448` | source-verified |

**Trace:** stockpile → haul/windrow → cure → soil amendment → ledger. Setback/winter gates state-derived.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `agronomy.ts#applyFinishedCompost (live weather winter gate)`, `manure haul tools`. No dispatcher probe, live provider, `bun test` or full suite was run.
