# Stage 7 — Resistance across seasons

**Verdict: Partially functional.** The resistance math is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`, persists via completed work orders across a year boundary, and `projectResistanceTrajectory` is correctly advisory. However, same-mode resistance feeds the *weed-selected* profile's reset on corn, so rootworm-specific resistance has no crop-quality consequence (downstream of CRW-01/CRW-03).

## Complete trace

- **Public tool/action + schema.** `spray_field` (repeated same-mode sprays); `get_field_status`/`fieldDecisionProjection` publishes persisted same-mode resistance and last spray record (`lat.md/tools.md:41`); `manage_sprayer` hygiene tool. `[S]`
- **Registration / availability.** Single `spray_field` registration; `manage_sprayer` registered by `sprayer-hygiene.ts#sprayerHygieneToolEntries`. `[S]`
- **Handler.** `field-work.ts#sprayThresholdBlock` refuses extreme same-mode resistance (`sprayResistanceDecision`); `createSprayWorkOrder` enforces `changeoverReason` / `DUPLICATE_SPRAY`. `[S]`
- **Engine mutation.** `agronomy.ts#fieldMoaResistance:623–732` rebuilds per-mode resistance from completed spray work orders in completion order, applying each spray's stored dose and tank-mix flags via `application-constraints.ts#resistanceFactorAfterSpray:1785`; `priorYearSpraysByMode:531–567` folds prior-year sprays and resets same-mode streaks at year boundaries; mechanical weed passes relieve accumulated pressure. Peak factor is fed into `fieldPestQuality` as `sprayResistance` (`agronomy.ts:1713`), where it lowers the reset efficacy `max(0.5, 1 − clamp(resistance))`. `spatial-nutrients-spray-health.ts:860` applies the same helper. `[S]`
- **Scheduler / Night.** `fieldMoaResistance` is recomputed from persisted work orders on every agronomy pass, so carryover survives a tick and a year boundary as long as the work orders persist; `state/invariants.ts:714` validates it. `[S]`
- **Persisted state / invariants.** Resistance is *derived*, not a standalone field: keys are completed spray `effectData` (`sprayModeOfAction`, underDosed, tankMixConflict) and `lastProgressTick`. `[S]`
- **Observation / alert.** `fieldDecisionProjection` publishes labelled profile + persisted resistance + last spray; `priorYearResistanceAdvisory` reports an advisory reason when historical label/tank-mix metadata is absent (`agronomy.ts:582–613`). `[S]`
- **Ledger / NAV.** Resistance itself posts nothing; it modulates treatment efficacy on the completion path. `[S]`
- **Exact source symbols.** `application-constraints.ts#resistanceFactorAfterSpray:1785`, `#RESISTANCE_SAME_MODE_TRIP`, `#RESISTANCE_UNDERDOSE_INCREMENT`, `+0.05` tank-mix conflict (constants near 1785); `agronomy.ts#fieldMoaResistance:623–732`, `#priorYearSpraysByMode:531–567`; `pests.ts#projectResistanceTrajectory:1294`; `spatial-nutrients-spray-health.ts:860`. `[S]`

## Resistance constants / behaviour

`resistanceFactorAfterSpray` with `RESISTANCE_SAME_MODE_TRIP = 2` trips after two consecutive same-mode uses, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` for under-dosing and `+0.05` for a tank-mix conflict (as published in `lat.md/compliance-trade.md:45` and `lat.md/precision-agronomy.md`). `fieldMoaResistance` is the live consumer; `projectResistanceTrajectory` merely replays the same helper for a hypothetical multi-season figure with no caller. `[S]`

## Rootworm-specific caveat

Same-mode insecticide sprays on corn do accumulate a persisted per-mode resistance factor, but `fieldPestQuality` applies that factor only inside the `recentlySprayed || recentlyWeeded` branch, and `recentlySprayed` is derived from `settledProfile.kind === 'weed'` on corn (`agronomy.ts:1679–1687`). Thus a same-mode *insecticide* program never triggers the branch that consumes the resistance, so the penalty does not degrade rootworm control or yield. The advisory `fieldDecisionProjection` still shows the rising resistance, so the observation is honest, but the economic consequence is absent. `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Exposed/resistance read | `observe.ts#buildObservation` → `fieldDecisionProjection` | S | Pass |
| Executed — live helper | `agronomy.ts:669, 720`; `spatial-nutrients-spray-health.ts:860` | S | Pass |
| Advisory helper separation | `pests.ts#projectResistanceTrajectory` no callers | S | Pass |
| Persist across year | `priorYearSpraysByMode:531–567`; work-order history | S | Pass (derived) |
| Effective for rootworm | `agronomy.ts#fieldPestQuality:1071–1088` gated by weed settled kind | S | **Partial (CRW-03)** |
| Invariant | `state/invariants.ts:714` | S | Pass |

## Regression scenarios

- **Positive:** two same-mode insecticide sprays on corn persist a resistance factor that lowers the next insect-control efficacy and reduces yield saved versus a rotated mode.
- **Negative (current):** the resistance factor rises in the readout but a subsequent rootworm spray leaves `fieldPestQuality` unchanged because the weed settled-kind gate never opens.
