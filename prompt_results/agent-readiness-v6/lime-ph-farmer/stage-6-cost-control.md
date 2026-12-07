# Stage 6 -- Cost control

Reconcile soil-test, lime purchase, spreader/machine/operator, fuel/wear and queued-order
costs against `get_field_budget` and actual yield.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_field_budget` registered in `observabilityToolEntries` |
| Reachable | pass | `*` |
| Executed | pass | reads state-derived and caller-authored budget figures |
| Effective | partial | caller-authored budget figures are assumptions, not proof of return |
| Observable/recoverable | pass | cost components read out (`depositCents`, `costCents`, ledger) |
| Settled/durable | pass | `postLedgerEntry` (`ledger.ts`) |
| Repeatable/economical | not verified | no run |

## Trace

- Costs: `SOIL_TEST_COST_CENTS_PER_COMPOSITE` (`soil-test.ts:17`), lime order cost via
  `placeInputOrder` (`input-market.ts`), machine/operator time and `FORCED_WORK_*` uplift on
  `trafficOverride` (`machinery.ts:214`, `:236`), inventory value `valueTaken`
  (`crop-operations.ts:659`).
- Budget: `get_field_budget` (`src/farmbench/tools/registry/observability.ts`).
- Ledger: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`).
- Source symbol: `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Evidence class: **source-verified**.

## Result

Costs settle through the ledger, but the budget readout is caller-authored and yield is not
realised without a run. Partial.
