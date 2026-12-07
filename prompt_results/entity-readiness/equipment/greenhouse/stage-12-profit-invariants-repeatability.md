# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day year be reconciled through enabling and setpoint energy, water, scout and beneficial-release labour, disease losses, storm/flood damage, repair, structure resale and postharvest/direct sales; does a second cycle prove climate, disease and beneficial memory are durable; do guard paths fail safely; and do `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` confirm the seam, its crops and receivables survive the next tick and year boundary?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tick entry point | `src/farmbench/engine/tick.ts#runTick` | source-verified | Confirmed |
| Observation builder | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Confirmed |
| Ledger posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Confirmed |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; greenhouse slice in `invariants-extra.ts#assertGreenhouseState` | source-verified | Confirmed |
| Climate state is persisted (survives tick/year) | `field.greenhouseClimate` in `state.fields`; release ordinals are absolute | source-verified | Confirmed |
| No water cost to reconcile | `advanceGreenhouseNight` charges energy only | source-verified | **GH-H1** |
| Profitability | not computed; no run performed | historical / not run | Not verified |

## Full trace

1. **Public tools** - the full `manage_greenhouse` surface plus build/sell/repair.
2. **Schema** - action-specific.
3. **Handler** - see stages 1-11.
4. **Engine mutation** - persisted climate, structure and ledger.
5. **Scheduler/Night** - `advanceGreenhouseNight` from `labor-system.ts:510`.
6. **Observation** - status and alerts each day.
7. **Ledger/NAV** - energy, scout, service, repair, capital, sale.
8. **Invariants** - all climate fields bounded; seam requires a structure.

## Source-verified specifics and gaps

- Durability is structurally sound: the seam and its release records are ordinary persisted state keyed by absolute ordinals, so a year boundary does not reset them.
- Guard paths (duplicate enable, bad setpoint, fault, invalid release, sold structure) all fail non-destructively.
- **Economic viability is not established.** The audit did not run a 365-day seed, and the prompt explicitly forbids inferring greenhouse profitability from a reference run or one seed. A future probe should record seed, ruleset, opening scenario and horizon, then reconcile energy, scout, service, repair, disease loss and sales.
- **GH-H1** means any profitability reconciliation would be incomplete: the greenhouse water cost is zero by omission, not by design.
