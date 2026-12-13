# Stage 12 - Profit, invariants and repeatability

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, **not simulated**). Source-verified.

**Stage verdict: Partially functional.** All settlement seams exist and NAV avoids unrealized weight gain, but no fixed-seed run was executed and B-F01/B-F02 prevent a trustworthy reconciliation.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. |
| Reachable | PASS | A broiler scenario reaches all. |
| Executed | PARTIAL | Each has live callers; no end-to-end run in this audit. |
| Effective | PARTIAL | Sale value, feed cost, welfare premium settle; outlet weight basis and multi-batch clock are defective.
| Observable | PASS | Batch status, grade, notices.
| Settled / durable | PASS | NAV includes herd/inventory/receivables; invariants at boundaries.
| Repeatable / economical | NOT VERIFIED | Second batch works at source but corrupts the shared clock; profitability unproven.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Tick | `runTick` | always | pipeline | advances all systems | Night | state | observation | postings | `tick.ts#runTick` | source-verified |
| Observe | `buildObservation` | always | builder | read-only | n/a | n/a | poultry fields | n/a | `observe.ts#buildObservation` | source-verified |
| Ledger | paid actions | always | `postLedgerEntry` | balanced entries | Night | ledger | receipts | double-entry | `ledger.ts#postLedgerEntry` | source-verified |
| Score | `scoreFarmRun` | run end | scoring | NAV/income/conditions | n/a | n/a | report | NAV | `scoring.ts#scoreFarmRun` | source-verified |
| Invariants | boundary | always | `assertStateInvariants` | throws on invalid | n/a | poultry | harness error | n/a | `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings in this stage

No new finding. The reconciliation is capped by B-F01 (weight basis) and B-F02 (shared clock).

## Positive evidence

- NAV does not mark growing broilers to weight (`livestockNavValueCents` has no weight term), so `live_sale_only` holds in substance even though the string is only a readout.
- Herd condition is a signed delta against the opening baseline and is included in the NAV breakdown; the weaned-head premium is a separate priced seam.
- Invariants run at the boundary and fail closed.

## Negative evidence / gaps

- **No fixed-seed 365-day run** was performed; technical support is source-verified, not runtime-proven.
- **Economic viability is not established.** The chick (400c/head), meat-chicken (130c/lb) and feed/price anchors are provisional; a five-batch year may or may not be profitable with real feed costs.
- A second batch is accepted but the shared herd clock makes the second cycle unreliable (B-F02).
