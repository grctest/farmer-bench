# Stage 12 - Profit, invariants and repeatability

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, **not simulated**). Source-verified.

**Stage verdict: Partially functional.** The settlement and invariant seams exist and NAV includes herds, but no fixed-seed run was done and C-F01/C-F03 make a multi-year reconciliation unreliable.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. |
| Reachable | PASS | A cow-calf scenario reaches all. |
| Executed | PARTIAL | Live callers exist; no end-to-end run in this audit. |
| Effective | PARTIAL | Calves, cull cows and manure settle; age reset and open-cow class corrupt the cycle.
| Observable | PASS | Status, breeding state, notices.
| Settled / durable | PASS | Ledger balanced; NAV includes herd/inventory/receivables.
| Repeatable / economical | NOT VERIFIED | Second cycle is supported at source but the age reset undermines it; profitability unproven.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Tick | `runTick` | always | pipeline | advances systems | Night | state | observation | postings | `tick.ts#runTick` | source-verified |
| Observe | `buildObservation` | always | builder | read-only | n/a | n/a | herd/breeding fields | n/a | `observe.ts#buildObservation` | source-verified |
| Ledger | paid actions | always | `postLedgerEntry` | balanced entries | Night | ledger | receipts | double-entry | `ledger.ts#postLedgerEntry` | source-verified |
| Score | `scoreFarmRun` | run end | scoring | NAV/income/conditions | n/a | n/a | report | NAV | `scoring.ts#scoreFarmRun` | source-verified |
| Invariants | boundary | always | `assertStateInvariants` | throws on invalid | n/a | livestock | harness error | n/a | `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings in this stage

No new finding. The reconciliation is capped by C-F01, C-F03 and C-F04.

## Positive evidence

- Herd NAV is book value adjusted by head/health/condition ratios; a calf added to head does not mint book value.
- `open_head`, `cull_class`, weaning premium and procedure multiplier all read persisted state, not caller labels.
- Invariants run at boundaries and fail closed.

## Negative evidence / gaps

- **No fixed-seed 365-day run**; technical support is source-verified only.
- **Economic viability not established**: beef-calf 150,000c and cull-cow 140,000c are provisional; feed, pasture, mineral, vet and chore costs are state-priced.
- A second cycle is nominally supported (rebreeding, calving interval), but the age reset and immediate open-cow class make the second year economically distorted.
