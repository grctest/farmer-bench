# Verification

Re-derived on 2026-12-29 from current source for
`prompts/plan-prompt/equipment-39-skid-loader-bucket.md`.

## Method

- Static, source-first: read all non-test Markdown files directly under
  `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root
  `README.md` and `CHANGELOG.md`, then traced each named symbol from
  `TOOL_REGISTRY` → schema → handler → engine mutation → scheduler/Night →
  observation → ledger/scoring → invariants.
- Evidence classes: `source-verified`, `committed-artifact`, `runtime-probed`,
  `historical`. This pass used **source-verified** and **committed-artifact**
  only; no dispatcher probe, `bun test`, check chain or live model provider was
  run.
- Seed/ruleset/opening/horizon recorded for the persona: seed `1`, standard
  ruleset, `buildStartingState(catalog)` opening, 365 days × 4 phases.

## Source anchors resolved (current tree)

| Anchor | Status | Evidence |
|---|---|---|
| `src/farmbench/catalog/data/equipment.json` → `skid_loader_bucket` row | present | source-verified |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | includes `construct` | source-verified |
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | validates the row | source-verified |
| `src/farmbench/catalog/equipment.ts#MachineSchema` (`ratedLoadT`, `suitableConstructTasks`) | present | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | present | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | present | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | present | source-verified |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | present | source-verified |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | present | source-verified |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | present | source-verified |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | present | source-verified |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | present | source-verified |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | present | source-verified |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | present, exported | source-verified |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` / `#COLD_WEAR_MULTIPLIER` | present, exported | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | present, exported | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` (`10`) | present | source-verified |
| `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` | present | source-verified |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | present | source-verified |
| `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `sell_machine`, `get_machinery_status`, `lease_machine`, `schedule_maintenance`) | present | source-verified |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | present | source-verified |
| `src/farmbench/tools/registry/machinery-logistics.ts` (`lay_up_machine`, `unlay_machine`, `refuel`) | present | source-verified |
| `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | present | source-verified |
| `src/farmbench/tools/registry/machinery-auction.ts` (`list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`) | present | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | present | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` / `collectRawSums` | present | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | source-verified |
| `src/farmbench/runner/dispatcher.ts#invokeTool` post-invoke `assertStateInvariants` | present (line 1660) | source-verified |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | present but **module-local, not exported** (prompt note calls it exported) | source-verified |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | tool entry present, provider-visible | source-verified |

## Committed artifacts consulted (not executed)

- `tests/unit/entity-readiness/equipment-skid-loader.test.ts` — exercises
  `configure_machine` for `skid_loader_bucket` and the catalog construct gain.
- `tests/unit/final-equip-skidloader.test.ts` — construct gain authority and
  attachment scope; its "configure_machine requires an operation" test
  contradicts current source (SLB-M3).
- `lat.md/machinery-labor.md`, `lat.md/catalog-domains.md`,
  `lat.md/environmental-systems.md`, `lat.md/land-water.md`,
  `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`.

## Not re-probed (explicit)

- No fixed-seed public-dispatcher probe was executed (no operator
  authorisation). No claim of runtime success is made.
- No `bun test`, check chain or live provider run.

## Reproduction recipe (for a later authorised probe)

1. Fixed-seed session (seed `1`, standard ruleset) on
   `buildStartingState(catalog)`.
2. `buy_machine { equipmentId: 'skid_loader_bucket', used: false }` and
   `{ used: true }`; `lease_machine { equipmentId: 'skid_loader_bucket' }`.
3. `configure_machine { machineId: <loader>, attachmentId: 'skid_loader_bucket',
   operation: 'construct' }`; then a bucket-only bind as the machine id.
4. `start_work_order { operation: 'construct', structureId: 'barn',
   fieldId: 'F-001', requiredAttachmentId: 'skid_loader_bucket' }` then
   `activate_work_order { id, machineId, operatorId: 'W-owner' }`, end phases to
   completion, inspect `structure.condition` and NAV.
5. Exercise the stage-9 refusals and record the exact codes.
