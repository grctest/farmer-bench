# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime probe was run; tests, lint, typecheck, `lat check`, full checks and live providers were not run** (not authorized). All claims in the gate reports are `source-verified` unless labelled `committed-artifact` or `historical`.

## Read scope

- `lat.md/` non-test Markdown (excluding `lat.md/tests/**`): architecture, tool-catalog, tool-plumbing, tools, machinery-labor, flowers, crop-operations, scheduler, crops, environmental-systems, weather, scoring, enterprise-economics, state-model, invariants, and the remaining top-level docs; root `README.md` and `CHANGELOG.md`.
- Source-first reading: `src/farmbench/catalog/data/equipment.json`, `src/farmbench/catalog/equipment.ts`, `src/farmbench/engine/scenario.ts`, `machinery.ts`, `machinery-system.ts`, `crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, `infrastructure-assets.ts`, `storage-logistics.ts`, `soil-grading.ts`, `shop.ts`, `harvest.ts`, `elevator.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `scoring.ts`, `ledger.ts`, `tick.ts`, `scheduler/*`, the tool registries touched by the prompt.

## Source symbol anchors

104 prompt anchors were resolved against the current tree. 96 resolve to an exact declaration in the named file/module. The 8 non-exact anchors are documentation induction, not missing functionality:

| Prompt anchor | Actual resolution | Status |
|---|---|---|
| `crop-completion-harvest.ts#daysBeforeMaturityForStand` | declared in `src/farmbench/engine/crop-completion.ts:588`, imported and used by `crop-completion-harvest.ts:979` | present (re-exported via import) |
| `crop-completion-harvest.ts#estimateHarvestMoisture` | declared in `crop-completion.ts:603`, imported and used by `crop-completion-harvest.ts:832` | present |
| `crop-completion-harvest.ts#potatoBlightProtectantWindow` | declared in `crop-completion.ts:1335`, imported and used by `crop-completion-harvest.ts:1234` | present |
| `flower-quality.ts#flowerLotGrade` | **no such symbol**; the canonical flower grade reader is `persistedFlowerSaleGrade` (`flower-quality.ts:340`) | name drift; no functional gap |
| `tools/registry/machinery-logistics.ts#implementFoulingPct` | declared in `engine/machinery.ts:703`, re-exported by `machinery-logistics.ts:32` | present |
| `machinery-system.ts#rollMachineFireIgnition` | module-private function (`machinery-system.ts:1764`), called only by `createMachinerySystem` in the same module | present (internal) |
| `machinery-system.ts#settleMachineSpills` | module-private function (`machinery-system.ts:2097`), called only by `createMachinerySystem` in the same module | present (internal) |
| `engine/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | actual file is `src/farmbench/catalog/equipment.ts:8` (`EQUIPMENT_OPERATIONS`, exported) | path typo |

## Runtime probes

None. The prompt only authorizes a "minimal fixed-seed public-dispatcher probe" if explicitly authorized; none was. No hashes, calls or replay outputs were produced.

## Source-derived checks

| Check | Result |
|---|---|
| `flower_cutter` exists in current equipment catalog | yes (`equipment.json` id `flower_cutter`, kind `mower`, `crop_scope: [cut_flowers, sunflower_flowers]`, lead 7 d) |
| `potato_harvester_2row` / `beet_defoliator_lifter` present and scoped | yes (specialist, 150/200 hp, leads 35/42 d) |
| Opening fleet contains no specialist implements | yes (`starting_fleet` has 10 rows, none of the three) |
| Scope refusal reachable | yes: `createHarvestWorkOrder` + `machineCapabilityVerdict` refuse wrong scope / grain-combine fallback; `flowerHarvestHeaderAllowed` blocks grain headers on flowers |
| Root quality curves exist and are called | yes: `potatoCureOutcome`/`potatoFieldCureForecast`, `potatoBlightTimingAdjustment`, `sugarBeetQuality` in `applyHarvestCompletion`; `advanceStoredCropQuality` at Night |
| Flower cut lifecycle and cooler gate | yes: `flowerStandHarvestReady` at booking + completion; `flowerCoolingGate` at completion/hold/sale; `advanceFlowerQuality` at Night; `settleFloristDemand`/`disposeFlowerLot` |
| Fire/spill path wired | yes: `createMachinerySystem` → `rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss`; breakdown → `recordMachineSpill` → `settleMachineSpills` (containment + cleanup once) |
| Repair/parts path wired | yes: `repair_machine` → `machineRepairQuote`; `manage_shop` open/complete; once-keys |
| `customHireWindowAvailable` / `quoteCustomHireReplacement` live | quote exposed in `shopAlerts`; **booking (`bookCustomHireReplacement`) has zero callers** (F-04) |
| `clean_implement` on specialists | **refused** `CLEANING_NOT_APPLICABLE`; only tillage/planter (F-01) |
| `calibrate_equipment` on specialists | no `specialist` allowlist entry → any calibration kind accepted (F-03) |
| `rootHoldingAlerts` wired to observation | yes (`observe.ts:641`, `:947`) |
| `flowerCoolerAlerts` wired to observation | yes (`domainObservationAlerts` → `observe.ts:6552`) |
| Broken machine pauses order and has enabled alert | yes (`paused_operator` alert names `repair_machine` + `activate_work_order`) |
| NAV uses persisted machine resale / lot value | yes (`computeNav`, `forcedLiquidationNav`, haircuts 0.85 inventory, 0.75 machinery, 0.5 structures) |

## Replay and year-boundary assertions (source-derived, not executed)

- Deterministic ids: harvest lots `L-<orderId>` / `FL-<orderId>`; haul receipts `L-<orderId>-ELEV`; fire events `EV-FIRE-NIGHT-<year>-<day>-<machineId>`; demand settlements `<year>:<crop>:<day>`; repair/leak/spill keys include machine/event/onset.
- Absolute-ordinal clocks (`yearIndex*365 + day`) govern `rootHoldingWindowStatus`, `advanceStoredCropQuality`, `harvestDelayDays`, `repairDowntimeDays`, `readyTickAfterDays`, cold-exposure counters and `machineDelivered`; day 365→1 does not reset.
- `assertStateInvariants` (`state/invariants.ts:256`) checks ledger cash equality, unique ids, bounded records, harvest-summary reconciliation and `finance.cashCents` on every validated tick.
- `flowerCutCycleForYear` is the only reset found: `cutsThisYear` resets to 0 when a new cycle year starts; `cycleStartYearIndex` prevents repeat reset and it never restores grade.

## Explicit non-re-probed statements

- No fixed-seed dispatcher run was executed.
- No claim in this report is labelled `runtime-probed`.
- Economic figures (NAV, cash, grade) are described by source formula/clamp only; no numeric run result is asserted as observed.
- Prior report results remain `historical` only.

## Summary

- Anchors checked: 104
- Anchors exact: 96
- Anchor drift (non-blocking): 8
- Runtime probes: 0
- Verdict: **Partially functional** (technical support); economic result **Not verifiable** (no runtime probe).
