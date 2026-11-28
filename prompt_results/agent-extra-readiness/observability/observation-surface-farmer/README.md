# Observation-surface farmer — audit index

**Verdict: PARTIAL.** `get_observation` is live and `buildObservation` is fresh, and several
previously missing slices (`capabilities`, `farmPlan`, `lineage`) are **now fixed**. Three
gaps remain: `pendingInputs` and readiness items carry no enabling tool, and some active
domains (machinery, bees-distinct, manure) have no first-class observation slice.

Scope: completeness/liveness of every actionable `Observation` slice on a seeded season.
Home life, succession and unrelated tech trees out of scope.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` dispatcher probe run for this audit; **committed-artifact** = committed design doc stating intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Tool exposure | `01-tool-exposure.md` | Works |
| 2 Slice inventory | `02-slice-inventory.md` | Partial |
| 3 Readiness visibility | `03-readiness-visibility.md` | Partial |
| 4 Pending inputs and cash flow | `04-pending-inputs-and-cash-flow.md` | Partial |
| 5 Domain slices | `05-domain-slices.md` | Partial |
| 6 Enabling tools | `06-enabling-tools.md` | Partial |
| 7 Caching | `07-caching.md` | Works |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Works |

Ranked findings and exact fixes: `findings-and-fixes.md`.
