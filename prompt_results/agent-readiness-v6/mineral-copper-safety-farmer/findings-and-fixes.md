# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity per the prompt rubric.

## F1 - Medium - Capped copper attribution is disclosed but the documented group withdrawal is not applied

- Evidence: `src/farmbench/engine/livestock-nutrition.ts#CopperAttributionDisclosure` (doc: "the whole dosed flock shares one bounded group withdrawal"); `#applyCopperPoisoning` individual branch (lines 869-885) appends no treatment record and stamps only `COPPER_DOSING_PER_HEAD_CAP` (100) animals; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` sets `attributionCapped`/`attributionCapHead` in `base` but never branches on it.
- Impact: with individual detail, head above the cap has no withdrawal and remains saleable during a real copper withdrawal (`COHORT_MIXED_WITHDRAWAL`), while herd detail blocks the whole herd (`WITHDRAWAL_BLOCKED`) - the prior MN-01 tier asymmetry. The disclosed `groupWithdrawalDays` is not backed by state.
- Fix: in `applyCopperPoisoning`, append one bounded group treatment (or set a herd withdrawal-until day) whenever `attributionCapped`, and make `livestockSaleGate` treat it as a herd withdrawal for the uncapped head.
- Positive regression: a 200-ewe cattle-mineral dose blocks all 200 at every outlet under both detail tiers and reports `attributionCapped: true`.
- Negative regression: a 50-ewe dose keeps the per-head `WITHDRAWAL_ACTIVE` outcome.

## F2 - Low - `mineralStatus.dailyNeedKg` and the tick's quarter-day need share a magic rate

- Evidence: `src/farmbench/engine/livestock-nutrition.ts#mineralStatus` uses `head * MINERAL_KG_PER_HEAD_DAY`; `#applyMineralTick` divides by 4 (phases/day). The rate is one constant but the per-tick division assumes exactly four ticks per day.
- Impact: if the phase count ever changes, consumption silently deviates from the published daily need.
- Fix: derive the divisor from `PHASES_PER_DAY` (`src/farmbench/core/calendar.ts`).
- Positive regression: daily consumption equals the published daily need at any phase count.
- Negative regression: no change at four phases.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| MN-01 | Attribution cap tier asymmetry; no `attributionCapped` in the gate | Partially resolved: the gate now publishes `attributionCapped`/`attributionCapHead`, but the outcome asymmetry and missing group withdrawal remain (F1). |
| (prior) | Caller-forged deficiency flags | Refuted: `deficienciesFollowup` ignores caller flags and derives from state. |
| (prior) | Hazard helpers have no live tick caller | Refuted: `feedHazardTrigger`, `assessFeedHazard`, `feedHazardHealthFactor` are called from `advanceHerdForTick`. |
