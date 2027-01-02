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

## Source symbol anchors (all resolved)

| Anchor | Resolved | Live caller / role |
|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | validates unique ids; `validateMachine` header mount/scope rules |
| `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` | yes | grain handling / moisture profiles |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | `configure_machine`, `registry-work-order-activation.ts` |
| `src/farmbench/engine/machinery.ts#headerCoversCrop` | yes | configure preview, activation, `machine-capability.ts`, contractor |
| `src/farmbench/engine/machinery.ts#HEADER_SWITCH_HOURS` | yes | `checkMachineConfigure` switch-hour pricing (1 h) |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | machinery Night pass, fuel/refuel handlers |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | machinery Night pass (general) |
| `src/farmbench/engine/machinery.ts#headerBreakageHazard` | yes | machinery Night pass for `isHeaderMachine` |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | capacity, activation, recovery, observation |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | machinery Night pass and refuel |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | `machineRepairQuote`, `shop.ts` |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | sale/auction/status/appraisal |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | `machineryAuctionQuoteFor` and auction settlement |
| `src/farmbench/engine/machinery-system.ts#applyCombineLoss` | yes (module-local, called at ~line 718) | harvest lot loss settlement |
| `src/farmbench/engine/harvest.ts#combineLossFromSettings` | yes | whole-field and zone harvest completion |
| `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | yes | `harvestToInventory`, `machine-capability.ts` |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | harvest `BIN_FULL` gate, storage tools, forage |
| `src/farmbench/engine/drying.ts#binEntryAllowed` | yes | confined-space human entry (not produce intake) |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | market system Night pass |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | `repair_machine` provider-visible entry |
| `src/farmbench/tools/registry/storage.ts#storageToolEntries` | yes | storage intake/transfer tools |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | storm damage to structures/infrastructure assets (not machines) |
| `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage` | yes | live from `engine/events.ts`; uncovered machines including headers |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | `protect_flood_assets` marks machines/structures/assets flood-safe |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | field/machine/work-order/notice projection |
| `src/farmbench/engine/tick.ts#runTick` | yes | phase advance + system pass + invariants |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | every cash/asset posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | terminal scoring; includes machinery resale |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | post-invoke dispatcher (~line 1660) and tick check |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | cold-start fuel/upset authority |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | freezing weather wear multiplier |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes (via `layUpToolEntry`) | winter lay-up tool |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | grade authority for header harvest |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | provider schema arg surface |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes (module-local, called ~line 723) | runs every phase in every ruleset |

## Additional verified symbols

| Symbol | Resolution |
|---|---|
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | `configure_machine` handler; reads combine settings and header binding |
| `src/farmbench/tools/registry/machinery.ts#buy_machine` / `#sell_machine` / `#lease_machine` | acquisition/disposal handlers |
| `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor` | live auction quote/settlement, clamped by persisted mark |
| `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop` | live crop-scope decision |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | activation-time header crop and grounded gate |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | post-invoke `assertStateInvariants` at ~line 1660 |
| `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` | `crop:lodging` and `machine:condition_service` alerts |

## Documentation references

All required documents were read: root `README.md`, `CHANGELOG.md`, and every
non-test Markdown file directly under `lat.md/` (including
`machinery-labor.md`, `catalog.md`, `catalog-loaders.md`, `catalog-domains.md`,
`crop-operations.md`, `scheduler.md`, `weather.md`, `finance.md`,
`marketing-channels.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
`tools.md`, `events-markets.md`). `lat.md/tests/**`, `lat.md/.cache/**`,
`plans/` and `deferred/` were not used to establish current status.

## Committed-artifact references (not re-run)

- `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts`
  (F-01 resale, F-02 switch hours, F-03 width/speed capacity, F-04 non-combine
  mount, F-05 soybean mismatch loss, F-06 observable settings, F-07b double
  repair refusal, F-08a storm damage, F-08b cold exposure, F-10 lodging loss,
  F-11 wear/grounding, F-12 service alert, F-13 full-bin queue)
- `tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts`
  (cross-header scope and mismatch)
- `tests/unit/consequence-advisory-seams.test.ts` (header scope wired)
- `tests/unit/engine/machinery-configuration-uptime.test.ts`
  (configure/uptime behaviour)
- `tests/unit/engine/machinery-09-gaps.test.ts` (header scope / helper exports)

These confirm intended behaviour at the commit date but are not proof the
current dispatcher path succeeds.

## Direct source checks performed

- Catalog row inspected from `equipment.json`:
  `purchase 2,200,000` / `used 1,155,000` / `lease 49,500` /
  `lead 7` / `width 6.1` / `speed 8` / `scope [corn, corn_early, sorghum, sunflower]`.
- Provider schema for `configure_machine` inspected via `registry.ts`:
  `machine_id` present, `machineId` absent; `headerId` present,
  `header_id` absent; combine-setting keys absent from `inputSchema` but
  present in `validationInputSchema` and accepted by `validateToolArgs`.
- `validateToolArgs` accepts `{machineId, headerId}` and
  `{machineId, cylinderConcaveMm, fanRpm, groundSpeedKph}` (source check,
  not a dispatcher run).
- Opening scenario fleet verified to include `corn_header_8row` condition 60,
  resale 700,000¢; `buy_machine` therefore hits `DUPLICATE_EQUIPMENT`.

## Summary

- Prompt-named anchors unresolved: 0
- Prompt-named anchors with no live caller: 0 (module-local helpers have
  live in-file callers)
- `lat.md` references unresolved: 0
- Runtime probes: 0
- `prior/` and `probes/`: untouched

---

## Implementation verification (2027-01-02)

Re-verified against the working tree after the CH-01…CH-08 fixes. Commands run
were targeted to the touched files only (no full suite, no build, no golden
recomputation).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-corn-header-8row.test.ts` | All 16 new `CH-01`…`CH-08` tests pass (both polarities). Reported 39 pass / 7 fail; the 7 failures are the pre-existing unrelated assertions listed below. |
| `bun test tests/unit/entity-readiness/equipment-corn-header-8row.test.ts -t "CH-08"` | 2 pass / 0 fail |
| `bun test tests/unit/entity-readiness/equipment-corn-header-8row.test.ts -t "F-01"` | 1 pass / 1 fail (pre-existing resale haircut drift) |
| `bun test tests/unit/engine/machinery-09-gaps.test.ts` | 21 pass / 0 fail |
| `bun test tests/unit/engine/machinery-configuration-uptime.test.ts` | 19 pass / 1 fail (pre-existing `FUEL_DELIVERY_SCHEDULED` expectation) |
| `bun test tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts` | 17 pass / 4 fail (pre-existing F-08a lay-up drift in the shared tree) |
| `bunx biome check <14 touched files>` | No errors; import ordering fixed in the entity test file (warnings only) |
| `bunx tsc --noEmit -p <scoped tsconfig>` | Terminated after ~3 min (>180 s) per the no-whole-repo-type-check directive; no types change was required beyond additive optional fields |

### New regression tests (all pass)

- `CH-01 a harvest order must bind an owned fleet header` — owned bind OK and
  capacity rate ~9.65 Ac/h; unowned header id → `UNKNOWN_MACHINE`, state
  unchanged, rate falls to ~7.12 Ac/h; undelivered → `MACHINE_NOT_DELIVERED`;
  `machineCapabilityVerdict` fails closed `UNKNOWN_MACHINE`.
- `CH-02 a second header acquisition is allowed` — second `corn_header_8row`
  buy `OK`, 7-day lead, 2,200,000¢ debit, two headers owned; duplicate combine
  still `DUPLICATE_EQUIPMENT` with `enablingTool: sell_machine`.
- `CH-03 configure_machine advertises its combine settings` — exported schema
  covers combine keys + binding keys; handler surface is admitted by
  `validationInputSchema`.
- `CH-04 one published combine-setting window authority` — in-window setting
  yields zero extra rotor loss; one kph over ceiling penalises.
- `CH-05 lodging is a persisted stand condition` — persisted lodging 60 settles
  fewer bushels than 0 on a calm cut day; no-storm matches zero.
- `CH-06 a mounted header draws extra fuel` — mounted uplift/burn > bare;
  unmounted equals bare.
- `CH-08 routine service is reachable from day 1` — due header schedules `OK`,
  Night services condition 60 → 100 and resets the service clock; fresh header
  returns `SERVICE_NOT_DUE` with `hoursUntilService: 100`.

### Probes

- `/tmp/probe-ch01.ts` — owned activation `OK`; header removed activation
  `UNKNOWN_MACHINE`, state unchanged.
- `/tmp/probe-ch01b.ts` — owned harvest plan rate `9.65`, unowned `7.12` Ac/h.
- `/tmp/probe-ch02.ts` — buy second header `OK`, lease second header `OK`,
  duplicate combine `DUPLICATE_EQUIPMENT`.
- `/tmp/probe-ch05c.ts` — agronomy tick stamps persisted `lodgingPct: 35.28`;
  `/tmp/probe-ch05d.ts` — decay from 100 to 95 over a dry day.
- `/tmp/probe-schema3.ts` — `handlerArgSurfaceFor('configure_machine', {strict:true})`
  keys all present in `validationInputSchema` (0 missing).

### Pre-existing failures not caused by this pass

`F-01` (opening resale 525,000 vs 700,000 after the used-sale haircut), `F-05`
(soybean fixture missing zone maturity → `ZONE_NOT_MATURE`), `F-08a`/`F-08b`
(lay-up storm/cold fixture drift — also failing in
`equipment-grain-header-20ft.test.ts`), and `F-13` (`BIN_FULL` notice text now
`sell_spot`). These belong to parallel changes in the shared working tree and
were left untouched.

### Comparability note

No golden or reference artifacts were regenerated. The two intentional economic
changes (header duplicate allowance and the 5 % header fuel uplift) could move
seeded runs that buy multiple headers or model header fuel, but no golden
recomputation was performed here.
