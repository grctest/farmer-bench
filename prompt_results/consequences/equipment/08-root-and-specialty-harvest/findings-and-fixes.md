# Findings and fixes - root and specialty harvest

Severity scale: Critical (double settlement, state corruption or free value),
High (a premium outlet or required gate can be bypassed), Medium (a required
consequence is missing or misapplied), Low (dead seam, missing hint or
documentation gap). Every finding is source-verified unless tagged otherwise.
No Critical finding was proven: I found no double settlement, no unbalanced
ledger write and no path that mints value for free.

## Resolved since prior audit

Prior reports in this folder are historical. Each prior finding is re-adjudicated
below against current source.

| Prior id | Status | Current evidence |
|---|---|---|
| F-08-01 - beet lifter power-gated behind a 300 hp tractor | **Still open** | `equipment.json` sets `beet_defoliator_lifter.required_power_hp = 200`; opening tractors are 75/150 hp (`starting_fleet`); `row_crop_tractor_300` is 16,000,000c with a 21-day lead. `checkMachineConfigure` (`machinery.ts:849`) and the mount guard (`machine-capability.ts:590-610`) both enforce it. No implementing symbol closes it. |
| F-08-02 - 35/42-day leads cannot relieve an in-season breakdown | **Still open** | New-unit leads remain 35/42 days (`equipment.json`; `equipmentLeadTimeDays`), with `LEAD_TIME_EXCEEDS_HORIZON` (`machinery.ts:970-985`) and window guards; repair parts are a separate 0/2/5-day authority (`repairPartsDelayDays`, `machinery.ts:997`). A cover quote appears on shop jobs and alerts, but the standalone window view has no public tool (see F-08-09). |
| F-08-03 - root frost loss capped per exposure call | **Still open** | `rootFrostExposureLossPct` (`crop-quality.ts:474-480`) still caps one Night at 5%. `applyRootFrostExposure` (`:483-537`) persists `storageLossPct` but haircuts quantity by `1 - lossPct` each Night, so repeated freezes compound with no seasonal cap. |

No prior finding is resolved; none is re-asserted without current evidence.

## Open findings

### F-08-04 - Medium - Sugar-beet lifter breakage check reads the tractor, not the lifter

- **File/symbol:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `lifterScoped` at lines 1278-1281.
- **Caller chain:** `harvest` work order completes -> `applyCropWorkOrderCompletion` (`crop-completion.ts:1738`) -> `applyHarvestCompletion`. `order.machineId` is the power unit (tractor), resolved by `resolveMachineBinding` (`registry-work-order-activation.ts:1231`).
- **Persisted before/after:** `harvestMachine.equipmentId` is e.g. `row_crop_tractor_300`, never `beet_defoliator_lifter`; `lifterScoped` is therefore always false and `lifterBreakagePct = 6` is always applied to a sugar-beet lot. Before: lot quantity `X`; after: `X * 0.94` and a `lifterBreakagePct: 6` harvest report even with the correct lifter bound.
- **Ledger/NAV:** lower lot quantity and value, so lower inventory NAV and sale proceeds; no ledger entry is reversed.
- **Fix:** resolve the bound implement (`harvestMachine.attachmentId ?? harvestMachine.configure?.attachmentId`, or the `effectData` attachment/header id) to its catalog row and test *that* row for `kind === 'specialist'`/`mower` with `sugar_beet` scope, instead of `harvestMachine.equipmentId`.
- **Regressions:**
  - Negative: day 210, `harvest_field` sugar beet with `beet_defoliator_lifter` bound -> expect no `lifterBreakagePct` and full lot quantity.
  - Positive: day 210, sugar beet harvested through a non-beet header/implement (if ever admitted) -> expect the 6% breakage stamp and the reduced lot.

### F-08-05 - Medium - No cleaning or sanitation authority for the three specialist harvest implements

- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry` (`:402`), `CLEANABLE_KINDS` (`:399`), `implementFoulingPct` (`:341`), `foulingFuelUpliftPct` (`:381`), `foulingWearUpliftPct` (`:390`).
- **Caller chain:** `clean_implement` tool -> catalog kind check -> refuses `specialist`/`mower` with `CLEANING_NOT_APPLICABLE`. The fouling uplift helpers have no engine caller (grep of `src/farmbench/engine` returns only the definitions in the tool module).
- **Persisted before/after:** `lastCleanoutDay`/`lastCleanoutYearIndex` can never be stamped for the potato harvester, beet lifter or flower cutter; fouling stays advisory (0.6 default when never cleaned).
- **Ledger/NAV:** no cleaning cost can be posted for these assets; no wear/fuel consequence is settled.
- **Fix:** either extend `CLEANABLE_KINDS` to the harvest specialist/mower kinds (with per-kind cost) or add an explicit documented exclusion; wire `foulingFuelUpliftPct`/`foulingWearUpliftPct` into the wear/fuel settlement that reads the implement.
- **Regressions:**
  - Negative: dirty specialist + `clean_implement` -> today `CLEANING_NOT_APPLICABLE`; after fix `OK` with a 2,500c posting and a `lastCleanoutDay` stamp.
  - Positive: clean specialist -> `implementFoulingPct` near 0 and no uplift in the next harvest's wear/fuel.

### F-08-06 - Low - Potato curing is a stamp, not a process

- **File/symbol:** `potatoCureOutcome` (`crop-quality.ts:139`), consumed by `harvestQualityOverlay` (`:961-997`); `curingDays` consumers are `storage.ts:2943-2945` (clamp default), `observability.ts:319` (readout) and `housing-grazing.ts:282` (sum).
- **Caller chain:** harvest -> overlay stores `curingDays` on the lot -> `store_root_crop` uses it only to default `clampHoldDays`.
- **Persisted before/after:** no field records cure start/end; selling on the lift day and after 14 days of curing settles identically (same storability).
- **Ledger/NAV:** none; cure has no cost or benefit beyond the default.
- **Fix:** either add a persisted cure window with a decay benefit (or a sale-before-cure penalty) or document `curingDays` as advisory metadata and stop calling it a cure.
- **Regressions:**
  - Negative: lift and immediately store -> expect a documented pre-cure penalty or an explicit advisory label.
  - Positive: lift, wait the cure window, store -> expect full storability.

### F-08-07 - Low - `flowerDemandRolloverSnapshot` has no caller

- **File/symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` (`:765`).
- **Caller chain:** none in `src/farmbench` (grep returns only the definition), despite its doc naming a rollover caller.
- **Persisted before/after:** no state change either way.
- **Ledger/NAV:** none.
- **Fix:** call it from the year-boundary check or delete it; if kept, add a test that pins settlement keys across replay.
- **Regressions:**
  - Negative: year rollover with settlements -> snapshot must list the prior keys.
  - Positive: same year/day replay -> identical snapshot.

### F-08-08 - Low - Stored-root frost notice carries no enabling tool

- **File/symbol:** `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` notice (`:508-517`).
- **Caller chain:** agronomy Night (`agronomy.ts:2202-2210`) -> notice appended with code `ROOT_FROST_EXPOSURE` and no `enablingTool`.
- **Persisted before/after:** lot quantity/value reduced; `storageLossPct` raised.
- **Ledger/NAV:** lower inventory NAV.
- **Fix:** add `enablingTool: 'manage_storage'` (protect_clamp) or `sell_spot`, matching `rootHoldingAlerts`.
- **Regressions:**
  - Negative: freeze night on an unprotected clamp -> notice includes the enabling tool and the tool resolves.
  - Positive: protected clamp -> no notice and no loss.

### F-08-09 - Low - Standalone custom-hire window quote view is unreachable

- **File/symbol:** `shop.ts#customHireWindowQuoteView` (`:674`), `scheduler/work-orders.ts#customHireWindowCostCents`/`customHireWindowAvailable` (`:1902`).
- **Caller chain:** `customHireWindowQuoteView` -> `customHireWindowAvailable`; no registered tool calls either (grep of `src/farmbench/tools` returns no match). The underlying `quoteRepairReplacementCover` is still published through `openRepairJob` data (`shop.ts:403-420`) and machinery shop alerts (`shop.ts:539-555`), so the agent can see a cover quote there.
- **Persisted before/after:** the standalone view persists no booking or quote.
- **Ledger/NAV:** no cover cost is settled from this view.
- **Fix:** expose it through the repair/machinery tool with the same args as `quoteCustomHireReplacement`, or delete it and keep the job/alert quote as the single readout.
- **Regressions:**
  - Negative: broken specialist in-window -> the view returns 8,500c/day x cover days and `recordedOnly: true`.
  - Positive: pool exhausted -> the view refuses without minting capacity.

### F-08-10 - High - Failed flower cooler is not applied on the direct florist outlet

- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` (`:554`), `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade` (`:169-200`), `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`:519-574`).
- **Caller chain:** `sell_direct` florist_direct -> `directSaleEffectiveGrade` -> `persistedFlowerSaleGrade` (no failed-cooler check). `settle_florist_demand` -> `settleFloristDemand` does force cull (`:524`).
- **Persisted before/after:** lot held with `storageStructureId` pointing at a failed cooler keeps `grade: florist_a`; `sell_direct` pays the premium, while `settle_florist_demand` treats the same lot as cull and refuses it (`QUALITY_REFUSED`). Same lot, two answers.
- **Ledger/NAV:** premium cash and grade discount bypass; NAV unchanged (lot removed) but cash is overstated relative to the cold-chain truth.
- **Fix:** in `directSaleEffectiveGrade`, resolve `flowerLotHoldingFailed(state, lot)` and return `cull` before reading the persisted grade (the handler has `state`).
- **Regressions:**
  - Negative: fail the cooler (`condition <= STRUCTURE_FAILED_CONDITION_PCT`), `sell_direct` florist_direct -> expect cull pricing or refusal, never florist_a.
  - Positive: serviceable cooler -> florist_a still pays.

### F-08-11 - Medium - Potato outlet-grade matrix is advisory only

- **File/symbol:** `POTATO_GRADE_OUTLET_ROWS` (`crop-quality.ts:2413`), `potatoOutletGradeDecision` (`:2422`), `cropQualitySaleOverlay` (`:2453`); only consumer `observe-views.ts:1317`. `cropQualityRefusal` (`crop-quality.ts:2309`) has no potato row.
- **Caller chain:** sale paths -> `settledLotPriceCents` -> `cropQualityRefusal`; the potato matrix never runs.
- **Persisted before/after:** a `sample`-grade potato lot can settle at processor/food_hub/direct_csa instead of being refused.
- **Ledger/NAV:** cash paid for a lot the published matrix says should be refused.
- **Fix:** make the outlet decision part of the potato sale gate (pass the outlet id into `cropQualityRefusal` or a sale-path pre-check), or delete the matrix if it is intentionally advisory.
- **Regressions:**
  - Negative: `sample`-grade potato at processor -> refusal with the matrix reason.
  - Positive: `US No. 1` at processor -> pays.

### F-08-12 - Low - Donation accepts ornamental cull lots without the bushel gate

- **File/symbol:** `food-safety.ts#sharedOutletLotBlock` (`:980-1002`), `BUSHEL_SETTLING_OUTLETS` (`:961-965`), `community.ts#donationOutletDecision` (`:278`).
- **Caller chain:** `donate` -> `resolveDonationLot` -> `donationOutletDecision` -> `sharedOutletLotBlock(..., 'donation')`; donation is not in the bushel-settling set.
- **Persisted before/after:** a cull flower lot can be donated (standing points, NAV-neutral) instead of paying 25c/bunch disposal.
- **Ledger/NAV:** avoids the disposal debit; standing is neutralized in NAV (`environmentalQualityBreakdown`).
- **Fix:** enforce the ornamental unit gate for donation of flower lots, or state that donation of ornamentals is intended and remove them from the disposal economics.
- **Regressions:**
  - Negative: donate a cull flower lot -> refusal with `NON_BUSHEL_LOT` and the disposal alternative.
  - Positive: donate a sound grain lot -> accepted with the same standing policy.

### F-08-13 - Medium - Two flower demand authorities: annual cap bypassed by the direct channel

- **File/symbol:** `floristDemandCapBunches`/`flowerDemandHeadroom` (`flower-enterprise.ts:430-468`), `settleFloristDemand` (`:470`), `sell_direct` florist path (`market-channels.ts`).
- **Caller chain:** `settle_florist_demand` is the only consumer of the cap; `sell_direct` uses channel capacity (`directCapacityRemaining`, 2,400 bunches/day) and never reads `flowerDemandHeadroom`.
- **Persisted before/after:** headroom can be 0 while the florist channel still buys (up to its daily capacity).
- **Ledger/NAV:** additional florist revenue beyond the modelled annual demand.
- **Fix:** consume `flowerDemandHeadroom` in the direct florist channel for flower lots, or document the channel as a different buyer and rename the annual model.
- **Regressions:**
  - Negative: settle the annual cap, then `sell_direct` -> expect `CAPACITY_EXCEEDED` or a documented separate buyer.
  - Positive: headroom remaining -> both outlets settle.

### F-08-14 - Low - `operatorQualifiedTiers` is read but never written

- **File/symbol:** `state/types.ts:383` (type), `equipment-acquisition.ts:35` (read).
- **Caller chain:** `machineTierAllowedFor` first checks the array, then falls back to a certified employed worker. No engine or tool writer exists (grep of `src/farmbench/engine` and `src/farmbench/tools`).
- **Persisted before/after:** the array stays absent forever; tier access depends only on hiring + certification.
- **Ledger/NAV:** none.
- **Fix:** write it when a certification passes (or remove the branch).
- **Regressions:**
  - Negative: uncertified farm buys T2 -> `TIER_NOT_QUALIFIED`.
  - Positive: certified worker or written tier -> purchase allowed.

### F-08-15 - Low - `cut_flowers` operation and `flower_cutter` specialty are never exercised

- **File/symbol:** `WORK_ORDER_OPERATIONS` includes `cut_flowers` (`work-orders.ts:94`); `SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'` (`scheduler/index.ts:265`); no tool creates a `cut_flowers` order (grep of `src/farmbench/tools` returns no match).
- **Caller chain:** flower harvest is booked as `harvest` (`createHarvestWorkOrder`), which maps to `machine_operator`, not `flower_cutter`.
- **Persisted before/after:** a hired `machine_operator` can cut flowers; the published `flower_cutter` specialty (min skill 0.6) is not required.
- **Ledger/NAV:** none directly; worker qualification is misaligned.
- **Fix:** create flower harvest as the `cut_flowers` operation (or add a flower branch in `operatorQualifiedForOperation` requiring the cutter specialty), or delete the dead mapping.
- **Regressions:**
  - Negative: flower harvest with a hand lacking the specialty -> refusal.
  - Positive: `flower_cutter`-specialized hand -> binds and settles.

### F-08-16 - Medium - Harvest-only implement purchase is refused after the planting window

- **File/symbol:** `latePlantingWindowVerdict` (`machinery.ts:506-541`), called from `buy_machine` (`:894-901`).
- **Caller chain:** `buy_machine` with `potato_harvester_2row` after the potato final planting day -> `LEAD_TIME_AFTER_PLANTING_WINDOW`, even though the machine is needed at harvest (Aug 15-Oct 15).
- **Persisted before/after:** no machine record or cash change; the only late route is the used listing (lead 0).
- **Ledger/NAV:** no purchase, no capacity, potential missed harvest.
- **Fix:** apply the planting-window guard only to machines that carry a `plant` capability; harvest-capable implements should compare against the harvest window (or skip it when `liftingWindowRefusal` already covers the crop).
- **Regressions:**
  - Negative: day 100 `buy_machine potato_harvester_2row` -> currently refused; after fix allowed with a harvest-window check.
  - Positive: day 10 -> still allowed.

### F-08-17 - Low - `flowerLotGrade` is a dead export

- **File/symbol:** `flower-quality.ts#flowerLotGrade` (`:225`).
- **Caller chain:** none in `src/farmbench`; outlets use `persistedFlowerSaleGrade` (`:235`).
- **Persisted before/after:** none.
- **Ledger/NAV:** none.
- **Fix:** delete it or use it as the single lot-label builder.
- **Regressions:** Negative: a sale path that calls it must still resolve the persisted grade. Positive: dead-code check drops the export.

### F-08-18 - Low - Cold-exposure and fire notices lack an enabling tool

- **File/symbol:** `machinery-system.ts` notices at `:1791-1801` (`MACHINE_FIRE`) and `:2667-2675` (`MACHINE_COLD_EXPOSURE`).
- **Caller chain:** Night machinery pass appends the notices; neither carries `enablingTool`, though the messages name `repair_machine` and lay-up.
- **Persisted before/after:** machine condition/resale written; the notice is the only agent-facing signal.
- **Ledger/NAV:** lower machinery NAV.
- **Fix:** add `enablingTool: 'repair_machine'` (fire) and `enablingTool: 'lay_up_machine'` (cold), after verifying the tool names are registered.
- **Regressions:**
  - Negative: forced fire -> notice resolves its enabling tool.
  - Positive: no fire -> no notice.

## Notes that are not findings

- `sugarBeetGradeForMeasuredQuality` has no external caller but is consumed inside `crop-quality.ts` at harvest (`:349`) and at Night storage regrade (`:1606`), so it is live.
- `potatoCureOutcome` is consumed through `harvestQualityOverlay` and `potatoFieldCureForecast`; it is live even though it has no separate caller.
- `stoneDamageProbability` is live in `postHarvestLedger` (`crop-completion-harvest.ts:499`) where a stone strike posts a repair debit and loses 1-6 condition points; `stoneBruiseRiskPct` is live in the field observation (`observe-views.ts:3472`).
- Root shrink has one Night writer: agronomy Night; market Night explicitly skips root weight units (`market-system.ts:602-611`).
