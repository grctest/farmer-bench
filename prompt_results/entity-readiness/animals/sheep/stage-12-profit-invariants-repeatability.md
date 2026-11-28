# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (technical support only; economics not verifiable).** Source-verified; runtime not re-probed. Finding SH-08 (Medium) carries into the second cycle.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` advances four phases/day, 365-day horizon | `engine/tick.ts:80`, `engine/clock.ts` | source-verified |
| `buildObservation` exposes herd/lots/receivables | `engine/observe.ts:2377` | source-verified |
| `postLedgerEntry` settles cash/receivables once | `engine/ledger.ts` | source-verified |
| `scoreFarmRun` includes herd value/manure | `engine/scoring.ts` | source-verified |
| `assertStateInvariants` holds bounded/non-negative fields | `engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool/schema:** `run_tick`/`advance` orchestration; `get_observation`, `get_ledger`, `get_farm_status`.
- **Registration/availability:** orchestration tools provider-visible; no hidden state for a correct agent.
- **Handler:** `runTick` calls herd enrichment (`livestock-tick.ts`), observe (`observe.ts:2377`), ledger (`ledger.ts`), scoring (`scoring.ts`).
- **Engine mutation:** annual-shear gate (`woolLastShearYearIndex`, `yearIndex`), gestation accumulator, litter/replacement/genetics memory persist across year boundary.
- **Scheduler/Night:** Night settlement in `runTick`; phase clock 4×/day.
- **Persisted state/invariants:** herd, lamb/wool lots, receivables, manure, `yearIndex`; `state/invariants.ts:104`.
- **Observation/alert:** `buildObservation` discloses state and next enabling tool.
- **Ledger/NAV:** cash recomputed from ledger; NAV includes herd + lots + manure once.
- **Exact symbols:** `runTick` `tick.ts:80`; `buildObservation` `observe.ts:2377`; `postLedgerEntry` `ledger.ts`; `scoreFarmRun` `scoring.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

Source arithmetic: 147 d gestation < 365 d; 28 d copper withdrawal = 112 ticks; annual shear keyed to `yearIndex`. Guard paths (out-of-range flock, cattle mineral-mix, second shear, toxic-withdrawal sale) are specific and non-destructive at source. **Not established:** a fixed-seed 365-day sheep-year profit, runtime NAV durability, harness-fault freedom, or a second-cycle economic reconciliation. Technical support and economic viability are reported separately; neither the scripted reference nor one seed establishes flock profitability.
