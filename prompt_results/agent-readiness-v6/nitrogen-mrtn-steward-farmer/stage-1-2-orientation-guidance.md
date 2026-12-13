# Stages 1-2: orientation and MRTN guidance

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed. Evidence: source-verified.

## Stage 1 - Orientation

| Tool | Registered | Evidence |
|---|---|---|
| `get_field_status` | yes | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| `get_soil_status` | yes | `observability.ts:2255` |
| `get_nutrient_status` | yes | `observability.ts:2536` |
| `get_nitrogen_balance` | yes | `observability.ts:2626` |
| `get_soil_report` | yes | `src/farmbench/tools/registry/observe.ts#observeToolEntries` |

- Soil pools, pH and nutrient sufficiency come from `src/farmbench/engine/soil.ts`
  (`nutrientSufficiency`, `dailyNitrogenMineralizationKgHa`,
  `dailyDenitrificationLossKgHa`, `nutrientMassBalance`).
- Nitrate versus total N is distinguishable: `get_nitrogen_balance` reads the soil
  nitrogen balance while `get_nutrient_status` publishes pool status and points to it as
  enabling tool (`observability.ts:2693`).
- Pending soil tests are flagged through `soilTestResultAvailable`
  (`src/farmbench/engine/soil-test.ts`) in the read tools.
- Limitation: none of these reads is gated by phase (`'*'`), so orientation is never locked.

## Stage 2 - MRTN guidance

- `get_corn_mrtn_n_rate_band` is registered at order 18 in `observeToolEntries`
  (`src/farmbench/tools/registry/observe.ts:686`) with `previousCropId`/`previous_crop`
  and optional `fieldId`/`field_id` (`observe.ts:692-697`); the schema fallback includes
  the same keys (`src/farmbench/tools/input-schema-fallbacks.ts:109`).
- `cornMRTNNitrogenBand` (`src/farmbench/engine/nutrient-recommendations.ts:144`) publishes
  corn-after-corn and corn-after-soybean bands (alfalfa uses the legume-base band);
  unsupported rotations return `UNSUPPORTED` with the supported list (`observe.ts:715-725`).
- With a field id the tool applies the same recorded manure, organic-matter, rotation and
  valid nitrate credits as the fertilizer builder through
  `authoritativeCreditedNRecommendation` (`observe.ts:787-796`) and returns
  `rateLbNPerAcre: creditedRecommendation.rateLbNPerAcre` (`observe.ts:840`) plus the adjusted
  min/max band and credit provenance (`observe.ts:798-880`).
- Soybean guidance: `get_soybean_nitrogen_guidance` (`observe.ts:1571`) returns the
  published no-routine-N guidance with an explicit limitation (`soybeanNitrogenGuidance`,
  `nutrient-recommendations.ts:131`).
- Soybean credit is reported but not subtracted twice: `embeddedSoybeanCreditLbNPerAcre`
  (`nutrient-recommendations.ts:647-652`).
- Cereal-rye immobilization is added back when terminated late
  (`cerealRyeImmobilizationPenaltyLbAc`, `nutrient-recommendations.ts:237`).
- Prior finding V29-04 (guidance unreachable at the dispatcher boundary; read tools could
  not surface the final credited rate) is resolved in current source: the tool is registered,
  reachable in the observe domain, and publishes the builder's credited rate.

Residual divergence: the readout's nitrate credit is not decayed and is gated on active
growing conditions, while the builder decays it and passes `false` for active growth
(N29-NEW-01 in findings).
