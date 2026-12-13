# Stage 12 - Profit, invariants and repeatability

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, **not simulated**). Source-verified.

**Stage verdict: Partially functional.** The settlement and invariant seams exist and NAV includes the pen, but no fixed-seed run was done and FF-F02/FF-F03/FF-F04 make a per-head reconciliation unreliable.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`.
| Reachable | PASS | A feedlot scenario reaches all.
| Executed | PARTIAL | Live callers; no end-to-end run in this audit.
| Effective | PARTIAL | Carcass sale, feed, vet settle; outlet weight basis and phase bands are defective.
| Observable | PASS | Status, grade, notices.
| Settled / durable | PASS | Ledger balanced; NAV includes herd/inventory/receivables.
| Repeatable / economical | NOT VERIFIED | A second pen is supported; profitability unproven.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Tick | `runTick` | always | pipeline | advances systems | Night | state | observation | postings | `tick.ts#runTick` | source-verified |
| Observe | `buildObservation` | always | builder | read-only | n/a | n/a | herd fields | n/a | `observe.ts#buildObservation` | source-verified |
| Ledger | paid actions | always | `postLedgerEntry` | balanced entries | Night | ledger | receipts | double-entry | `ledger.ts#postLedgerEntry` | source-verified |
| Score | `scoreFarmRun` | run end | scoring | NAV/income/conditions | n/a | n/a | report | NAV | `scoring.ts#scoreFarmRun` | source-verified |
| Invariants | boundary | always | `assertStateInvariants` | throws on invalid | n/a | livestock | harness error | n/a | `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings in this stage

No new finding; capped by FF-F02, FF-F03 and FF-F04.

## Positive evidence

- Herd NAV is book value adjusted by head/health/condition, not live weight, so a finishing pen does not accrue unrealized gain into NAV; the value appears at sale.
- Grade, cull class, welfare and slots all read persisted state, not caller labels.
- Invariants run at boundaries and fail closed.

## Negative evidence / gaps

- **No fixed-seed 365-day run**; technical support is source-verified only.
- **Economic viability not established.** The graded-carcass 210c/lb and 120,000c/head anchors are provisional; the outlet disagreement (~61%) alone is larger than any plausible margin, so the first fix should be FF-F03 before any profitability claim.
- A second pen/cycle is accepted, but the phase trap repeats.
