# Stage 3 — Feeding and growth

Stage verdict: **Partially functional** (F13-01, Low). Evidence: **source-verified**.

## Scope

`manage_livestock action=feed/water/reserves/growth_curve`; four-component swine ration (`cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`), inventory draw, bunk/transition/heat effects and the season's processor weight; `mix_tmr` is not a swine requirement.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manageLivestock` feed/water/reserves/growth_curve actions registered once. | source-verified |
| Reachable | Livestock domain and inventory prerequisites; ration quotes catalog-derived. | source-verified |
| Executed | `manageLivestockHusbandry` consumes `evaluateRation`, `heatIntakeFactor`, `assessBunkSpace`, `rationSwitchPenalty`. | source-verified |
| Effective | Ration completeness/heat/bunk change feed draw and reserves; cohort growth uses `weightAtAgeKg`. | source-verified |
| Observable/recoverable | Ration gaps, bunk and heat effects observable with enabling tools. | source-verified |
| Settled/durable | Feed inventory draw and cost post once; reserves persist across ticks. | source-verified |
| Repeatable/economical | FCR helper `feedForGainKg` is advisory-only with no live caller (F13-01). | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock action=feed`, `water`/`manage_water`, `reserves`, `growth_curve`.
- **Registration and availability predicate:** `manageLivestock` action table; ration prices from `SPECIES_RATIONS` catalog.
- **Handler:** `manageLivestockHusbandry` evaluates ration and heat/bunk effects; inventory draw is integer.
- **Engine mutation:** Feed/water reserves and cohort weight change live herd state on each tick.
- **Scheduler / Night caller:** `createLivestockSystem` (livestock.ts:351) runs in canonical system order; drought now routed via `droughtActiveForState`.
- **Persisted state and invariants:** `weightAtAgeKg`/cohort math drives growth; `assertLivestock` bounds records.
- **Observation / alert:** Ration gap and heat stress notices carry enabling tools.
- **Ledger / NAV / settlement:** Feed cost posts once; herd value in NAV.

Exact source symbols: src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS / #evaluateRation / #rationSwitchPenalty / #heatIntakeFactor / #assessBunkSpace; src/farmbench/engine/livestock-growth.ts#weightAtAgeKg; src/farmbench/engine/calibrated-livestock.ts#feedForGainKg:96; src/farmbench/engine/livestock.ts#createLivestockSystem:351.

## Positive path

Feed a growing swine cohort a complete four-component ration to market weight; assert ration completeness, heat/bunk effects and feed draw persist.

## Negative / guard path

Pass caller-supplied gain or omit a ration component; assert state-derived intake applies and no caller label changes feed draw (F13-01 bounds the advertised FCR).

## Findings raised in this stage

F13-01. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; no fixed-seed grow-out margin measured. Runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
