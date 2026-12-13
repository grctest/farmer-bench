# Stage 3 - Pivot via real tools

Prompt stage 3: use `buy_livestock`, `manage_bees` establish, `buy_machine` and
`buy_land`; confirm each tool is routed and mutates state.

## What works

All four tools are registered in `TOOL_REGISTRY`
(`src/farmbench/tools/registry.ts:19-21`, `42`, `67`, `69`, `177-203`) and none
carries a state prerequisite, so `availableToolsForState`
(`registry.ts:955-982`) keeps them available in M/A/E before the pivot:

| Tool | Registration | Handler | Real mutation |
|---|---|---|---|
| `buy_livestock` | `tools/livestock/livestock.ts:105-149` | `buyLivestock` `tools/livestock/registry-livestock.ts:3437-3470` -> `buyLivestockFromSales` | herd added/grown, starter feed+water reserve, ledger posting (`registry-livestock.ts:3516`) |
| `manage_bees` establish | `tools/livestock/apiary.ts:46-57` | `registry-livestock-bees.ts:273-345` | colony appended to `state.apiary`, cash debited, `apiary`/`cash` ledger pair (`318-331`), colony high-water persisted (`340-345`) |
| `buy_machine` | `tools/registry/machinery.ts:848-...` | tool handler -> `buyMachine` `engine/equipment-acquisition.ts:53-80` (call at `machinery.ts:1285`) | machine appended to `state.machinery.machines`, purchase posted to `equipment`/`cash` (`machinery.ts:1258-1283`) |
| `buy_land` | `tools/registry/leases.ts:788-830` | inline handler | `land.parcels` written (`967-985`), new field added (`986-1012`), lease terminated on buyout (`1010-1020`), land/cash/term-loan posting (`910-930`) |

These are real state mutations with settlement, not notice-only results, and
each handler reports `OK` with the created ids (`buy_land` returns `fieldId` at
`1022-1028`; bees return the colony; machinery returns the machine).

## What is broken or missing

1. **`buy_machine` may not deliver a usable machine now.** New large/specialist
   kit carries a catalog lead time and is stamped with
   `availableYearIndex`/`availableDay` (`machinery.ts:1247-1256`,
   `equipment-acquisition.ts:53-80` adds it to the fleet anyway). Capacity
   only counts delivered, serviceable units
   (`lat.md/scheduler.md:47-49`), so the pivot's machinery leg is a queued
   asset, not immediate capacity. The machine also does not change the
   `machinery` active domain, which is already active from the starting fleet
   (`scenario.ts:590`, `779`).
2. **`buy_land` creates a field that is not fully formed for the single
   realism mode (MP-04).** The new field carries id, parcel, acres, dimensions,
   soil class, `trafficable`, `gddAccrued` and soil only
   (`leases.ts:986-1012`), while opening fields also get `parcelFeatures`,
   `microclimate`, `zones`, per-zone soil truth and grid refs
   (`scenario.ts:701-740`). In the always-on zone/grid mode
   (`lat.md/architecture.md:29-33`) the bought field is a legacy unzoned field
   until the agent defines zones.
3. **No generic enterprise-activation tool exists** - by design (the prompt's
   scope guardrails), but it means the only way to pivot is one concrete
   purchase at a time, and the domain projection (stage 4) cannot see most of
   them.

## Fix

- For `buy_land`, run the opening-field pipeline for the new parcel
  (`buildOpeningStripZonesForField` + `attachRealismZonesToField` +
  `openingZoneSoilsForField`, as `scenario.ts:725-740` does) or call the
  existing zone-definition path so the field enters the run complete.
- For `buy_machine`, publish the delivery ordinal in the observation's machine
  block and in `get_action_capacity`, so the agent is not surprised that
  capacity did not change.
- No change needed to the pivot tools' availability; they are correctly
  ungated.
