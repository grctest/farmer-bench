# 06_missing — Gap audit: harvest, transport, storage & marketing

Companion to `06_harvest_transport_storage_marketing.md`. Same method and
verdict scale as `01_missing_soil_tillage_field_prep.md`.

All other gaps from this audit are integrated (header/implement compatibility
gates with `IMPLEMENT_INCOMPATIBLE`, bin-mixing downgrade with dockage,
combine settings with rotor-loss/cracked-grain dockage, forage maturity → feed
value, malting settlement with feed fallback, visible settlement ticket lines,
limit orders flagged experimental — see CHANGELOG Unreleased). Only the items
below remain open.

## Partially supported

- **Road limits.** `ROAD_RESTRICTED` (frost-law/weight/width,
  `engine/safety.ts`) exists, but haul-path wiring was not verified —
  the overloaded-truck offense may or may not bite.
- **Storage ritual.** Bin-sweep/rodent/ground-pile preparation is not modeled
  (only outcome math such as `openAirExposureLossBu`, `engine/drying.ts`).
  Spoilage punishes, but pre-season bin prep cannot prevent it
  distinctively.
