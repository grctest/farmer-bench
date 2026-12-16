# Gate 6 — Observable and actionable (sunflower_flowers)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stand stage/GDD, cut state, quality and `pollinationPct` (`src/farmbench/engine/observe.ts`, `harvestExplainView`).
- The enterprise budget (`flowerEnterpriseBudget`, `src/farmbench/engine/flower-enterprise.ts:793`) and `flowerEnterpriseObservation` (927) expose demand headroom, cooler allocation and expiry; `get_flower_enterprise_budget` is the read tool.
- Cooler rejection codes are actionable (`COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE`).
- Frost alerts use the live `FROST_CROP_HARDINESS_C.sunflower_flowers = 2 °C` with provisional disclosure (`FROST_HARDINESS_PROVISIONAL_CROP_IDS`, `src/farmbench/engine/water-rights.ts:1203-1205`; `src/farmbench/engine/weather.ts:77`).
- Expiry warning `FLOWER_EXPIRY_WARNING_DAYS = 2` (`flower-enterprise.ts:972`); enabling-tool hints resolve.

Gap: no dedicated `fs25_boosted` pollination-shortfall alert was found. Evidence: source-verified.
