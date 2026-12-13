# Stage 6 - Failure

**Question:** does `writeDownCoopFailure` wipe equity and reduce NAV, not just log a notice?

**Answer:** yes, it posts a real loss and zeroes both the ledger asset and the state equity.

## What works (source-verified)

- `writeDownCoopFailure` (`src/farmbench/engine/coop-system.ts:469-556`) runs in the Night lending pass (`src/farmbench/engine/finance/lending-night.ts:121-122`) when a failure event is recorded for the year.
- It clears the whole `coop_equity` ledger balance with a `losses` debit, sets `coop.equityCents = 0`, `membershipShares = 0` and `failedYearIndex`, writes a `COOP_FAILURE` notice, and applies standing penalties to the co-op neighbour and the `coop_contract` counterparty (`:544-555`).
- The write-down removes the haircut value from NAV: the `coopEquity` bucket was `round(equity × 0.85)` (`src/farmbench/engine/scoring.ts:327-328`) and becomes zero, so NAV falls by that amount (plus the loss already reflects the full ledger asset).
- Failure is triggered by the agent tool `record_coop_failure` (`finance.ts:2373-2406`) or by the engine at day 365 when a call defaulted that year (`coop-system.ts:142-168`), and is idempotent per year through `coop_failure_written:<year>` (`:482-483`).

## What is broken or missing for an agent

### C37-04 - Failure is agent-declarable with no evidence and does not gate re-entry

`record_coop_failure` only checks that a co-op record exists and that the year key is not already present (`finance.ts:2379-2403`). The agent can declare the co-op failed at any time, and `join_coop` does not check `failedYearIndex` (only the departure cooldown, `finance.ts:2023-2038`), so it can rejoin immediately after a failure. The loss is real, so this is self-harm rather than a mint, but it lets an agent fabricate a failure event that the world did not produce.

**Fix:** require an engine failure trigger (a defaulted call) for the write-down, or label the tool as a scenario/debug lever and gate re-entry after a failure.

### Aftermath

`writeDownCoopFailure` leaves `cashPatronageCents`, `deliveredBushels` and `patronizedBushels` on the record and keeps the `coop` object. The debt marker from the defaulted call is not cleared, and `pay_coop_call` can restore equity in a failed co-op if the debt year matches (see [stage-05-capital-calls.md](stage-05-capital-calls.md)).

## Evidence

- Source symbols: `writeDownCoopFailure`, `scheduleEngineCoopFailure`, `record_coop_failure`, `coopFailureExposure`.
- Live-caller chain: Night -> `lending-night.ts:121-122` -> `writeDownCoopFailure` (`coop-system.ts:469`) -> ledger (`:497-516`) -> equity zero (`:532-543`).
- No dispatcher probe was run.
