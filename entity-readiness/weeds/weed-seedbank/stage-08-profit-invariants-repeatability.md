# Stage 8 — Profit, invariants and repeatability — `weed-seedbank`

The seedbank reaches settled value through two live quality/yield seats, and state survives a repeat season, but there is no dedicated field-bound invariant or NAV bucket, and no seedbank-specific profitability evidence in the committed reference artifact. Technical support and economics are reported separately.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Seedbank debits crop quality via `fieldPestQuality` | source-verified | PASS | src/farmbench/engine/agronomy.ts:490, :525, :1060 |
| Seedbank reaches yield via `soilMemoryYieldFactor` | source-verified | PASS | src/farmbench/engine/agronomy.ts:1154; src/farmbench/engine/yield.ts#soilMemoryYieldFactor:343-352 |
| Harvest settlement reads persisted quality into graded lots | source-verified | PASS | src/farmbench/engine/crop-completion.ts (harvest settlement) |
| `assertStateInvariants` has no field seedbank bound | source-verified | FINDING (Medium) | src/farmbench/engine/state/invariants.ts:98, :452-460 |
| No weed NAV bucket in scoring | source-verified | PARTIAL | src/farmbench/engine/scoring.ts#scoreFarmRun:930 |
| Committed reference has no seedbank-specific counterfactual | committed-artifact | FINDING (Medium) | README.md:3-5; CHANGELOG.md; docs/reference/scripted-year-baseline.json (no weed lane) |

## Full trace

- **Public tool/action + exact schema.** Full season via `plant_field`/`start_work_order`/`spray_field`/`activate_work_order`/`scout_field`/`harvest_field`/`sell_spot`; schemas validated by `REQUIRED_TOOL_ARGS` and fallbacks.
- **Registration and availability predicate.** All provider-visible, single registration (registry.ts:401-462).
- **Handler.** Control order completion mutates seedbank (crop-operations.ts:1277-1335); nightly helper compounds it (agronomy.ts:871-884).
- **Engine mutation.** Seedbank → `seedbankPenalty` → `cumulativeQuality` → harvest lot grade/value; seedbank → yield factor (agronomy.ts:1154).
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) on all 1,460 ticks; `assertStateInvariants` after each.
- **Persisted state and invariants.** Field seam persists; invariant hub checks ledger/cash but not this 0..1 value. A second season inherits the bank (clock.ts:118-130).
- **Observation/alert.** Status raw value, observation band, scout advice (documented in stage 6).
- **Ledger/NAV settlement.** Ladder cost posts once per complete weed order (agronomy.ts:1509-1526); value effect is indirect through graded lot price. No separate NAV line.
- **Exact source symbols.** agronomy.ts:490, :525, :871-884, :1040-1076, :1154-1158, :1509-1526; yield.ts#soilMemoryYieldFactor:343; crop-completion.ts:725, :1055-1069; tick.ts#runTick:80; invariants.ts:98, :452-460; scoring.ts#scoreFarmRun:930.
- **Evidence class.** source-verified for wiring; committed-artifact for reference claims; runtime not re-probed.

## Gate notes

Technical support: **partial** (quality/yield seats live; invariant/NAV seats absent). Economic support: **not verifiable** source-only. Repeatability: analytically supported, not runtime-probed.

## Stage verdict

**Partially functional** — mechanically repeatable and quality-settled; economics and invariant coverage remain incomplete.
