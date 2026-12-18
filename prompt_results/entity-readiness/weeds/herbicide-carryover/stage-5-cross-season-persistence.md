# Stage 5 — Cross-season persistence

**Result: Partially functional (state persistence and second-season consequence
are source-verified; a profitable second-season path is not verifiable).**

## Complete trace

| Element | Current-source fact | Evidence class |
|---|---|---|
| Public tool / action | No carryover tool; persistence is a state property. Agent observes it through `get_field_status`/`get_observation` in the new year and plants via `plant_field`. | source-verified |
| Exact schema | `FieldState.herbicideCarryover?: number`; `SimClock{yearIndex, day, phase, ticks}`. | source-verified |
| Registration / availability | `clockToolEntries` publishes `end_phase`/`end_day`/`reflect` previews; the dispatcher owns the actual transition (`runner/dispatcher.ts#invokeToolCore`, `#clampSleepToHorizon`). | source-verified |
| Handler | `clock.ts#advancePhase` line 122–130: day 365, last phase rolls to `{yearIndex: +1, day: 1, phase:'morning', ticks:+1}`; it does not rebuild or reset `state.fields`. | source-verified |
| Engine mutation | `runTick` spreads only the clock before running systems; systems replace fields via `updated` objects that preserve all existing field keys, including carryover, and apply the per-tick decay. | source-verified |
| Scheduler / Night caller | `runTick` is called for all 1,460 ticks/year; Night is the fourth phase. No year-boundary reset of carryover exists in `engine/scheduler/carry-over.ts` (that module governs paused work orders and field-history markers, not chemical residue). | source-verified |
| Persisted state / invariants | Carryover stays on `field`; `assertFieldChemicalState` bounds it after every tick including the first tick of year 1. | source-verified |
| Observation / alert | A carryover surviving into year 1 is disclosed by `weedRiskView`/`weedManagementAlerts` only if ≥0.4; otherwise the raw `get_field_status` number is available. The planting gate computes `elapsed` across the boundary as `(clockYear − appliedYear)×365 + (clockDay − appliedDay)` (field-work.ts line 335). | source-verified (HC-01 caveat) |
| Ledger / NAV settlement | Second-season carryover reduces planting fitness (`crop-completion.ts` line 856) and daily quality (`agronomy.ts` line 1834), feeding graded lots, cash and growing-crop NAV. | source-verified |
| Exact source symbol | `clock.ts#advancePhase`, `tick.ts#runTick`, `agronomy.ts` lines 1481–1572, `field-work.ts` line 335, `invariants.ts#assertFieldChemicalState`. | source-verified |

## Source-derived second-season argument

- A spray at day 360 stamps 0.25; with OM 3% (`daily = 0.038`) the residue after
  the ~5 remaining ticks of year 0 is `0.25 × 0.962^5 ≈ 0.21` and persists into
  year 1 unchanged at rollover.
- Planting on day 1 of year 1 gives `elapsed = (1−0)×365 + (1−360) = 6` days and
  `requiredDays = round(0.21 × 30) = 6`, so the gate is *just* cleared; the
  surviving residue still applies up to −3.2% planting fitness and −2.1%
  soil-memory yield. A second-season residue consequence is therefore
  structurally present.
- Whether an agent can turn that into a profitable rotation decision is **not
  verifiable**: no fixed-seed two-season run was executed, and the declared
  carryover lens is outside the published artifact (HC-05).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Carryover survives a tick, phase and year boundary | `clock.ts#advancePhase` 122–130; `agronomy.ts` updated-field spread 1554–1572 | source-verified |
| Invariant still holds after rollover tick | `tick.ts#runTick` 116–118; `invariants.ts#assertFieldChemicalState` | source-verified |
| Second-season yield consequence is live | `crop-completion.ts` 856; `agronomy.ts` 1834–1843 | source-verified |
| Profitability of the second-season path | — | not verifiable (no probe) |

**Gates:** Exposed n/a; Reachable pass; Executed static pass; Effective pass;
Observable partial (HC-01); Settled/durable pass; Repeatable/economical not
re-probed.
