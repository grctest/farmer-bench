# Stage 4 - Suppression

Trace active releases through pest-specific suppression, crop quality, agronomy ticks, harvest yield, and settlement; verify non-target guilds are not accidentally suppressed.

Verdict: **Functional** for the two covered guilds (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | No separate tool: settlement consumes the persisted `field.beneficials` records. |
| Reachable | A release exists only after the paid handler above. | source-verified |
| Executed | `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `fieldPestQuality(...)` per field and passes `fieldPestSuppression(field, cropId, clock, [settledProfile.id])` as the beneficial factor (`agronomy.ts:1663-1706`, beneficial argument at `:1687-1692`). `fieldPestSuppression` delegates to `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` (`agronomy.ts:817-835`). | source-verified |
| Effective | `fieldPestQuality` applies `withBeneficials(q) = 1 - (1 - q) * beneficialFactor` (`agronomy.ts:1033-1034`), and the result is persisted into `cumulativeQuality` through `advanceFieldCrop` (`agronomy.ts:1940-1990`), the same product harvest settlement reads. | source-verified |
| Pest-specific | `beneficialSuppression(field, pestId, clock)` counts only releases whose `targetPestIds` include the guild and takes the strongest efficacy, never stacking (`beneficials.ts:360-383`). |
| Non-target neutrality | For any guild with no matching release the per-guild factor is exactly 1; `cropRelevantBeneficialSuppression` takes the minimum over guilds, so an unmatched guild can never be suppressed. With `activePestIds` supplied, guilds not in the pressure list are dropped entirely (`beneficials.ts:335-357`). | source-verified |
| Observable | Active releases and their suppression appear on `get_field_status` (`observe-alerts.ts:3455`); the release response reports the crop-aware factor (`field-work.ts:1786-1791`). | source-verified |
| Settled/durable | The factor changes yield quality, not cash directly; harvest settlement values the stand's cumulative quality (`src/farmbench/engine/crop-completion-harvest.ts`). Records persist across ticks; active-only cap allows a second season. | source-verified |

## Trace

- Per tick: `pestPressureComponents` produces one guild's pressure for the selected profile (`agronomy.ts:863-971`); `fieldPestQuality` combines it with the beneficial factor, wildlife factor, disease factor and spray efficacy; `advanceFieldCrop` folds `pestQuality` into the stand's daily/cumulative quality.
- Pressure narrowing: `profileForCropState` (`src/farmbench/engine/pests.ts:514-561`) is the single profile authority; settlement passes only `[settledProfile.id]` so a release gets credit only for the guild the settlement actually charged.
- No-release factor: `beneficialFieldFactor` and `cropRelevantBeneficialSuppression` both return exactly `1` when nothing active targets the guild (`beneficials.ts:300-302`, `:351-356`, `:380-382`), so a run without releases is bit-identical.
- Persistence clipping: `untilDay` is clipped to 365 and `isActiveBeneficialRelease` requires the same year, so a release cannot survive winter.

## Notes

- **BI-03 (Low)**: the release response passes the organism's target guilds as `activePestIds` (`field-work.ts:1786-1791`) and the active view uses only `targetPestIds[0]` (`beneficials.ts:275`), so the readout can differ from settlement's pressure-aware value.
- **BI-04 (Low)**: `MIN_SUPPRESSION` (0.4) never binds because the highest published efficacy is 0.4, giving a floor of 0.6.
- **BI-02 (Medium)**: suppression exists only for soybean aphid and corn rootworm, on the eight crops named by `PEST_PROFILES`; a greenhouse tomato or lettuce stand can never release a beneficial.
