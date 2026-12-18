# Stage 9 — Interaction with crops, livestock and storage (the harvested lot)

**Stage verdict: Fully functional**

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| Delivered lot carries crop, moisture, grade, header-caused loss | Pass | `harvest.ts#harvestToInventory` 808–939 stamps `productId=cropId`, `moisturePct`, `testWeight`, `grade`, `combineLossApplied`, `mismatch` haircut; `crop-completion-harvest.ts` 1407–1456 mints it | source-verified |
| `applyCombineLoss` / `combineLossFromSettings` debit correct bushels | Pass | `machinery-system.ts#applyCombineLoss` 1498–1598 reduces `quantity`/`valueCents` once; `crop-completion-harvest.ts` 1047–1071 applies `combineQuantityFactor` + dockage; `hasCombineLossApplied` single-writer | source-verified |
| Bin capacity gate | Pass | `engine/storage-logistics.ts#storageCapacityAvailable` 762, called in `crop-completion-harvest.ts#applyHarvestCompletion` 689–719: full bin emits `BIN_FULL`, leaves stand/ledger/inventory untouched and requeues the order | source-verified |
| Wet/unsafe lot gated with `UNSAFE_STORAGE` | Pass | `tools/registry/storage.ts#storageIntakeRuleReadout` 176–242 and intake handlers 780/1282/1960–1986/2531–2640 use `storageCapacityAvailable` + `UNSAFE_STORAGE`; `engine/bin-entry.ts:210` and `infrastructure.ts:577` keep `binEntryAllowed` as a human confined-space gate only (`machinery-labor.md#Fuel and logistics`) | source-verified |
| Wet holding clocks start above safe moisture | Pass | `engine/storage-logistics.ts#advanceWetHoldingClocks` 796; `engine/market-system.ts:528` runs it each Night on `next.inventory`; `drying.ts#grainHandlingCropIdFor` maps corn_early→corn for clock clearing | source-verified |
| **18% soybean mismatch is a real loss, not a notice** | Pass | `harvest.ts#HEADER_MISMATCH_LOSS_PCT = 18` (436), `#HEADER_MISMATCH_DOCKAGE_RATE = 0.05` (439), `#headerMismatchOutcome` 453–467; `harvestToInventory` 839–846 reduces quantity by 18% and value by dockage (905–908); `registry-work-order-harvest.ts:401–438` requires `mismatchOverride=true` to acknowledge, then stamps `headerMismatch: true` (503/918) | source-verified |
| Mismatch applied once, observable, not relabelled | Pass | `headerMismatchOutcome` is called only when `input.headerMismatch === true`; the resulting lot's `productId` remains the harvested crop (`crop.id`) and value is already haircut — relabelling to corn cannot restore bushels/value. `hasCombineLossApplied` prevents a second settings haircut | source-verified |
| Wrong header refused by default | Pass | `headerMismatchAtOrder` 482–497 + `headerCompatibilityForCrop` 1444–1463 + `registry-work-order-harvest.ts` 412–438 refuse an incompatible header unless explicitly acknowledged | source-verified |

## End-to-end trace

1. **Public tool / schema.** `create_harvest_work_order` accepts `headerId`, `mismatchOverride`/`mismatch_override`, crop/zone request and settings; `manage_storage` / `store_grain` expose intake with `UNSAFE_STORAGE`; `sell_grain` prices the persisted lot. **Class:** source-verified.
2. **Registration / availability.** `registry-work-order-harvest.ts` work-order variants; `tools/registry/storage.ts#storageToolEntries`; `tools/registry/machinery-logistics.ts` uses `storageCapacityAvailable` at 687. **Class:** source-verified.
3. **Handler.** Harvest order creation refuses an out-of-scope header absent `mismatchOverride` and acknowledges (stamps `headerMismatch`) otherwise; harvest completion derives lot truth from state (`crop.id`, `field.stoneLoad`, `harvestMachine.combineSettings`, weather-derived lodging, persisted variety/programme). **Class:** source-verified.
4. **Engine mutation.** `harvestToInventory` mints one deterministic lot `L-<order.id>` with integer quantity reduced by mismatch and settings loss; storage intake gates on `storageCapacityAvailable`; `market-system.ts` advances wet clocks nightly. **Class:** source-verified.
5. **Scheduler / Night caller.** `crop-completion-harvest.ts#applyHarvestCompletion` runs at completion; `machinery-system.ts#applyCombineLoss` at 666; `createMarketSystem` Night wet-clock stamp at 528. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts` lot id uniqueness (1375), finite/integer quantity and value (1514–1570), wet-holding clock shape (819–878). **Class:** source-verified.
7. **Observation / alert.** `BIN_FULL` notice names `sell_grain`/`build_structure` (715–718); `COMBINE_SETTINGS_LOSS` notice (machinery-system.ts 1583–1595); `crop:lodging` pre-commit alert (stage 3). **Class:** source-verified.
8. **Ledger / NAV.** Lot `valueCents` flows into inventory NAV (`scoring.ts:771–775`); sale settlement reads persisted grade/quality through `market-sale-paths.ts#settledLotPriceCents` — no caller grade label can restore mismatched loss. **Class:** source-verified.

## Resolved since prior audit

- The prior "enterprise interaction" stage was Fully functional; this re-audit agrees and additionally verifies the explicit `mismatchOverride` acknowledgement path that makes the 18% loss reachable (not merely a warning), which the prompt singled out as the defining case.

## Findings

- No stage-9 finding. CH8-LOSS-INPUT (Medium) affects the provenance of `lodgingPct`/wetness but not the existence of the loss/settlement path; it is recorded at stage 3.

## Verdict rationale

The header's output is gated by bin capacity, moisture and entry safety; the 18% soybean mismatch is debited as integer bushels and dockage on the lot and survives relabelling. All gates pass. Fully functional; no runtime probe performed.

Back to the [pack index](README.md).
