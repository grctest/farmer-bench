# Stage 12 - Profit, invariants and repeatability

**Entity:** `layer`. **Scenario:** seed `farmer-seed-11`, `realism_v1`, 60 hens, coop + range, 365 days (chosen, **not simulated**). Source-verified.

**Stage verdict: Partially functional.** Every settlement seam needed for a 365-day reconciliation exists and the invariants cover poultry state, but no fixed-seed run was executed and the lifecycle/pricing defects above mean a full profitable cycle is not demonstrated.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` are all engine entry points.
| Reachable | PASS | A layer scenario reaches all of them without hidden state.
| Executed | PARTIAL | Each seam has live callers; no end-to-end run was performed in this audit.
| Effective | PARTIAL | Eggs/spent hens/manure/receivables are consumed by settlement; lay factor and spent-hen price are defective (L-F01, L-F02).
| Observable | PASS | `buildObservation` publishes poultry state and next actions; status tools publish herd detail.
| Settled / durable | PASS | NAV counts herd value, inventory and receivables; invariants run at boundaries.
| Repeatable / economical | NOT VERIFIED | Second cycle (molt/next batch) is supported at source; profitability is not established.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Tick | `runTick` | always | system pipeline | advances clock, livestock, finance, market | Night pass | whole state | observation | postings | `tick.ts#runTick` | source-verified |
| Observe | `buildObservation` | always | observation builder | none (read) | n/a | reads state | poultry fields | n/a | `observe.ts#buildObservation` | source-verified |
| Ledger | every paid action | always | `postLedgerEntry` | balanced entries | Night settlement | ledger, `finance.cashCents` derived | receipts | double-entry | `ledger.ts#postLedgerEntry` | source-verified |
| Score | `scoreFarmRun` | run end | scoring | NAV, income, conditions | n/a | reads opening vs current | report | NAV | `scoring.ts#scoreFarmRun` | source-verified |
| Invariants | boundary | always | `assertStateInvariants` | throws on invalid state | n/a | poultry/livestock/apiary | harness error | n/a | `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings in this stage

No new finding. The economic result is capped by L-F01 and L-F02, and no fixed-seed result exists.

## Positive evidence

- Herd value is not marked to live weight: `livestockNavValueCents` scales opening book value by head/health/condition ratios only, so a growing batch does not accrue unrealized weight gain into NAV. This matches the live-sale-only intent.
- `scoreFarmRun` has a herd-condition seam whose basis is `livestockNavValueCents against the opening herd value`; herd assets and liabilities are included in the NAV breakdown.
- `assertPoultryState` fails closed: duplicate batch ids, out-of-range photoperiod, negative molt count and a placed broiler without an age stamp are harness errors rather than silent drift.

## Negative evidence / gaps

- **No fixed-seed 365-day run** was performed; technical support is source-verified, not runtime-proven.
- **Economic viability is not established**: the 320c/dozen and 150c/head anchors are provisional; feed, chore, bedding and vet costs are state-priced, but no net-margin arithmetic can substitute for a run.
- A second cycle is supported (molt recovery, terminal batch compaction), but the molt multiplier and the registration penalty mean the second cycle is worse than the first without any offsetting benefit.
