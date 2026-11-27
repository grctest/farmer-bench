# Verification — `skid_loader_forks`

## Evidence classes

- **source-verified** — read directly from current `src/` in this audit.
- **committed-artifact** — dated root README/CHANGELOG statement, not used as runtime proof.
- **runtime-probed** — none (no dispatcher probe, `bun test`, check chain, or live provider; no operator authorization).
- **historical** — prior audit/design claims, not used to establish status.

## Declared frame

seed `1` (declared only), ruleset `standard`, shipped opening fleet (no loader/attachment), 365 days / 1,460 ticks. No probe executed.

## Symbol status

| Prompt-cited symbol | Status | Evidence |
|---|---|---|
| `parseEquipmentCatalog` | present | `catalog/equipment.ts:177-209` |
| `EQUIPMENT_OPERATIONS` includes `construct` | present | `catalog/equipment.ts:8-30` |
| `skid_loader_forks` entry | present, matches 1.2 m / 165000 / 82500 / 4400 / 0-day / construct | `catalog/data/equipment.json:493-518` |
| `get_machinery_status` | present, single registration | `tools/registry/machinery.ts:694-860` |
| `buyMachine`/`sellMachine`/`leaseMachineCostCents` | present | `engine/equipment-acquisition.ts:53-112` |
| `checkMachineConfigure` | present | `engine/machinery.ts:701-794` |
| `applyMachineWear`/`weatherWearMultiplier`/`machineGrounded`/`GROUNDED_CONDITION` | present | `engine/machinery.ts:152-175,232-255,509,578-580` |
| `breakdownHazard`/`repairQuoteCents`/`resaleValueAtCondition` | present | `engine/machinery.ts:266-276,855-885,400-412` |
| `applyStructureConstruction` + `CONSTRUCT_CONDITION_GAIN_PCT` | present, live caller | `infrastructure-assets.ts:89,940-1008`; `crop-operations.ts:1211-1219` |
| `machineryToolEntries`/`buildObservation`/`computeNav`/`assertStateInvariants` | present | `registry/machinery.ts:690`; `observe.ts:2282+`; `scoring.ts:549-550`; `invariants.ts:1084,1271-1279` |
| Public attachment selector for construct | handler reads, schema omits | `registry-work-orders.ts:320-332` vs `input-schema-fallbacks.json` — FRK-01 |
| Material-handling operation | absent | catalog publishes `construct` only — FRK-05 |
| Entity 365-day profit artifact | absent | no per-attachment driver/figure (`README.md:3-5`) |

## Cross-checks performed

Read relevant lat.md design docs and root README/CHANGELOG; traced registry → provider schema → availability → dispatcher validation → handler → engine → scheduler/Night → observation → ledger/NAV → invariants; searched callers of every named helper (construct completion has a live caller; public attachment selector has a schema gap). No duplicate machinery/scheduler tool registrations; integer-money and unique-id guards confirmed (`ledger.ts:398-416`, `invariants.ts:1084,1271-1279`).

## Not done

No runtime calls, tick advances, seed playthrough, tests, full check chain, live provider, or writes outside this output folder.
