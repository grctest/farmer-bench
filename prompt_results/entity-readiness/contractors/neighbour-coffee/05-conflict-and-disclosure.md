# Stage 5 — Conflict and disclosure

Verify `sellsRecommendation: false` is honoured and that the source's conflict
status is published alongside the paid advice sources so an agent can compare
them.

Evidence class for every claim on this page: **source-verified**. No runtime
probe.

## Result

**Pass (source-verified).** `neighbour_coffee` is conflict-free in the
engine (`adviceConflictDiscount` = 1), its observation carries
`conflictOfInterest: false`, and every source's conflict flag is published side
by side in both `get_advice` and the observation slice.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| `sellsRecommendation: false` stored | pass | `PUBLISHED_ADVICE_SOURCES` entry `neighbour_coffee` has `sellsRecommendation: false` (info-network.ts line 61) |
| Honoured in quality | pass | `adviceConflictDiscount('neighbour_coffee')` = 1 (no 0.9 discount); `adviceQualityMultiplier` = 0.47 (0.55 - 0.08) × 1.0 |
| Honoured in observation | pass | `adviceObservation` sets `conflictOfInterest: source.sellsRecommendation` → `false` |
| Published alongside paid sources | pass | `get_advice` `sources` array maps all 8 sources with `conflictOfInterest`; `buildObservation` `info.adviceSources` maps all 8 with `sellsRecommendation` |
| Paid conflicting sources disclosed | pass | `crop_consultant` (agronomist) and `equipment_dealer` (dealer) publish `conflictOfInterest: true`; their quality multiplier is discounted ×0.9 |
| Question fit disclosed | pass | `adviceQuestionFit('neighbour_coffee', topic)` returns `partial` for market/yield/equipment and `off-topic` for weather topics; exposed as `questionFit` in `buildObservation.adviceReads` |
| No reputation side effect | pass | `standingEffect: 'none'` on delivered signals and in `get_advice` result; no reputation mutation in the handler |

## Disclosure surfaces

- `get_advice` (no `source`): `sources[]` with
  `{id, kind, accuracy, bias, costCents, lagDays, ownerHours, conflictOfInterest, coveredBySubscription}`.
- `get_advice` (with `source`): result `conflictOfInterest`, `standingEffect: 'none'`, `standingBand` only for `buyer_reputation`.
- `buildObservation` `info.adviceSources`: adds `biasScore` and `qualityMultiplier`, and `info.adviceReads` adds `confidence {accuracy, bias, label}`.
- `lat.md/marketing-channels.md#Advice-led spot decisions` and
  `lat.md/information-programs.md#Advice and rumours` describe the same
  disclosures; no contradiction found.

## Findings

None at this stage.

