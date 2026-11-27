# Verification — `skid_loader_bucket`

## Evidence classes used

- **source-verified** — read directly from current `src/` during this audit.
- **committed-artifact** — dated statement in root `README.md`/`CHANGELOG.md`; not treated as proof of current runtime behavior.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain, live model, or `lat` CLI run was executed (no operator authorization for a probe).
- **historical** — prior audit or design-document claim not used to establish status.

## Declared audit frame

seed `1` (declared only), ruleset `standard`, opening state = shipped catalog `starting_fleet` (no skid loader/attachment), horizon 365 days / 1,460 ticks. No probe was run under this frame.

## Symbol status table

| Prompt-cited symbol | Status | File:line / note |
|---|---|---|
| `parseEquipmentCatalog` | present | `src/farmbench/catalog/equipment.ts:177-209` |
| `EQUIPMENT_OPERATIONS` | present, includes `construct` | `src/farmbench/catalog/equipment.ts:8-30` |
| `skid_loader_bucket` catalog entry | present, values match prompt | `src/farmbench/catalog/data/equipment.json:439-464` (1.8 m, 150000/75000/4000, construct, 0-day) |
| `get_machinery_status` | present, one registration | `src/farmbench/tools/registry/machinery.ts:694-860` |
| `buyMachine` / `sellMachine` / `leaseMachineCostCents` | present | `src/farmbench/engine/equipment-acquisition.ts:53-112` |
| `checkMachineConfigure` | present | `src/farmbench/engine/machinery.ts:701-794` |
| `applyMachineWear` / `weatherWearMultiplier` / `machineGrounded` / `GROUNDED_CONDITION` | present | `src/farmbench/engine/machinery.ts:152-175,232-255,509,578-580` |
| `breakdownHazard` / `repairQuoteCents` / `resaleValueAtCondition` | present | `src/farmbench/engine/machinery.ts:266-276,855-885,400-412` |
| `applyStructureConstruction` | present, live caller | `src/farmbench/engine/infrastructure-assets.ts:940-1008`; caller `src/farmbench/engine/crop-operations.ts:1211-1219` |
| `CONSTRUCT_CONDITION_GAIN_PCT` | present = 10 | `src/farmbench/engine/infrastructure-assets.ts:89` |
| `machineryToolEntries` / `buildObservation` / `computeNav` / `assertStateInvariants` | present | `registry/machinery.ts:690`; `observe.ts:2282+`; `scoring.ts:549-550`; `invariants.ts:1084,1271-1279` |
| `requiredAttachmentId` / `attachmentKind` on public work order | handler reads but schema omits | `registry-work-orders.ts:320-332` vs `input-schema-fallbacks.json` key `start_work_order` — SLB-01 |
| `stemCutRate` (not applicable to this entity) | absent | no symbol in `src/`; not required for skid loader attachment |
| Entity-specific 365-day profit artifact | absent | no per-attachment driver or published figure (committed-artifact: `README.md:3-5` limits scripted baseline) |

## Cross-checks performed

1. Read all non-test lat.md design docs relevant to machinery, catalog, environment, finance, scoring, tool catalog/domains/plumbing, navigation and implementation map; plus root README and CHANGELOG.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` for the machinery and scheduler tools used here.
3. Searched callers of every named helper listed in the prompt; recorded an absent or unwired caller as a finding where material (`applyStructureConstruction` has a live caller; the construct attachment selector has no public schema).
4. Confirmed no duplicate tool registration for `get_machinery_status`, `buy_machine`, `lease_machine`, `sell_machine`, `configure_machine` (one entry each in their registries; `TOOL_BY_NAME` throws on duplicates per `lat.md/tools.md:15`).
5. Confirmed integer money and unique ids at the ledger/invariant boundaries (`ledger.ts:398-416`, `invariants.ts:1084,1271-1279`).

## What was explicitly not done

- No runtime dispatcher call, no `end_phase`/tick advance, no seed-1 playthrough, no `bun test`, no full check chain, no live provider. Every "success" statement is a source-level capability claim, not an observed run.
- No source, test, catalog, config, lat.md, golden/reference, or other audit folder was modified. Only this output folder was written.
