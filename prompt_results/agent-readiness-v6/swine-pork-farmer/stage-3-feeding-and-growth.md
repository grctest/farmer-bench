# Stage 3 — Feeding and growth

Audit frame: `--seed 1` (recorded, not executed) · `standard` · `herd` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F13-01, Low).

## Scope

`manage_livestock action=feed|water|reserves|growth_curve`; four-component swine ration (`cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`), inventory draw, bunk/transition/heat effects, and whether one season reaches processor-accepted weight. `mix_tmr` is not a swine requirement.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All four actions map to real branches in the livestock handler. | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified | Pass |
| Reachable | Feed requires inventory feed lots and cash; `availableToolsForState` gates on livestock domain. | `registry.ts#availableToolsForState`; `src/farmbench/engine/livestock-ration.ts#evaluateRation` | source-verified | Pass |
| Executed | Ration completeness, heat intake and bunk space are consumed by the husbandry handler; feed is drawn from inventory. | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`; `livestock-ration.ts#assessBunkSpace` / `#heatIntakeFactor` / `#rationSwitchPenalty` | source-verified | Pass |
| Effective | Live growth uses `weightAtAgeKg`/cohort math; `feedForGainKg` is **not** a live consumer (F13-01). | `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`; `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg:96` | source-verified | Partial |
| Observable / recoverable | Reserve quality and care-due observations disclose ration and health state. | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` | source-verified | Pass |
| Settled / durable | Feed cost draws post once through inventory/ledger; cohort weight persists across ticks. | `src/farmbench/engine/livestock-cohorts.ts#weightAtAgeKg` | source-verified | Pass |
| Repeatable / economical | Feeding repeats across cycles; feed-conversion economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `manage_livestock` with `action=feed|water|reserves|growth_curve`; ration components admitted by the handler/ration table.
- **Registration / availability predicate:** one livestock tool entry; action strings validated and normalized before dispatch.
- **Handler:** `manageLivestock` → husbandry/followups/depth branches; feed branch checks ration and inventory.
- **Engine mutation:** inventory feed lots decremented; cohort records updated; reserve quality derived from state.
- **Scheduler / Night caller:** growth advances in the canonical livestock tick; no work order required for feeding.
- **Persisted state / invariants:** cohort and inventory persist; `assertLivestock` validates head/ration state.
- **Observation / alert:** `reserveQualityReport` and care-due notices expose ration gaps.
- **Ledger / NAV / settlement:** feed draw consumes inventory value once; herd value enters NAV.

## F13-01 (Low) — advisory FCR helper

A repository-wide symbol search finds `feedForGainKg` only at its definition (`calibrated-livestock.ts:96`) and re-export (`livestock.ts:5`). The live path uses `weightAtAgeKg`/cohort math, so a published gain-to-feed figure never changes feed draw or settlement. Fix, positive and negative regressions are in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Feed a growing swine cohort the four-component ration; assert ration completeness, bunk/heat effects and weight gain persist.

## Negative / guard path

Incomplete ration or insufficient feed inventory returns a specific rejection with no inventory mutation.

## Findings raised in this stage

- **F13-01 (Low)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
