# Stage 09 - Harvest execution and quality grading

**Stage question.** Does a real soybean harvest need a compatible header on a calibrated combine with concave/fan/ground-speed settings inside `COMBINE_SETTING_WINDOWS`, price shatter and cracked-seed dockage through `checkMachineConfigure`, `headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome` and `rockIngestionOutcome`, persist integer bushels, 60 lb/bu, the 18% severe gate, grade and dockage on the lot, reconcile nutrient export (including the N-credit entry), roll back a rejected pass instead of minting a lot, and bound the lot at 70 bu/ac?

**Path reality.** The whole-field completion path runs all of it. Zone harvest runs a reduced path with callerless defaults.

**Verdict: Partially functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field` exposes header, combine settings, frost override, traffic override, `use: forage`. |
| Reachable | Pass | source-verified | Mature stand + trafficable field or override. |
| Executed | Partial | source-verified | Whole-field: full settlement. Zoned: `harvestZone` only. |
| Effective | Partial | source-verified | Ceiling is not a hard bound; zone lots skip moisture/grade/shatter/nutrients. |
| Observable & recoverable | Partial | source-verified | Combine-settings notice and settlement-failure notice exist; a completed-but-unsettled order has no retry. |
| Settled & durable | Pass | source-verified | Lot is appended once; invariants run at the end of the tick. |
| Repeatable & economical | Partial | source-verified | Zone lot id collides across seasons (stage 13). |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Header must cover the crop or be explicitly acknowledged | `src/farmbench/tools/registry-work-order-harvest.ts:403-443`; `src/farmbench/engine/machinery.ts:967-...` (`headerCoversCrop`) | source-verified | Confirmed |
| Wrong header is priced at settlement | `src/farmbench/engine/harvest.ts:454-...` (`headerMismatchOutcome`), applied in `harvestToInventory` at `:842-849` | source-verified | Confirmed |
| Combine setting windows | `src/farmbench/engine/machinery.ts:1615-...` (`COMBINE_SETTING_WINDOWS`), `:832` (`checkMachineConfigure`), `:1665` (`crackedGrainDockPct`) | source-verified | Confirmed |
| Settings become rotor loss, cracked grain and dockage | `src/farmbench/engine/harvest.ts:355-...` (`combineLossFromSettings`); consumed at `src/farmbench/engine/crop-completion-harvest.ts:833` | source-verified | Confirmed |
| Night re-applies combine loss once | `src/farmbench/engine/machinery-system.ts:669`, `:1449-1514` (`applyCombineLoss`, `hasCombineLossApplied` stamp) | source-verified | Confirmed |
| Rock ingestion damages the machine and sets downtime | `harvest.ts:517-...` (`rockIngestionOutcome`); `crop-completion-harvest.ts:1421-1424` | source-verified | Confirmed |
| Integer bushels | `harvest.ts:846-852` (`Math.round` and safe-integer guard) | source-verified | Confirmed |
| Grade from moisture and test weight | `crop-completion-harvest.ts:1337-1355` (`harvestGradeForCrop`), `harvest.ts:275-297` (`harvestGrade`) | source-verified | Confirmed |
| Test weight band | `src/farmbench/engine/crop-quality.ts:2698-2739` (`grainTestWeightBand`); stored at `crop-completion-harvest.ts:1274-1279` | source-verified | Soybean derived value spans 58-64 lb/bu around the 60 lb/bu profile (quality 0..1), so a perfect lot stores 64, above the catalog 60 |
| Nutrient export settled and bounded by the pool | `src/farmbench/engine/crop-nutrients.ts:331-390`; called at `crop-completion-harvest.ts:609-615` | source-verified | Confirmed |
| Legume N credit entry | `crop-completion-harvest.ts:621-641` | source-verified | Confirmed on whole-field path |
| 18% severe gate | `src/farmbench/engine/elevator.ts:391-414` (`elevatorMoistureDisposition`), `:456-514` (`assertLotSaleable`) at every sale outlet; harvest itself does **not** refuse a wetter lot | source-verified | Gate is at sale, not at harvest |
| Settlement dispatch and failure capture | `src/farmbench/engine/crop-completion.ts:1663-1769` (`applyCropWorkOrderCompletion`); `src/farmbench/engine/scheduler/index.ts:2495-2510` catches errors into `failCropSettlement` (`:138-171`) | source-verified | No lot is minted on a thrown settlement |
| A completed-but-unsettled order keeps status complete with `settlementFailedReason` | `scheduler/index.ts:149-156` | source-verified | No automatic retry; the stand remains, so a second order can be booked |
| Potential yield is not clamped to the catalog ceiling | `src/farmbench/engine/yield.ts:11-26` (`yieldPotential`); multipliers at `src/farmbench/engine/crop-completion.ts:1035-1056` (seedbed up to 1.08, establishment bonus up to 1.05) | source-verified | **Gap:** 70 bu/ac is a base, not a bound |
| Zone harvest lot creation | `src/farmbench/engine/crop-zones.ts:1071-1161` (`harvestZone`) | source-verified | Uses 0.97 efficiency, no moisture, no shatter, no nutrients, no credit |

## End-to-end trace

- **Public tool:** `harvest_field` (`src/farmbench/tools/registry/field-work.ts:628`), plus `configure_machine` for headers/settings.
- **Schema / registration / availability:** registry entry with header/settings args; no hidden state.
- **Handler:** `createHarvestWorkOrder` (`registry-work-order-harvest.ts:235`) validates stand, window, header, frost, trafficability and builds a `harvest_crop` effect.
- **Engine mutation:** the scheduler completes the order and calls `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` (`crop-completion-harvest.ts:357`), which computes moisture, loss, shatter, grade, value, wet clock, residue, history, ledger and inventory.
- **Scheduler / Night:** machine binding and progress in `scheduler/index.ts`; combine loss re-check in `machinery-system.ts`.
- **Observation:** `COMBINE_SETTINGS_LOSS` notice (`crop-completion-harvest.ts:1595-1610`); `CROP_SETTLEMENT_FAILED` notice (`scheduler/index.ts:157-169`).
- **Ledger / NAV:** harvest posts stone/rock repairs and (for straw) a straw lot; the grain lot enters inventory and NAV.
- **Invariants:** `assertStateInvariants` (`state/invariants.ts:117`) after every tick validates lot ids, units, wet clocks and values.

## Source-verified specifics

- Header mismatch is not silent: it requires `mismatchOverride` at booking, then charges 18% field loss plus 5% dockage at the lot (`harvest.ts:454-...`, `HEADER_MISMATCH_LOSS_PCT`).
- Combine settings do reach cash: `combineLossFromSettings` computes `dockageCentsPerBu`, which is subtracted from `valueCentsPerUnit` (`crop-completion-harvest.ts:1356-1360`) and stored in the harvest report.
- A wet lot above 18% can be harvested and then refused at every sale outlet; the recovery is `manage_storage action=dry_batch` (`elevator.ts:507-513`).
- The 70 bu/ac ceiling is the base of `yieldPotential`, then multiplied by up to 1.08 (prepared seedbed) x 1.05 (mulch/roll) x 1.03 (precision meter) x variety factor; no `Math.min(catalogMaxYield, ...)` exists on the result.

## Gaps

- **Medium (SBA-05):** the 70 bu/ac ceiling does not bound the lot; realized yields above 70 are reachable with best-practice bonuses.
- **High (SBA-01):** zone harvest bypasses combine settings, moisture, grade bands, nutrient settlement and the N credit.
- **Low (SBA-11):** realized soybean test weight can exceed the catalog 60 lb/bu band (up to 64).
- **Low:** a settlement failure leaves the order `complete` with a reason and no retry; the agent must re-book and pay a second machine pass.
