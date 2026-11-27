# Stage 5 — Cross-season persistence — `weed-seedbank`

`weedSeedbank` lives on `FieldState`, which is not rebuilt at a year boundary; the clock rolls year/day while fields, work orders and ledger persist. A second season therefore inherits the bank, and the inherited value changes quality and yield.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Clock crosses year boundary without resetting fields | source-verified | PASS | src/farmbench/engine/clock.ts#advancePhase:118-130 |
| No weed-specific reset in facade/tick/scenario | source-verified | PASS | grep: no `weedSeedbank` in facade.ts, tick.ts, scenario.ts, opening-scenarios.ts |
| Work orders (incl. prior-year sprays/weeds) persist | source-verified | PASS | src/farmbench/engine/scenario.ts:561 only initialization |
| Seedbank value reaches crop quality and yield each season | source-verified | PASS | agronomy.ts:490, :1060, :1154; yield.ts#soilMemoryYieldFactor:343-352 |
| Projection helper compounds across seasons but never settles | source-verified | FINDING (High) | src/farmbench/engine/soil.ts:1155-1203 (zero callers) |

## Full trace

- **Public tool/action + exact schema.** No season-boundary tool; persistence is an engine property. Agent-facing continuation is via `get_field_status` and `scout_field` in season 2.
- **Registration and availability predicate.** Not applicable.
- **Handler.** `runTick` advances the clock and reruns agronomy on the same `FarmState.fields` array.
- **Engine mutation.** Nightly helper continues to grow/control the inherited value; work orders from season 1 remain in `state.workOrders` and still influence `fieldMoaResistance` and `weededRecently` freshness windows.
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) on every one of the 1,460 ticks/year.
- **Persisted state and invariants.** `field.weedSeedbank` survives snapshots; `assertStateInvariants` (invariants.ts:98) re-runs at the boundary and finds no violation.
- **Observation/alert.** Season-2 status/observation reflect the inherited value; no explicit "carryover from last year" alert exists.
- **Ledger/NAV settlement.** Quality-driven harvest value and `soilMemoryYieldFactor` consume the inherited bank; no separate multi-year ledger posting.
- **Exact source symbols.** clock.ts:118-130; tick.ts#runTick:80-106; scenario.ts:561; agronomy.ts:871-884, :1040-1076, :1154; yield.ts#soilMemoryYieldFactor:343-352; soil.ts#projectWeedSeedbank:1155.
- **Evidence class.** source-verified; runtime not re-probed; second-season behavior is analytical, not observed.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS analytically.

## Stage verdict

**Partially functional** — state persistence is real and consequential; the advertised multi-season projection is not the mechanism.
