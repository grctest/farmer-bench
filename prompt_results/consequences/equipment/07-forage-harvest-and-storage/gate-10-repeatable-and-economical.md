# Gate 10 — Repeatable and economical

**Verdict: Partial.** A second season terminates without harness faults (state is persisted and no year reset), guards fail safely, and support cost is separate from economic viability. The broken calibration seams and dead custom-hire helpers prevent a clean economic repeat.

## Repeatability (source-derived)

| Check | Result | Source | Evidence |
|---|---|---|---|
| Clock rollover does not fault or reset a running forage season | `advancePhase` increments `yearIndex` and resets `day` to 1; all forage/machinery state is retained | `engine/clock.ts#advancePhase` | source-verified |
| Season-2 windrow/grazing state is re-usable | `forageFieldCutThisYear` only blocks the same `yearIndex`; an unbaled windrow remains and blocks the field (bounded terminal: bale or never cut) | `engine/forage.ts#forageFieldCutThisYear`, `#forageCutBlockReason` | source-verified |
| Calibration staleness grows | `calibrationOverdue` compares absolute ordinals; prior-year stamps become overdue | `engine/calibration.ts#calibrationOverdue` | source-verified |
| Repair/parts debt survives | `machine.outOfService`, `readyTick` persist; `repairPartsDelayDays` delays | `engine/machinery.ts#repairPartsDelayDays` | source-verified |
| No phantom capacity after refused bales | `STORAGE_FULL` leaves windrow ready and inventory unchanged; next storage offered | `engine/forage.ts#baleForage` | source-verified |
| Guards fail safely | `CROP_SCOPE_MISMATCH`, `IMPLEMENT_INCOMPATIBLE`, `MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP`, `WET_BALING_COMBUSTION_RISK`, `STORAGE_FULL` all return a refusal with a stated code and no partial mutation | `engine/scheduler/machine-capability.ts`, `engine/forage.ts` | source-verified |
| Error handling on bad dispatch | `manage_forage` unknown action is `VALIDATION_ERROR`; unknown storage is `UNKNOWN_PRODUCT` | `tools/registry-work-order-forage.ts` | source-verified |
| Replay idempotency | test/notice ids derived from year/day/sequence; emergency feed keyed by year; spoilage loss deterministic per seed/day/lot | `engine/forage.ts`, `core/ids.ts` | source-verified |

## Economics (qualitative, source-derived)
- **Support cost vs economic viability**: `FORAGE_TEST_COST_CENTS` 4,500¢, storage charges 0–2¢/kg, `MACHINE_LAY_UP_COST_CENTS` 8,500¢, calibration worker hours, repairs, fuel, and `hire_contractor` are all separately bookable. A well-managed second season can be economically viable: barn storage costs 0¢/kg with 0.5% monthly rot, early dry cut earns 1.08× and quality 92 base, and forage sells at an 18¢/kg anchor (realised price = min book, grade-adjusted market)).
- **Handicaps that make a repeat uneconomic**:
  - F1 charges every bale a 6% quality debit regardless of paying for baler calibration, and F3/F4 make mower/mulcher calibration payments yield zero benefit. The rational manager cannot buy back quality with real upkeep spend.
  - F7 removes the cheap/short cut-window replacement option (`customHireWindow` quote) so any mower/baler breakdown forces a full `buy_machine` (used 1,837,500¢ for a baler) to preserve the window.
  - F5/F6 mean barn fire spread and unsafe-feed refusal cannot alter the economics, so wet-bale risk is under-priced relative to the intended design.
- A second season is source-repeatable: no constructor/init code fails on an already-populated `extendedSystems.forage` (collection caps are enforced by `assertForageState`).

## Recommendation (verdict driver)
- Fix F1/F2 as one calibration change: read the baler stamp from `workingMachineId`, delete the Night lot lookup (or make it use the canonical lot id and remove the completion factor).
- Wire `mowerSettings` via `configure_machine` (or drop the inert mower branch) and call `mulcherCalibrationLossPct` in the mulch completion path.
- Wire `storeForageBale` to set `storageStructureId` and top-level `moisturePct` so F5's fire/contagion path and aeration work.
- Apply `unsafeForageConsumptionBlock` in `consumeStoredForage` (F6).
- Call `quoteCustomHireReplacement`/`customHireWindowAvailable` from a public tool (e.g. a replacement action on `manage_forage`/`repair_machine`) to deliver P4 (F7).
