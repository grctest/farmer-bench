# Stage 2 - What it actually does versus what it only records

**Gate (Executed/Effective):** the hire is more than a ledger line; the synthetic `WO-CONTRACTOR-HARVEST` reaches `applyCropWorkOrderCompletion` only when `cropStand.stage === 'mature'`; the work order binds real crew-days and an actual harvest operation; a non-mature stand is refused rather than silently settled; no path where paying 3,500c-8,750c/acre produces only a notice while the crop stays standing.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Immediate hire refuses a non-mature stand | `operation === 'harvest' && (field.cropStand === undefined || stage !== 'mature')` returns `CROP_NOT_MATURE` with `enablingTool: 'advance_one_day'` before any cash moves (`hire-contractor.ts:846-860`) | source-verified |
| Immediate hire performs a real harvest | Synthetic order `WO-CONTRACTOR-HARVEST` with `effectData.kind = 'harvest_crop'`, `contractorCombine: true`, optional header/settings, passed to `applyCropWorkOrderCompletion(next, syntheticOrder, crops, next.clock, context?.catalog?.grainHandling, seed)` (`hire-contractor.ts:952-994`; `src/farmbench/engine/crop-completion.ts:1738-1845`; `src/farmbench/engine/crop-completion-harvest.ts:589`) | source-verified |
| Booked harvest is real at Night | `settleDueContractorBookings` builds `WO-CONTRACTOR-<bookingId>` and calls `applyCropWorkOrderCompletion` only when the stand is mature and the crops catalog is supplied (`coop-system.ts:1001-1020`, `:1311-1358`) | source-verified |
| Maturity re-check at completion | `applyHarvestCompletion` throws `harvest ... completed before maturity` when `rawStand.stage !== 'mature'` (`crop-completion-harvest.ts:647-651`) | source-verified |
| Crew-days are real booking records | Booking persists `quantity: crewDays`, `unit: 'crew-days'`, `weekIndex`, `acres`, `ratePerAcreCents` and a locked `amountCents` (`hire-contractor.ts:641-673`); invariant validates them (`invariants-extra.ts:757-778`) | source-verified |
| Recorded-only services are labelled | `RECORDED_ONLY_CONTRACTOR_SERVICES = {baling, hauling, trucking}` (`hire-contractor.ts:68-72`); `effectKind: 'recorded_only'` persisted (`:651`); `nextEnablingTool` published (`:694-699`, `:1288-1294`) | source-verified |
| **Zoned stand is invisible** | Zoned planting always runs when `field.zones.length > 0` (`src/farmbench/tools/registry-work-order-planting.ts:826-839`) and writes stands only onto zones (`src/farmbench/engine/crop-zone-commit.ts:980-990`); `hire_contractor` and Night read only `field.cropStand` (`hire-contractor.ts:846-860`; `coop-system.ts:1002`, `:1316`). The opening field always gets two zones (`src/farmbench/engine/scenario.ts:731-750`; `SPATIAL_DEFAULTS.zonesEnabled = true`, `run-config.ts:82-86`) | source-verified |
| **Perennial harvest is minted then deferred** | `applyHarvestFieldChanges` keeps a perennial stand (stage reset to `planted`, `cropStand-harvest.ts:429-451`); Night then sees `harvested?.cropStand !== undefined` and defers without posting the locked cost (`coop-system.ts:1347-1358`) | source-verified |
| **Constant synthetic id** | The immediate order id is the literal `'WO-CONTRACTOR-HARVEST'` (`hire-contractor.ts:964`), and the lot id is `L-${order.id}` (`crop-completion-harvest.ts:1408`), so two immediate harvests mint the same inventory id, which the dispatcher invariant (`assertUniqueIds`, `src/farmbench/engine/state/invariants.ts:1375-1376`) rejects | source-verified |
| Pay-without-harvest without a crops catalog | When `context?.catalog?.crops` is undefined the harvest branch is skipped (`hire-contractor.ts:871-994`) but the cost ledger, work order and +2 still post (`:1211-1276`); this is prior finding CH-01 | source-verified |

## Trace

- **Tool/schema:** `hire_contractor` with `service: combine_harvest`, `fieldId`, optional `acres`, `startDay`/`bookOnly`, `headerId`, combine settings.
- **Registration/availability predicate:** single machinery entry, M/A/E, external labour allowed.
- **Handler:** `hireContractorToolEntry.invoke`; Night `settleDueContractorBookings`.
- **Engine mutation:** stand cleared and graded lot minted by `applyHarvestCompletion`; soil nutrient export; harvest summary; optional straw lot; ledger.
- **Scheduler/Night caller:** immediate path runs synchronously in the tool; booked path runs in the labor system's Night pass (`labor-system.ts:550-555`).
- **Persisted state/invariants:** `fields[].cropStand`, `inventory[]`, `harvestLog`, `harvestSummaries`, `scheduled[]`, `reputation.counterparties.contractor`; unique-ids and scheduled-item invariants.
- **Observation:** field status and contractor slice; harvest summary via `manage_harvest status`.
- **Ledger/NAV settlement:** `contractor_expense` debit / cash credit (or `structures` for tiling) (`hire-contractor.ts:1211-1226`; `coop-system.ts:1414-1434`); booked cost is a NAV payable before settlement (`scoring.ts:1565-1575`).
- **Exact source symbols:** `applyCropWorkOrderCompletion`, `applyHarvestCompletion`, `applyHarvestFieldChanges`, `contractorBookingFieldEffect`, `deferUnharvestedContractorBooking`, `settleDueContractorBookings`.
- **Evidence class:** source-verified.

## Assessment

Fail on the default opening. For a whole-field `field.cropStand` the immediate hire is a genuine harvest (gated on maturity) and the booked hire is a genuine Night harvest. But on the shipped zoned farm no `field.cropStand` is ever created, so the advertised service can neither cut nor settle: the immediate call returns `CROP_NOT_MATURE` and a booking defers nightly until it forfeits 25% and loses 3 standing. For a perennial stand the opposite happens: the crop is cut and a lot minted, then the booking is treated as unharvested and never charged. Both are core-loop defects (CCH-C1, CCH-C2); see also CCH-H3, CCH-H7 and CCH-M12.
