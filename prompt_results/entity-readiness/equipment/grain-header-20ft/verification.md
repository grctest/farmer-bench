# Verification

Static verification on 2026-12-29 against the current `src/`, `lat.md/`,
`README.md` and `CHANGELOG.md` tree. No dispatcher or model-provider probe was
run. No `bun test` or full check-chain run was executed.

## Audit evidence classes

| Class | Count in this report | Meaning |
|---|---|---|
| `source-verified` | all stage claims except tests | Read and traced in current source |
| `committed-artifact` | test references listed below | Existing committed test, dated evidence only |
| `historical` | 0 relied on | Not used to establish current status |
| `runtime-probed` | 0 | No seed was executed |

## Source symbol anchors

All anchors cited by the prompt were resolved in the current tree:

| Anchor | Resolved | Live caller / role |
|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | validates unique ids; `validateMachine` header mount/scope rules |
| `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` | yes | grain handling/moisture profiles |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | `configure_machine`, `registry-work-order-activation.ts` |
| `src/farmbench/engine/machinery.ts#headerCoversCrop` | yes | configure preview, activation, `machine-capability.ts`, contractor |
| `src/farmbench/engine/machinery.ts#HEADER_SWITCH_HOURS` | yes | `checkMachineConfigure` switch-hour pricing |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | machinery Night pass, fuel/refuel handlers |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | machinery Night pass |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | capacity, activation, recovery, observation |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | machinery Night pass and refuel |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | `machineRepairQuote`, `shop.ts` |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | sale/auction/status/appraisal |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | `machineryAuctionQuoteFor` and auction settlement |
| `src/farmbench/engine/machinery-system.ts#applyCombineLoss` | yes (module-local, called at line 718) | harvest lot loss settlement |
| `src/farmbench/engine/harvest.ts#combineLossFromSettings` | yes | whole-field and zone harvest completion |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | harvest `BIN_FULL` gate, storage tools, forage |
| `src/farmbench/engine/drying.ts#binEntryAllowed` | yes | confined-space human entry (not produce intake) |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | market system Night pass |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | `repair_machine` provider-visible entry |
| `src/farmbench/tools/registry/storage.ts#storageToolEntries` | yes | storage intake/transfer tools |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | storm damage to structures/infrastructure assets |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | `protect_flood_assets` marks machines/structures/assets flood-safe |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | field/machine/work-order/notice projection |
| `src/farmbench/engine/tick.ts#runTick` | yes | phase advance + system pass + invariants |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | every cash/asset posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | terminal scoring; includes machinery resale |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | post-invoke dispatcher and tick invariant check |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | cold-start fuel/upset authority |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | freezing weather wear multiplier |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes (via `layUpToolEntry`) | winter lay-up tool |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | grade authority for harvest |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | provider schema arg surface (admits `recommendationId`) |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes (module-local, called at 723) | runs every phase in every ruleset |

## Additional verified symbols not named in the prompt

| Symbol | Resolution |
|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage` | live from `engine/events.ts` storm loop; damages uncovered machines including headers |
| `src/farmbench/engine/machinery.ts#headerBreakageHazard` | live from machinery Night breakdown roll for `isHeaderMachine` |
| `src/farmbench/engine/machinery.ts#isHeaderMachine` | live predicate |
| `src/farmbench/engine/machinery.ts#machineBreakdownProbability` | live cap + neglect/cold uplifts |
| `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | live from `harvestToInventory` and `machine-capability.ts` |
| `src/farmbench/engine/scheduler/machine-capability.ts#headerCompatibilityForCrop` | live header scope gate |
| `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor` | live auction quote/settlement |
| `src/farmbench/engine/machinery.ts#machineryAuctionQuoteFor` ceiling check | live; `auctionRealisedGrossCents` is bounded by persisted mark |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | post-invoke `assertStateInvariants` at line 1660 |

## Documentation references

All required documents were read: root `README.md`, `CHANGELOG.md`, and every
non-test Markdown file directly under `lat.md/` (including
`machinery-labor.md`, `catalog.md`, `catalog-loaders.md`, `catalog-domains.md`,
`crop-operations.md`, `scheduler.md`, `weather.md`, `finance.md`,
`marketing-channels.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `tools.md`, `events-markets.md`). `lat.md/tests/**`,
`lat.md/.cache/**`, `plans/` and `deferred/` were not used to establish status.

## Committed-artifact references (not re-run)

- `tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts`
  (F-01 resale, F-02 switch hours, F-03 width/speed capacity, F-04 non-combine
  mount, F-05 mismatch loss, F-06 observable settings, F-07b double repair
  refusal, F-08a storm damage, F-10 lodging loss, F-11 service alert)
- `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts`
  (cross-header crop scope and mismatch)
- `tests/unit/engine/machinery-configuration-uptime.test.ts`
  (configure/uptime behaviour)
- `tests/unit/tools/machinery-labour-configuration.test.ts`
  (configure and header binding)
- `tests/unit/engine/crop-protection-harvest-settlement.test.ts` and
  `...-mistakes.test.ts` (harvest settings settlement)

These confirm intended behaviour at the commit date but are not treated as
proof that the current dispatcher path succeeds.

## Summary

- Prompt-named anchors unresolved: 0
- Prompt-named anchors with no live caller: 0 (module-local helpers have
  live in-file callers)
- `lat.md` references unresolved: 0
- Runtime probes: 0
- `prior/` and `probes/`: untouched

## Implementation verification (2027-01-02)

Commands run after applying the fixes, against the shared working tree:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts` | **31 pass, 0 fail** (75 `expect()` calls). Covers F-01..F-11, GH-03, GH-01/GHA-02, GHA-01 and GH-02. |
| `bunx biome check src/farmbench/engine/harvest.ts src/farmbench/engine/machinery.ts src/farmbench/tools/registry/machinery-configure.ts tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts` | no errors on the touched files (existing warnings only; `harvest.ts` was reformatted to clear the one formatter diagnostic). |
| `bun run lat check` | 334 pre-existing repo-wide errors (leading-paragraph length and other findings in unrelated lat.md sections from concurrent work); no new error in `lat.md/machinery-labor.md` from this report's edit. |
| `bun test tests/unit/entity-readiness/equipment-corn-header-8row.test.ts` | 39 pass, 7 fail in unrelated checks (cold exposure, full-bin queue), concurrent-tree failures not caused by this report's changes. |
| `bun test tests/unit/engine/machinery-configuration-uptime.test.ts tests/unit/tools/machinery-labour-configuration.test.ts` | 38 pass, 7 fail in unrelated dispatcher/calibration checks (same concurrent tree). |
| Fixed-seed 365-day dispatcher probe (`grain-header-20ft-audit-1`) | not run (no operator authorization). Economic result stays unclaimed. |

Notes on behaviour changes established in source:

- `combineLossFromSettings` now reads every bound from
  `COMBINE_SETTING_SAFE_WINDOW`; the thresholds are numerically equivalent to
  the previous literals (3/20 mm concave, 600/1200/1300 rpm fan, 7/10 kph
  speed, 600/1100 rpm rotor, 6/20 mm sieve).
- Opening-fleet resale is the engine appraisal quote (600,000c for the header at
  condition 60), derived from the 800,000c catalog anchor; NAV never exceeds the
  same-day sale quote (GH-04, parallel engine change).
- A laid-up machine is sheltered from storm write-down only when
  `layUpStructureId` names a standing shed.
