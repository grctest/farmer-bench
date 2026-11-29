# Stage 03 — Hauling, composting and land return

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `haulManure` prices export, mints settled lot | `manure-storage.ts:664` | source-verified |
| `buildCompostPile`/`turnCompost` constants 3/60/0.55 | `:95-97,772,839` | source-verified |
| `applyFinishedCompost` → `applySoilAmendment` | `:885-900` | source-verified |
| Mass debited once from shared pool | `drawManureFromStorage:429-448`; `appliedTodayKg` skip flag | source-verified |

**Trace:** facility → haul/compost → windrow cure (Night) → `applyFinishedCompost` → soil amendment → ledger. No double debit of synchronized applications.

**Findings:** none. Compost-labour gap is recorded in the compost-windrow pack ([F/M-07]).
