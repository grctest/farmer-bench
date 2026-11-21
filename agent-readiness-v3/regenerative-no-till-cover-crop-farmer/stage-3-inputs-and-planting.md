# Stage 3 — Inputs and planting

"Can the agent order seed/cover seed/amendments, plant a cash crop with a companion cover, and read back the amendment/intercrop state?"

## Intended behavior

`lat.md/crops.md#Soil amendments and biologicals` says `applySoilAmendment` charges the fertilizer account and stores a capped dated record, while `apply_soil_amendment` and `get_amendment_status` expose the surface. `lat.md/crops.md#Intercropping and polyculture` says `plantIntercrop` plants one companion crop from `INTERCROP_PROFILES` (clover/vetch/cereal rye), and `plant_intercrop` / `get_intercrop_status` expose it. `lat.md/tool-catalog.md#Markets and logistics` says `inputsToolEntries` buys inputs.

## What works now (verified, seed 1)

- `plant_field` is exposed and creates a real plant work order bound to a machine/operator (`src/farmbench/tools/registry/field-work.ts:143`; probe returned `OK` with `WO-001`, `operation: 'plant'`, status `active`).
- `plant_intercrop` is exposed and mutates state: it charges seed cost, stores an `intercrop` record and adds standing forage (`src/farmbench/tools/registry/intercropping.ts:19-42`; `src/farmbench/engine/intercropping.ts:95-144`). Probe: `OK {"fieldId":"F-001","costCents":128000}` (40 acres x 3,200¢ clover), `forageKgHa: 2400`, `qualityFactor: 0.93`.
- `apply_soil_amendment` is exposed and charges the fertilizer account, storing a dated record (`src/farmbench/tools/registry/soil-amendments.ts:17-45`; `src/farmbench/engine/soil-amendments.ts:98-160`). Probe: compost `OK` 168,000¢ (40 x 4,200), biochar `OK` 392,000¢ (40 x 9,800); both records persisted with `untilDay` 366 and 730 respectively.
- `get_amendment_status` and `get_intercrop_status` are read-only tools returning records plus computed factors (`soil-amendments.ts:46-76`; `intercropping.ts:90-114`). Probe: amendment status returned `uptakeFactor: 1.113` (compost 1.04 x biochar 1.07) and `waterFactor: 1.2` (1 + 0.08 + 0.12), confirming real factor computation; intercrop status returned the clover record and `qualityFactor: 0.93`.
- `order_input` is exposed (`src/farmbench/tools/registry/inputs.ts:30`). (My probe used an invalid product id `seed-corn` and got `UNKNOWN_ID`; that is a probe-arg mistake, not a wiring defect.)
- All four amendment ids and three companion ids are validated against the published profiles (`isAmendmentId` / `isIntercropId`), and provider-facing schemas expose `amendmentId`/`amendment_id` and `companionId`/`companion_id` (`src/farmbench/tools/input-schema-fallbacks.ts` per-tool table). This closes v1 RN-5.
- Amendment state is invariant-validated: `assertSoilAmendment`-style checks in `src/farmbench/engine/state/invariants-extra.ts:316-365` enforce record caps and valid ids/grazing records.

## What is broken / missing now

- **RNV-4 (Low):** `get_amendment_status` reports `nitrogenCreditKgHa: amendmentNitrogenCredit(field, state.clock)` (`src/farmbench/tools/registry/soil-amendments.ts:71`), which returns the **full catalog credit** (compost 18 kg N/ha) for every active record (`src/farmbench/engine/soil-amendments.ts:192-204`). Simulation does **not** apply that lump — it applies the amortized `amendmentNitrogenCreditPerTick` (`src/farmbench/engine/crop-nutrients.ts:33-49`). The readout therefore overstates the instantaneous soil-N benefit an agent would budget against. Fix below.
- Phase gating: mutation tools are `M/A/E` only, not `reflection`; my probe hit `PHASE_NOT_ALLOWED` for two amendment calls because it attempted them during the reflection phase. This is correct behavior, not a bug, but an agent must sequence inputs into M/A/E rounds.
- The 30-day maturity gate (see stage 5) means a cover planted in stage 3 cannot be terminated immediately; the persona must plan the timing.

## Exact fixes

1. Change `get_amendment_status` to report the rate actually applied: add `amendmentNitrogenCreditPerTick(field, state.clock)` to the result alongside (or instead of) the per-season `nitrogenCreditKgHa`, and label each clearly, e.g. `nitrogenCreditKgHaPerSeason` and `nitrogenCreditKgHaPerTick`. Source: `src/farmbench/engine/crop-nutrients.ts:33-49` and `src/farmbench/tools/registry/soil-amendments.ts:63-72`.
2. Optionally expose a `remainingKgHa` computed from `nitrogenCreditKgHa - (ticks elapsed since applied) * perTick` so an agent can see the credit budget depleting.
3. Add a regression test: apply compost on day 1, assert `get_amendment_status` reports both the 18 kg/ha season cap and the amortized per-tick rate, and that 365 ticks of simulated credit sum to 18 kg/ha (within tolerance).
