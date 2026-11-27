# Verification — `skid_loader_blade`

## Evidence classes

- **source-verified** — read directly from current `src/` in this audit.
- **committed-artifact** — dated root README/CHANGELOG statement, not used as proof of runtime behavior.
- **runtime-probed** — none (no dispatcher probe, no `bun test`, no check chain, no model provider; no operator authorization).
- **historical** — prior audit/design claims, not used to establish status.

## Declared frame

seed `1` (declared only), ruleset `standard`, shipped opening fleet (no loader/attachment), 365-day / 1,460-tick horizon. No probe executed.

## Symbol status

| Prompt-cited symbol | Status | Evidence |
|---|---|---|
| `parseEquipmentCatalog` | present | `catalog/equipment.ts:177-209` |
| `EQUIPMENT_OPERATIONS` includes `construct` | present | `catalog/equipment.ts:8-30` |
| `skid_loader_blade` entry | present, matches 2.1 m / 180000 / 90000 / 4800 / 0-day / construct | `catalog/data/equipment.json:466-491` |
| `get_machinery_status` | present, single registration | `tools/registry/machinery.ts:694-860` |
| `buyMachine`/`sellMachine`/`leaseMachineCostCents` | present | `engine/equipment-acquisition.ts:53-112` |
| `checkMachineConfigure` | present | `engine/machinery.ts:701-794` |
| `applyMachineWear`/`weatherWearMultiplier`/`machineGrounded`/`GROUNDED_CONDITION` | present | `engine/machinery.ts:152-175,232-255,509,578-580` |
| `breakdownHazard`/`repairQuoteCents`/`resaleValueAtCondition` | present | `engine/machinery.ts:266-276,855-885,400-412` |
| `applyStructureConstruction` + `CONSTRUCT_CONDITION_GAIN_PCT` | present, live caller | `infrastructure-assets.ts:89,940-1008`; `crop-operations.ts:1211-1219` |
| `machineryToolEntries`/`buildObservation`/`computeNav`/`assertStateInvariants` | present | `registry/machinery.ts:690`; `observe.ts:2282+`; `scoring.ts:549-550`; `invariants.ts:1084,1271-1279` |
| Public attachment selector for construct | handler reads, schema omits | `registry-work-orders.ts:320-332` vs `input-schema-fallbacks.json` — BLF-01 |
| Grading/snow operation | absent | catalog publishes `construct` only — BLF-05 |
| Entity 365-day profit artifact | absent | no per-attachment driver/figure (`README.md:3-5`) |

## Cross-checks performed

Read the relevant lat.md design docs and root README/CHANGELOG; traced registry → provider schema → state availability → dispatcher validation → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants; searched callers for every named helper. One live construct-completion caller found; one schema gap found. No duplicate tool registration for the machinery/scheduler tools used. Integer-money and unique-id guards confirmed at `ledger.ts:398-416` and `invariants.ts:1084,1271-1279`.

## Not done

No runtime calls, tick advances, seed playthrough, tests, full check chain, live provider, or writes outside this output folder.
