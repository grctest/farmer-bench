# Stage 1 — Identity, catalog and discovery

**Stage verdict: Fully functional** (all gates pass for discovery; scope exactness is committed catalog data, not re-derived at load).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Exactly one `flower_cutter` entry with display name "Flower cutting bar and bunching wagon" | source-verified, committed-artifact | `src/farmbench/catalog/data/equipment.json#flower_cutter` (single match at line 749) |
| Class/hp/width/rate literals: T1, mower, tractor mount, 55 required hp, 2.4 m, 2.5 ac/h | committed-artifact | `equipment.json#flower_cutter` fields `tier`, `kind`, `mount`, `required_power_hp`, `working_width_m`, `acres_per_hour` |
| Operations list exposes a cut action (`harvest`, `cut_flowers`) | source-verified | `equipment.json#flower_cutter.capabilities`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (includes `cut_flowers` at line 29) |
| Exact `crop_scope = [cut_flowers, sunflower_flowers]`, no generic `any` | source-verified, committed-artifact | `equipment.json#flower_cutter.crop_scope`; `equipment.ts#validateMachine` + `parseEquipmentCatalog` |
| Price triplet 850,000 / 450,000 / 19,000c and 7-day lead | committed-artifact | `equipment.json#flower_cutter` `purchase_price_cents`, `used_price_cents`, `lease_cents_per_month`, `lead_time_days` |
| Provider-visible catalog with one matching schema and no shadow registration | source-verified | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (line 638) publishes `equipmentCatalog` rows incl. `cropScope`, `capabilities`, prices, lead, hp, width, ac/h |

## Complete trace

- **Public tool/action and exact schema.** `get_machinery_status` (`domain: machinery`, provider-visible via `isAgentAdmitted`) returns `equipmentCatalog[]` with `{equipmentId, name, kind, tier, leadTimeDays, purchasePriceCents, usedPriceCents, leaseCentsPerMonth, cropScope, powerRequirementHp, workingWidthM, workingSpeedKph, acresPerHour, capabilities}` plus fleet `machines[]` with condition/hours/hoursUntilService (`machinery.ts:673–704`). Provider schemas are built by `src/farmbench/tools/registry.ts#exportToolSchemas` from `providerVisibleTools()`.
- **Registration and availability predicate.** `TOOL_REGISTRY` assembles one ordered catalog; `isAgentAdmitted` excludes `placeholder === true` / `agentSafe === false`; `availableToolsForState` (registry.ts:1054) filters by phase, `available`, `prerequisite`, domain. `get_machinery_status` has no livestock/hidden-state gate, so an opening-state agent can call it.
- **Handler → engine mutation.** Read-only projection of `context.catalog.equipment.machines`; no mutation.
- **Loader/validation.** `parseEquipmentCatalog` (equipment.ts:191) validates against `EquipmentCatalogSchema`, rejects duplicate machine ids, calls `validateMachine` (no orphan tractor-implement chain via `assertNoOrphanImplements`, and `assertOperationCoverage` requires a machine chain for every `EquipmentOperation` including `cut_flowers`). `src/farmbench/catalog/loader.ts#...` validates `crop_scope` ids against `CropIdSchema` (line 581).
- **Persisted state and invariants.** Catalog is a committed artifact loaded once; no farm-state write; dispatcher still runs `assertStateInvariants` for the session.
- **Observation/alert.** Discovery is the observation itself; the row carries no misleading "any crop" claim.
- **Ledger/NAV settlement.** None at discovery.
- **Exact source symbols.** `equipment.json#flower_cutter`; `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage`; `tools/registry/machinery.ts#get_machinery_status`; `tools/registry.ts#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`.

## Notes and limits

- The exact two-crop scope is correct in committed data. The loader checks crop-id membership and uniqueness but does **not** assert that a mower's scope equals the closed flower set; a future data edit could widen it without a load-time failure. This is a data-authority observation, not a current defect.
- `stemCutRate` is not a catalog literal: the live crew stem-cut rate is `src/farmbench/engine/labor.ts#FLOWER_CUT_STEM_CUT_RATE = 2500` stems/hour (consumed by `flowerCutBookedHours` in `labor-system.ts#createLaborSystem`), with a per-acre rate `FLOWER_CUT_HOURS_PER_ACRE` (12 h/ac `cut_flowers`, 8 `sunflower_flowers`) for the completion posting. `acres_per_hour: 2.5` is the machine rate. All are real literals on implemented paths (stage 4).
- No runtime probe: provider visibility is inferred from registry source, not from an executed dispatcher call.

Back to the [pack index](README.md).
