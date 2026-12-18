# Stage 4 — Suppression

**Verdict: Fully functional (Low doc drift).** Active releases feed a live, pest-specific,
crop-relevant multiplier into `fieldPestQuality`, crop quality accumulation and harvest
settlement. Non-target guilds are not suppressed, and a field with no release has factor exactly
1. The advertised `beneficialFieldFactor` helper is advisory only, not the settlement path
(BI-05). Not runtime-probed.

Context (recorded, not run): seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365
days / 1,460 ticks.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Exposed — settlement helper has live caller | `fieldPestSuppression` (`agronomy.ts:844-862`) → `cropRelevantBeneficialSuppression` (`beneficials.ts:331-353`), called at `agronomy.ts:1715-1741` | source-verified | Pass |
| Target matching | `beneficialSuppression` only counts profiles whose `targetPestIds` includes the queried pest (`beneficials.ts:364-375`) | source-verified | Pass |
| Crop-relevant narrowing | `cropRelevantPestIds` derives guilds from `PEST_PROFILES.cropIds`; `activePestIds` narrows further (`beneficials.ts:306-310`, `:337-345`) | source-verified | Pass |
| Settled guild passed | `pestProfileIdsForPressure(..., { settledProfileId })` appends the settled profile (`pests.ts:658-659`); caller at `agronomy.ts:1719-1740` | source-verified | Pass |
| Strongest-efficacy math | `strongest = Math.max(...)` over matching active profiles; factor `= max(MIN_SUPPRESSION, round((1 − strongest)*1000)/1000)` (`beneficials.ts:364-379`) | source-verified | Pass |
| Persistence clipping | active predicate includes `releasedYearIndex === clock.yearIndex && day ∈ [releasedDay, untilDay]` (`beneficials.ts:75-84`) | source-verified | Pass |
| No-release factor exactly 1 | `strongest === 0 ? 1 : …` (`beneficials.ts:376-378`); `cropRelevantBeneficialSuppression` returns 1 when no relevant/no active (`:340`, `:347`) | source-verified | Pass |
| Non-target guilds neutral | pest-specific filter means e.g. a lacewing release does not suppress `gray_leaf_spot` (`beneficials.ts:369-372`) | source-verified | Pass |
| Crop quality → harvest | `pestQuality: pestQ` (`agronomy.ts:2033`) feeds `dailyQualityProduct`/`cumulativeQuality`, read by harvest settlement | source-verified | Pass |
| Advisory helpers do not fake effects | `pestTreatmentDecision`/`pestAdvisoryPressure` have only advisory callers (`field-work-advisory.ts:165-176`, `info-economy.ts:744`); `beneficialFieldFactor` has no settlement caller | source-verified | Pass |

## Complete trace

| Trace element | Reading |
| --- | --- |
| Tool / exact schema | no mutation tool in this stage; reads are `scout_field` (`field-work.ts:778-799`) and `get_observation`. Harvest is a separate work-order tool that consumes accumulated quality. |
| Registration / availability predicate | `fieldPestSuppression` is an engine helper, not a tool; it is imported into `createAgronomySystem` (`agronomy.ts:27-28`). |
| Handler | per-field settlement pass in `createAgronomySystem` (`agronomy.ts:1691-1755`). |
| Engine mutation | the helper computes a factor; the per-field pass writes `pestQuality` into the daily quality record (`agronomy.ts:2033`) which `advanceFieldCrop` accumulates. |
| Scheduler / Night caller | `createAgronomySystem` is composed into the phase/Night system set; `agronomy.ts:1715` is the live settlement call site. |
| Persisted state / invariants | `field.beneficials` records and `cropStand.cumulativeQuality/qualityHistory`; beneficial invariants at `invariants-extra.ts:485-513`. |
| Observation / alert | `activeBeneficialReleaseView.suppression` uses `beneficialFieldFactor(field, clock, firstTarget)` (`beneficials.ts:268-272`), which matches per-pest suppression but not the min-over-pressured-guilds settlement factor when several pests are pressured (Low drift, BI-05). |
| Ledger / NAV settlement | harvest lot mint and sale are downstream of `cumulativeQuality`; no separate release posting at settlement (the expense was posted at release). |
| Exact source symbols | `src/farmbench/engine/agronomy.ts#fieldPestSuppression`, `#fieldPestQuality`, `#createAgronomySystem`, `src/farmbench/engine/beneficials.ts#beneficialSuppression`, `#cropRelevantBeneficialSuppression`, `#beneficialFieldFactor`, `src/farmbench/engine/pests.ts#pestProfileIdsForPressure`, `#pestTreatmentDecision`, `#pestAdvisoryPressure`. |

## Source-derived arithmetic (bounded, not a run)

- For a profile of efficacy `e`, the per-pest multiplier is `max(0.4, 1 − e)`. Strongest current
  `e = 0.4` → 0.6; weakest `e = 0.25` → 0.75. `MIN_SUPPRESSION = 0.4` never binds (BI-05).
- `fieldPestQuality` applies `withBeneficials(q) = 1 − (1 − q) × beneficialFactor`
  (`agronomy.ts:1060-1061`), so the maximum extra quality from a release is
  `(1 − floor) × (1 − factor)`. With non-outbreak `floor ≈ 0.7` and factor 0.6, that is
  `0.3 × 0.4 = 0.12` on the pest category for pressured days; through the crop's pest weight
  and a 25–35 day window over a ~150 day season, the season-level effect is a small fraction of
  a percent. This is arithmetic, not a measured outcome.
- Only guilds in `PEST_PROFILES` for the field crop, narrowed to pressured and stage-susceptible
  profiles, are included (`pests.ts:646-659`, `agronomy.ts:1723-1740`). A release on soybean can
  suppress aphid/mite but never a corn disease; a winter-wheat field has no beneficial-targeted
  guild and gets factor 1.

## Negative / guard checks

- `fieldPestSuppression(field, cropId, clock, [])` → `cropRelevantBeneficialSuppression` returns 1
  (narrowed length 0), so an unpressured field claims no win (`beneficials.ts:338-341`).
- An expired or previous-year record is filtered out by the shared active predicate, so no
  suppression survives rollover (Stage 5).
- `pestTreatmentDecision` throws on negative crop value/pressure (`pests.ts:1073-1081`) but is
  advisory-only; it cannot change settled quality.

## Findings touching this stage

BI-05 (Low). Resolved here: H-61-1, M-61-1/L-61-2 (see README).
