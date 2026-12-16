# Gate 6 — Observable and actionable (cut_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- `get_field_status`/`buildObservation` show stand stage/GDD, cut state and quality (`src/farmbench/engine/observe.ts`).
- The flower enterprise budget (`flowerEnterpriseBudget`, `src/farmbench/engine/flower-enterprise.ts:793`) and `flowerEnterpriseObservation` (927) expose demand headroom, cooler allocation, postings and expiry; `get_flower_enterprise_budget` is the read tool (`src/farmbench/tools/registry/diversification.ts`).
- `hold_flowers` rejection codes (`COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE`) are actionable at the boundary (`src/farmbench/engine/infrastructure-assets.ts`).
- Frost alerts use the live `FROST_CROP_HARDINESS_C.cut_flowers = 2 °C` with provisional disclosure (`FROST_HARDINESS_PROVISIONAL_CROP_IDS`, `src/farmbench/engine/water-rights.ts:1203-1205`; `src/farmbench/engine/weather.ts:76`).
- Expiry warning is `FLOWER_EXPIRY_WARNING_DAYS = 2` (`flower-enterprise.ts:972`); enabling-tool hints resolve (`noticeEnablingTool`).

Evidence: source-verified.
