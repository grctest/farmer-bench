# Consequence audit - grain storage and drying

Source-first audit of neglected, delayed, mistimed, contaminated or structurally
failed grain storage and the engine drying procedure.

## Scope

- `grain_bin_hopper` - StructureState, 1,000 bu, condition 70, resale 800,000c.
- `grain_bin` - InfrastructureAssetKind, due day 160 (opening asset id
  `grain_bin`).
- `silo` - InfrastructureAssetKind, due day 210 (opening asset id `silo`).
- Engine drying procedure - no catalog dryer machine id;
  `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500`,
  `MAX_DRYER_BUSHELS_PER_CALL` derived, `MAX_DRYING_AIR_TEMP_C = 60`.

Coupling: grain lots (`storageStructureId`), trucks, elevator, `fuel_tank`.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; resolves `realism_v1` |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for carryover |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong. Wet-holding clocks, silo heating, bin mixing,
  bin-prep multipliers, mycotoxin grade, heat damage above 60 C, co-storage
  contagion and isolation, storage pests, explosion/combustion with entry
  binding, failed-bin spoilage and commercial drying all settle through
  persisted lot/structure truth.
- The material gap is that the dryer's own paid service is unreachable.

## Top findings

1. **High** - `serviceDryer`/`dryerServiceAdjustedBatch` (15,000c service,
   condition/fuel derate) have no caller anywhere in `src/`, `tests/` or
   `scripts/`. A dryer that is out of service can be refused by
   `storage.ts#dryerIsServiced` but can never be restored.
2. **Medium** - the confined-space gate defaults an unmeasured bin to 21%
   oxygen (`engine_safe_air_default`) and hardcodes `crustedGrain: false`, so an
   unprobed or crusted bin is treated as safe and caller crust attestations are
   ignored.
3. **Low** - `BIN_PREP_FRESH_DAYS` (180) is shorter than the 365-day crop year,
   so a fall prep cannot cover the next fall's storage.

## Coverage caveats

Runtime not re-probed. No dryer catalog id exists and none was invented.
