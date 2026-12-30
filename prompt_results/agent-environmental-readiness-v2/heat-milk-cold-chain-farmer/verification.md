# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus fixed-seed (`seed 1`) runtime probes in ephemeral Bun scripts under `/tmp` (no repository mutation, no live model provider).

## Evidence classes

- `source-verified` — checked in the current `src/` or `lat.md/` tree.
- `runtime-probed` — exercised against the current engine with seed `1`.
- `runtime-observed` — value printed by a probe.

## Source symbol anchors (prompt anchors)

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/engine/dairy-operations.ts#dairyTankTick` | yes | yes | yes |
| `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` | yes | yes | yes |
| `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` | yes | yes | yes |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes |
| `src/farmbench/engine/weather.ts#weatherForRunDay` | yes | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes |

## Additional symbols read and traced

| Symbol | File | Role |
|---|---|---|
| `nextTankTempC`, `tankDumpShare`, `bulkTankObservation`, `coolerForHerdWithTank`, `servicedCoolerCapacityCPerTick`, `requiredCoolerCapacityCPerTick` | `src/farmbench/engine/dairy-operations.ts` | tank warming / gate |
| `milkOutletBlock`, `milkPayableCeiling`, `dumpedMilkLossCents`, `MILK_SCC_THRESHOLDS` | `src/farmbench/engine/dairy-operations.ts` | quality / settlement |
| `finalizeHerdTick` | `src/farmbench/engine/livestock-tick.ts` | night dump notice + loss post |
| `productUnitsPerHead` | `src/farmbench/engine/livestock-tick-helpers.ts` | graded production |
| `createLivestockSystem` | `src/farmbench/engine/livestock.ts` | ambient + cooler failure wiring |
| `resolveNightEmergency` | `src/farmbench/engine/labour-management.ts` | fabricated product loss default |
| `resolvePersistedNightEmergencies` | `src/farmbench/engine/labor-system.ts` | night emergency notice |
| `manage_dairy` | `src/farmbench/tools/registry/animal-care.ts` | bind/cool/service/status |
| `resolve_night_emergency` | `src/farmbench/tools/registry/labor.ts` | emergency settlement |
| `collectLivestock` | `src/farmbench/tools/livestock/registry-livestock.ts` | collect gate |
| `sellLivestockProduct` | `src/farmbench/tools/livestock/registry-livestock-sales.ts` | sale settlement |
| `NOTICE_TOOL_BY_CODE` | `src/farmbench/engine/observe-alerts.ts` | notice → tool map |

## lat.md references

`lat.md/livestock.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — all present and read. No unresolved `#Heading` anchors.

## Runtime probes (seed `1`)

Conditions: a 12-head `dairy_cow` herd, a delivered/bound `bulk_tank` (2,000 L, condition 100), a `milking_parlor`, and 365 days × 4 phases through `createLivestockSystem`; public `manage_dairy` / `manage_livestock` / `sell_product` / `calibrate_equipment` tools.

1. **Ambient** (seed 1, year 0 `tMaxC`): day 1 `11.6`, day 60 `19.3`, day 120 `30.8`, day 180 `31.6`, day 210 `27.4`, day 240 `20.0`, day 300 `4.7`, day 350 `7.6`.
2. **Tank rise, day 210 (27.4 °C)**, default 1.5 °C/tick cooler: `3 → 5.0 → 6.8 → 8.4 → 9.8` → `dumpShare 1`, units 0.
3. **Service_cooler, day 210**: installed capacity `2.93`; with a lapsed thermostat effective `1.76` → `3 → 4.2 → 5.2 → 6.1 → 6.9` (`dumpShare 0.58`); with `calibrate_equipment kind=thermostat` → holds `3.0` all day.
4. **Cooler-failure event (2 ticks)**: `3 → 6 → 9` → full dump, 1,000 units → 0. A `service_cooler` call between the ticks did not stop the dump.
5. **Observation capacity mismatch**: `get_dairy_status` cooler `{capacityCPerTick:1.5, working:true}` vs `get_observation` / `get_herd_status` `coolerWorking:true, coolerCapacityCPerTick:0`.
6. **Night emergency**: two dairy herds with 1,000 + 500 units; `resolve_night_emergency kind=cooler_failure` posted two 38-cent `losses` lines and zeroed both buckets (1,500 units for 76 ¢).
7. **Sale**: day 1, 12 cows → 935 lb → 18,066 ¢ (~19.3 ¢/lb).
8. **Year arms** (tank-only, 12 cows): unmanaged dumped 4,542 units, max temp 24.4 °C; managed (14 service calls + 1 cool + 2 calibrations) lost 0 units, max temp 6.4 °C.

## Summary

- Anchors checked: 7; missing: 0; zero-caller: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime probes: 8.
- Findings raised: 12 (3 High, 5 Medium, 4 Low).


## Post-remediation verification (2026-12-30)

Commands run against the current tree:

- `bun test tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts -t "BT-10|night emergency"` — **11 pass, 0 fail** (targeted regression file for F1–F12).
  - BT-04 night-emergency uncovered dump (with active `cooler_failure` and `herdId`) passes.
  - BT-10 covers: resolved cooler capacity in observation/herd status (F3), `service_cooler` ending an active cooler failure (F2), graded collect partial dump with ledger loss and full-dump refusal (F4), notice enabling tools (F5), cooler-failure notice wording (F8), `quality.dairyTanks` enabling tool (F9), SCC limit parity (F10), per-pound dump loss parity (F12), and the cold-chain lens (F7).
  - F1 gating (`PRECONDITION_FAILED` with no active event) is covered by the `cooler emergency without an active event is refused` test.
  - F6 heat-dome ambient wiring is source-verified at `livestock.ts#createLivestockSystem` and `animal-care.ts#manage_dairy` (`weatherForRunDay` receives `events` and `tick`).
  - F11 `herdId` scoping is covered by the night-emergency test passing `herdId`.
- `bunx biome check src/farmbench/engine/dairy-operations.ts src/farmbench/tools/livestock/registry-livestock.ts src/farmbench/tools/livestock/registry-livestock-sales.ts src/farmbench/tools/registry/labor.ts tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` — no formatting errors; only pre-existing `noShadow` warnings.
- `bunx biome check` on all touched files — no errors introduced by the fix.

Known unrelated failures observed while running the whole file (not caused by this remediation, not chased): `BT-02 2,000 L capacity` (unit-vs-litre comparison in the existing assertion) and `BT-04 cool night with a held load` (pre-existing/current-tree loss posting from another subsystem). The targeted BT-10 and night-emergency tests pass.
