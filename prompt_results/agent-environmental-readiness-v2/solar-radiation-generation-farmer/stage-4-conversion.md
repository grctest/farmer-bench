# Stage 4 — Conversion

Question: does converting a field to energy produce a real state change with capacity derived from sunlight?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises`: conversion records a solar/wind site on the field and as a structure (NAV and forced-liquidation haircuts apply), stops crop development via `energyUse`, and records decommission liability.

## What works (exposed + reachable + functional)

- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (`:510-659`) is a genuine mutation: it rejects cropped/already-converted fields (`:522-531`), checks affordability (`:539-552`), posts equipment/cash and decommission postings (`:558-583`), writes `field.energyUse` (`:599-607`), appends a `StructureState` with `condition: 100` and resale basis (`:614-624`), and stores an `EnergySite` with `capacityKw`/`performanceRatio` from `ENERGY_METER_PROFILES` (`:594-597`, table `:84-93`).
- The `energyUse` seam genuinely stops crop development in `src/farmbench/engine/agronomy.ts` (seam skipped by the agronomy system), so conversion is not notice-only.
- Tool exposure: `src/farmbench/tools/registry/diversification.ts:77-115` registers `convert_field_to_energy` (domain `markets`, phase `M/A/E`), passing `fieldId`, `technology` and optional `acres`. `src/farmbench/tools/registry.ts:172` spreads `diversificationToolEntries` into `TOOL_REGISTRY`; there is one registration and no duplicate name.
- Schema: `tools/input-schema-fallbacks.json` key `tools.convert_field_to_energy` = `['action','fieldId','field_id','technology']`.
- Decommission liability is a real `accounts_payable` obligation; `retire_enterprise target='energy'` in `diversification.ts:427-500` now settles that payable up to available cash rather than leaving it orphaned (previously flagged, now fixed).

## What is broken / missing for an AI agent

- The fallback schema **omits `acres`** (`input-schema-fallbacks.json`, key above). A native tool caller can convert a whole field but cannot express staged conversion (`ENERGY_MIN_STAGE_ACRES = 1`, `diversified-enterprises.ts:261`), even though the handler accepts it (`diversification.ts:92-101`) and the quote reports `staged` (`:647`).
- `capacityKw` is stored but never updated by condition; the condition effect is applied only at settlement (`diversified-enterprises.ts:728-733`). An agent reading `get_enterprise_status` cannot see the derated live capacity.

## How to fix

- Add `acres` to `ALL_TOOL_ARG_KEYS`/`TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` and the generated JSON for `convert_field_to_energy`.
- Store and publish `effectiveCapacityKw = capacityKw * energyCapacityFactor(structure.condition)` on the `EnergySite` and in `get_enterprise_status`.
