# Stage 3 — Rotation acceptance and establishment quality

## What the design requires

`rotationAcceptance` and `plantingRotationQuality` give the soybean year a real
establishment bonus that a corn-in-a-row year lacks. Source: prompt §3.3;
`lat.md/land-water.md#Crop history and rotation`; `lat.md/crops.md#Crop quality
and rotation memory`.

## Stage verdict

**Partially functional.** `plantingRotationQuality` **is** wired into both
planting paths and multiplies stand `seedQuality`, so a corn-after-corn year does
pay a real establishment penalty. But three things diverge from the premise:

1. The "legume bonus" is a **+2% credit for the successor after a legume** (cell
   corn-after-soybean), not a bonus for the soybean year itself; the soybean year
   after corn scores 1.0.
2. The legume credit is **skipped on zoned fields** once `zoneHistories` exists,
   because `plantingRotationQuality` returns `zonedRotationPenaltyFactor` alone.
3. The **strict** rotation refusal (`ROTATION_REJECTED`) is unreachable: the
   closed `plant_field` schema has no `rotationPolicy`/`strictPolicy` key, and
   the zoned planting path never evaluates the strict policy at all.

See [findings-and-fixes.md](findings-and-fixes.md) F-02, F-05.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `rotationAcceptance` never refuses in advisory mode; penalty `max(0.7, 1 − interval − consecutive)` | source-verified | `src/farmbench/engine/field-history.ts#rotationAcceptance` (L153-215) |
| Strict policy returns `ROTATION_REJECTED` with wait/alternative hints | source-verified | same function L186-214 |
| `plantingRotationQuality` = `rotationAcceptance.penaltyFactor × legumePredecessorQualityCredit` | source-verified | `field-history.ts#plantingRotationQuality` (L662-677) |
| Legume predecessor set is `{soybean, alfalfa, cover_mix}`; canola is ineligible | source-verified | `legumePredecessorQualityCredit` (L67-84); `crop-quality.ts#rotationQualityCreditEligibleSuccessor` L673 |
| Zoned fields with mirrored zone histories return `zonedRotationPenaltyFactor` only (no legume credit) | source-verified | `field-history.ts` L668-672 |
| `plantingRotationQuality` is applied to stand `seedQuality` in both planting paths | source-verified | `registry-work-order-planting.ts` L1598-1631 (whole-field), L2173-2184 (zoned) |
| `effectData.seedQuality` multiplies yield potential in `applyPlantCompletion` | source-verified | `crop-completion.ts` `baseSeedQuality`/`seedQuality` → `yieldPotential` L956-1058 |
| `refinedRotationQualityFactor` also applies a +2% legume credit and per-zone consecutive penalty in the agronomy tick | source-verified | `crop-quality.ts` L680-715; `agronomy.ts` L2068-2078, L2321-2335 |
| `rotationPolicy`/`strictPolicy` are read by the handler but absent from the closed `plant_field` schema | source-verified | `registry-work-order-planting.ts` L1564-1568 vs `schemaWithExtraArgs` (`schema-extras.ts` L17-45) and `input-schema-fallbacks.ts` L1584 (`plant_field` has no `rotationPolicy`) |
| The zoned planting path does not evaluate strict policy or publish `rotationInterval` | source-verified | `createZonedPlantingWorkOrder` L1861-2340 (no `strictPolicyFromInput` call) |
| Helper tests pin the +2% credit and per-zone penalty | committed-artifact | `tests/field-history.test.ts` L130-162; `tests/unit/w2-soil-timing.test.ts` L100-115 |

## Complete trace

| Element | Reality | Source symbol |
|---|---|---|
| Public tool / action | `plant_field` (`domain: 'field_work'`, `action: 'plant'`, phase `*`, order 11) | `src/farmbench/tools/registry/field-work.ts` L255 |
| Schema | `schemaWithExtraArgs('plant_field', 'field_work', ZONE_SCOPE_PROPERTIES)` — `additionalProperties: false`; includes zone keys, no `rotationPolicy` | `field-work.ts` L262; `schema-extras.ts` L17 |
| Registration / availability | one entry; no `prerequisite`; always admitted; available in every phase | `registry.ts` L1092-1150 |
| Dispatch | `normalizeToolArgKeys` (snake→camel) → `validateToolArgs` (Ajv, closed); a caller passing `rotationPolicy: 'strict'` is rejected at validation before the handler | `dispatcher.ts` L1401-1402; `tool-validation.ts` L252-327 |
| Handler | `createPlantingWorkOrder` → zoned or whole-field; whole-field reads `rotationAcceptance(..., policy)` and `plantingRotationQuality`; zoned reads only `plantingRotationQuality` | `registry-work-order-planting.ts` L1564-1631, L2173 |
| Engine mutation | `plantEffect.seedQuality = min(1, predictedSeedQuality × rotationQuality)` → `applyPlantCompletion` → `createCropStand(seedQuality)` → `yieldPotential` | `crop-completion.ts` L956-1058 |
| Scheduler / Night caller | planting work order executes at D/E via `applyCropWorkOrderCompletion` → `applyPlantCompletion` (or `applyZoneDECommit` for zones) | `scheduler/index.ts` L2690+, `crop-completion.ts#applyCropWorkOrderCompletion` L1743 |
| Persisted state / invariants | stand `seedQuality`/`yieldPotentialPerAcre` persisted; no rotation history written at planting; `fieldHistory` invariant unaffected | `cropStand` state; `phenology.ts#createCropStand` |
| Observation / alert | Whole-field planting result publishes `rotationInterval {intervalYears, yearsSince, inoculum, violated}` and warnings. Zoned planting result publishes neither. `get_field_status` publishes `fieldHistory` only | `registry-work-order-planting.ts` L1843-1850 (whole-field); `observability.ts` L1159 |
| Ledger / NAV | `seedCostCents` posts `seed`/`cash` (or inventory) at order booking; rotation quality changes yieldPotential → lot quantity → NAV/revenue | `registry-work-order-planting.ts` L2290+; `crop-completion.ts` |
| Evidence class | source-verified; committed-artifact for tests | |

## Gaps in this stage

- **F-02 (High):** strict rotation refusal is unreachable through the public
  dispatcher (`rotationPolicy` is not in the closed schema) and unimplemented on
  the zoned path.
- **F-05 (Medium):** zoned planting results omit `rotationInterval` and warnings,
  so the default mode gives the agent no rotation telemetry at plant time.
- **F-01-adjacent:** the "corn-in-a-row" quality penalty is applied twice on
  zoned fields (`refinedRotationQualityFactor` on field history and
  `zonedRotationPenaltyFactor` on zone history) in addition to the planting
  `seedQuality` factor; the cumulative penalty is not documented anywhere.
- **Legume credit semantics:** the soybean year itself gets no comparison bonus
  over the prior corn year; the +2% accrues to the following corn year.

