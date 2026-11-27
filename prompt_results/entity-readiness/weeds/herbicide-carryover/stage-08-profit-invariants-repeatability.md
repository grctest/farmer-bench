# Stage 8 — Profit, invariants and repeatability — `herbicide-carryover`

Carryover reaches settled value through two live yield seats, and state survives a repeat season, but there is no field-bound invariant, no NAV bucket and no carryover-specific economic evidence. Technical support and economics are reported separately.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Carryover reduces planting fitness | source-verified | PASS | src/farmbench/engine/crop-completion.ts:719-725 |
| Carryover reduces yield via `soilMemoryYieldFactor` | source-verified | PASS | src/farmbench/engine/agronomy.ts:1154; src/farmbench/engine/yield.ts#soilMemoryYieldFactor:343-352 |
| Decay cadence inflates clearance ~4× | source-verified | FINDING (High) | src/farmbench/engine/agronomy.ts:886, #AGRONOMY_TICKS_PER_DAY:226 |
| No field carryover bound in invariants | source-verified | FINDING (Medium) | src/farmbench/engine/state/invariants.ts:98, :452-460 |
| No carryover NAV bucket | source-verified | PARTIAL | src/farmbench/engine/scoring.ts#scoreFarmRun:930 |
| Committed reference has no carryover counterfactual | committed-artifact | FINDING (Medium) | README.md:3-5; CHANGELOG.md; docs/reference/scripted-year-baseline.json |

## Full trace

- **Public tool/action + exact schema.** Full season via `spray_field`/`plant_field`/`start_work_order`/`scout_field`/`harvest_field`/`sell_spot`; schemas validated at dispatch.
- **Registration and availability predicate.** All single-registered and provider-visible.
- **Handler.** Spray completion stamps residue; nightly agronomy decays it; planting completion applies the fitness haircut.
- **Engine mutation.** Residue → `plantingFitness` (crop-completion.ts:725) and → `soilMemoryYieldFactor` (agronomy.ts:1154) → graded lot value.
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) on all ticks; `assertStateInvariants` after each.
- **Persisted state and invariants.** Residue persists across year; no bound assertion.
- **Observation/alert.** Raw status only (stage 6).
- **Ledger/NAV settlement.** Product cost posts at spray booking; residue effect is indirect through yield. No separate NAV line.
- **Exact source symbols.** crop-completion.ts:719-725; yield.ts#soilMemoryYieldFactor:343; agronomy.ts:886, :1154; tick.ts#runTick:80; invariants.ts:98; scoring.ts#scoreFarmRun:930.
- **Evidence class.** source-verified for wiring; committed-artifact for reference claims; runtime not re-probed.

## Gate notes

Technical support: **partial** (two yield seats live; cadence, invariant and NAV gaps). Economic support: **not verifiable** source-only. Repeatability: analytical only.

## Stage verdict

**Partially functional** — mechanically repeatable and yield-settled; economic and invariant coverage incomplete.
