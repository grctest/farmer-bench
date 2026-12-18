# Stage 4 — Event registration

Question: do extremes register as damaging events, and is the damage coherent?

Status vs previous audit: unchanged for fire; asset scoping is now explicit but not narrowed.

## What works

- **source-verified** `STRUCTURE_DAMAGE_EVENT_IDS` is
  `['fire','hail','derecho','blizzard','winter_storm']`
  (`src/farmbench/engine/infrastructure-assets.ts:114-120`). `STORM_DAMAGE_EVENT_IDS` adds
  `storm` and `wind` (`src/farmbench/engine/events.ts:428-432`), and `createEventSystem`
  applies `applyStructureWeatherDamage` once per triggered event (`events.ts:1180-1195`).
- **source-verified** each write lowers condition and resale together through
  `applyStructureConditionWrite` (`infrastructure-assets.ts:1348-1364`) and emits a
  `STRUCTURE_STORM_DAMAGE` notice whose enabling tool resolves to `repair_structure`
  (`src/farmbench/engine/observe-alerts.ts:4447`).
- **source-verified** flood exposure is separate and night-only:
  `applyFloodAssetExposure` (`infrastructure-assets.ts:1742-1945`) damages machines,
  structures and assets once per event id, applies cold-store damage/protection factors
  (`COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5`, `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5`,
  `infrastructure-assets.ts:131-132`) and stamps `lastFloodDamageEventId`.
- **source-verified** storm/grid-outage events also open incidents and cut grid power
  (`events.ts:1144-1176`; `src/farmbench/engine/power-system.ts:463-473`), so a storm has
  continuity consequences beyond the condition write.

## Gaps

- **F1 [High]** Fire is double-charged. `burnedStructures` writes 25 points to one structure
  (`events.ts:991-1002,1054-1062`), then the same fire runs the generic structure pass
  (up to 40 points to **every** structure) and the generic machine pass (40 points to every
  unsheltered machine) on top of `applyMachineFireDamage`
  (`events.ts:1180-1201`; `infrastructure-assets.ts:1329-1334`). All infrastructure assets
  are also hit because `assetIds` is every asset (`events.ts:1177-1192`).
- **F3 [Medium]** Exposure scope is still not real: `assetIds` is every registered asset,
  and `structureIds`/`fieldId` have no production caller. Hail is catalogued with
  `affected_systems: ['agronomy']` yet damages structures, machines and assets.
- **N6 [Medium]** Flood protection survives only one night. `applyFloodAssetExposure`
  strips `floodProtected` and returns without stamping the event id on the first exposure
  night for non-cold assets (`infrastructure-assets.ts:1767-1783,1799-1830,1867-1883`), so the
  next night of the same flood applies full damage. `floodProtectedThroughDay` is written and
  displayed but never enforced.
- **N4 [Medium]** Structure and machine storm writes are not idempotent per event:
  `StructureState`/`MachineState` have no `lastStormDamageEventId`, unlike infrastructure
  assets, flood and machine fire.

## Fix

- Remove `'fire'` from `STRUCTURE_DAMAGE_EVENT_IDS` and skip the generic structure/machine
  passes for fire (F1).
- Scope `assetIds` per event and pass explicit structure targets (F2/F3).
- Keep flood protection until `floodProtectedThroughDay` and stamp the event id even when
  protected (N6).
- Add `lastStormDamageEventId` to structure and machine state with a once-key guard (N4).
