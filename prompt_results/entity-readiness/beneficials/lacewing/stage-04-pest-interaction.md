# Stage 4 — Pest interaction with soybean aphid and corn rootworm

**Verdict: Fully functional on source; runtime not re-probed.**

## Audited entity and scenario

`lacewing` released on a soybean field (target `soybean_aphid`) or a corn field
(target `corn_rootworm`), with a second untreated field as a control. Seed
`lacewing-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon 365
days. No dispatcher probe was run.

## Trace

1. **Host / target gate.** `beneficialTargetsCrop('lacewing', 'soybean')` is
   true (soybean's relevant guilds include `soybean_aphid`);
   `beneficialTargetsCrop('lacewing', 'corn')` is true via `corn_rootworm`
   (`src/farmbench/engine/beneficials.ts:448`). A wheat field is refused
   `INCOMPATIBLE_BENEFICIAL`.
2. **Pressure identity.** `pestProfileIdsForPressure` (pests.ts:627) includes
   each non-provisional guild on the crop whose pressure component is > 0 and
   whose `susceptibleStages` match the stand stage. `soybean_aphid` is eligible
   in `vegetative`/`flowering` (`pests.ts:354`); `corn_rootworm` is eligible in
   `emergence`/`vegetative` (`pests.ts:340`). The settled profile id is always
   appended.
3. **Suppression for the pressured guild.** `cropRelevantBeneficialSuppression`
   narrows to the pressured guild set and calls `beneficialSuppression` per
   pest. With an active lacewing release the factor is `0.7` for the targeted
   guild (and `1` for untargeted guilds).
4. **Quality channel.** `fieldPestQuality` applies
   `withBeneficials = 1 − (1 − q) × 0.7` in the settlement branches. If the
   unsprayed aphid quality floor is `1 − 0.2 = 0.8`, the release lifts it to
   `1 − 0.2 × 0.7 = 0.86`; for corn rootworm (`maxYieldLossPct 0.25`), the floor
   `0.75` lifts to `0.825`.
5. **Yield and grade.** The daily `pestQuality` is folded into
   `phenology.ts#dailyQualityProduct` → `seasonQualityIndex` →
   `stand.cumulativeQuality`; harvest uses
   `biologicalYield(yieldPotentialPerAcre, cumulativeQuality)`
   (`crop-completion-harvest.ts:753`) and `grainTestWeightBand(cropId,
   cumulativeQuality)` (line 1468) → grade/value.
6. **Control field.** `field.beneficials` is per-field; a field with no release
   yields `beneficialSuppression = 1` and `withBeneficials(q) = q`, so the
   control field is unaffected.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Lacewing is compatible with soybean and corn, not wheat | `source-verified` | `beneficials.ts:448`; `pests.ts#PEST_PROFILES` |
| Target guilds are only `soybean_aphid` and `corn_rootworm` | `source-verified` | `beneficials.ts:31` |
| Pressure narrows the settlement guild set by stage | `source-verified` | `pests.ts:627` (`pestProfileIdsForPressure`) |
| Suppression is per-field and defaults to 1 | `source-verified` | `beneficials.ts:489`; `beneficialSuppression` |
| Quality changes yield and grade | `source-verified` | `phenology.ts:878`; `crop-completion-harvest.ts:753`, `1468` |
| A no-release field is unaffected | `source-verified` | `isActiveBeneficialRelease`; `beneficialSuppression` returns 1 |
| Physical runtime delta on a fixed seed | **not verified** | no runtime probe authorized |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` then harvest (`harvest_crop` / `start_work_order`) |
| Exact schema | stage-2 schema |
| Registration / availability | stage 2 |
| Handler | `beneficials.ts#releaseBeneficials` → agronomy settlement |
| Engine mutation | `pestQuality` persisted in stand quality each tick |
| Scheduler / Night caller | `createAgronomySystem().run` at Night settlement |
| Persisted state / invariants | `FieldState.beneficials`, `CropStand.qualityHistory`, `cumulativeQuality` |
| Observation / alert | `scout_field` `pestQuality`, `expectedLossPct`, `beneficialReleases` |
| Ledger / NAV settlement | yield/grade changes lot quantity and `valueCents` |
| Evidence class | `source-verified` (runtime not re-probed) |

## Notes

- At zero pest pressure the beneficial factor still scales any residual pest
  loss, because `fieldPestQuality` always applies it to the pest quality
  channel; the practical effect is small.
- `scout_field` reports a free-pointer `pestQuality` using
  `beneficialFieldFactor` for the selected profile, which is the advisory
  analogue of the settlement factor; the two can differ when the crop's
  pressured-guild set differs from the selected profile.
- This stage is a source trace only; no fixed-seed harvest comparison was
  executed.
