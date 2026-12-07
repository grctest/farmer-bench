# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that readiness drives correct chores, or is the mechanic cosmetic?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| readiness is a real projection, not a constant | Pass | derived from `careStatus` per herd (`observe-views.ts:3131-3187`) |
| chore actions settle state | Pass | `husbandry_task` handler (`animal-care.ts:352+`) |
| feedback loop closes | Pass by construction | fresh state-keyed projection |
| 365-day evidence | Not verified | no run executed | runtime |

## Stage trace

- Tool/schema: readiness + husbandry action.
- Handler: projection and action both live.
- Engine mutation: care ledger and reserves.
- Scheduler/Night caller: task hours and nightly welfare.
- Persisted state/invariants: dedupe per tick.
- Observation/alert: due reasons shrink as the ledger updates.
- Ledger/NAV: care costs are posted; the loop does not depend on profitability.

**Stage verdict: not verifiable for the 365-day claim.** The mechanical loop is source-verified; runtime was not re-probed.

