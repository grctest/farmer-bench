# 5. Alternatives

**Stage verdict: functional (source-verified).** Both non-chemical levers are live and settled: `release_beneficials` purchases a bounded, crop-matched, target-guild suppression record that settlement consumes (and broad-spectrum insecticide wipes); `start_work_order operation=weed tool=weeder|hoe` → activation → completion reduces the real `weedSeedbank` and bills a per-acre pass plus machine fuel/wear.

## Scope

`release_beneficials`, `start_work_order operation=weed tool=weeder|hoe` + activation; target matching, persistence/expiry, spray disruption, crop/tool eligibility, labour/fuel/wear, real seedbank effects.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `release_beneficials` (`field-work.ts:1876`, order 24.6, phase `M/A/E`); `start_work_order` (`scheduler.ts:347`, order 10, phase `M/A/E`) accepts `operation` + `tool`/`implementId`; `activate_work_order` order 12. | source-verified |
| Reachable | Beneficial: field exists, crop stand present (`NO_ACTIVE_CROP`), `beneficialTargetsCrop` (`INCOMPATIBLE_BENEFICIAL`), active cap 6 (`RECORD_CAP_EXCEEDED`), same beneficial same day (`DUPLICATE_RELEASE`), cash (`INSUFFICIENT_FUNDS`), optional `beneficial:<id>` lot (`INSUFFICIENT_INVENTORY`). Weed: row crop, seedbank ≥ `MIN_WEED_SEEDBANK_FOR_PASS` (0.1), canopy not closed, weed stage not `large`, owned tool maps through `resolveOperationSeams` else `VALIDATION_ERROR` + `ownedImplements` + `enablingTool: get_machinery_status`. | source-verified |
| Executed | `releaseBeneficials` debits `crop_protection`/`cash`, consumes at most one input lot, appends a `BeneficialRelease` with `untilDay` clipped to 365; `createOperationWorkOrder('weed', …)` creates the order, `activateOperationWorkOrder` gates, scheduler advances, `applyFieldOperationCompletion`/weed branch mutates seedbank. | source-verified |
| Effective | `beneficialFieldFactor`/`cropRelevantBeneficialSuppression` scale `fieldPestQuality` and are passed by `createAgronomySystem`; `MIN_SUPPRESSION = 0.4` floors the factor. Broad-spectrum insecticide strips active releases in `applySprayWorkOrder`. Mechanical weed calls `mechanicalSeedbankAfter(seedbank, efficacy, false)`. | source-verified |
| Observable | `activeBeneficialReleaseView` publishes ids, targets, days remaining, suppression, provenance, enabling tool; `scout_field` returns `beneficialReleases` and `weedLadder`; `get_field_status` publishes `beneficialCap`/`beneficialEligibility`; weed activation refusals are coded (`WEED_PRESSURE_BELOW_THRESHOLD`, `WEED_TOO_LARGE_FOR_MECHANICAL`, `CANOPY_CLOSED`). | source-verified |
| Settled | `weedCompletionCharges` computes `weedPassChargeCents(tool, acres)` (weeder 800¢/ac, hoe 1,400¢/ac, herbicide 2,800¢/ac) — posted via `settleAgronomyCharges` with an order-tag dedupe. Fuel/wear come from the normal work-order machine physics. | source-verified |

## Trace

- **Beneficial release.** `engine/beneficials.ts#releaseBeneficials` → cost `max(1, round(acres × profile.costCentsPerAcre))` → `postLedgerEntry(crop_protection debit, cash credit)` → `uniqueBeneficialReleaseId` → `isActiveBeneficialRelease` window (`releasedYearIndex === year && releasedDay ≤ day ≤ untilDay`). `BENEFICIAL_PROFILES`: lady_beetle 1,800¢/ac → `soybean_aphid`; lacewing 2,200 → `soybean_aphid`+`corn_rootworm`; parasitic_wasp 2,600 → `corn_rootworm`; predatory_mite 2,000 → `two_spotted_spider_mite`. Expiry is calendar-window and same-year, so winter-killed records free the cap. Duplicate same-day guarded twice (tool `beneficialReleasedToday` and engine). Spray disruption: `crop-operations.ts` filters active releases when `productId` starts with `insecticide-`.
- **Mechanical weed.** `start_work_order` `operation: 'weed'` → `resolveOperationSeams` maps `tool`/`implementId` to an owned machine (hoe vs weeder by equipment id). `activateOperationWorkOrder` enforces `isRowCrop`, seedbank ≥0.1, canopy, weed stage via `weedStageFromSeedbank`. Completion: `weedToolDecision` + `weedPassTimingOutcome`; allowed pass → `mechanicalSeedbankAfter(..., efficacy, false)`; disallowed → seedbank increase + `sprayDamage`. `weedResistanceForOrder` stamps `field.weedResistance` and `fieldMoaResistance` also applies `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` per completed weed pass to every mode.
- **Scheduler / Night.** Weed work order runs through the scheduler and machine physics; beneficial release is synchronous (no work order), settlement in `createAgronomySystem`'s `weedCompletionCharges`.
- **Persistence / invariants.** `field.beneficials` (cap checked against active records); `field.weedSeedbank` bounded 0..1; `field.weedResistance` validated in `invariants.ts`.
- **Observation / alerts.** `get_field_status` and `scout_field` publish release/cap; observation includes `beneficials` catalog and `weedManagementAlerts`.
- **Ledger / NAV.** Beneficial: cash out, crop_protection cost; no inventory asset except the optional consumed lot. Weed: `crop_protection` cost in `settleAgronomyCharges`; fuel/wear charged by machinery tick. Both reduce NAV through expense/asset consumption — no double charge because of the order-tag dedupe.
- **Exact symbols.** `beneficials.ts#releaseBeneficials`, `beneficials.ts#beneficialSuppression`, `beneficials.ts#beneficialFieldFactor`, `beneficials.ts#MIN_SUPPRESSION`, `registry-work-orders.ts#createOperationWorkOrder`, `registry-work-order-activation.ts#activateOperationWorkOrder`, `agronomy.ts#weedCompletionCharges`, `agronomy.ts#fieldPestQuality`, `application-constraints.ts#weedToolForOrder`, `crop-operations.ts` weed branch.

## Notes

- A release is not required to have current pressure for the targeted guild; `beneficialTargetsCrop` only checks the crop's published profile set. A release against an unpressured guild still charges full cost — an agent decision, not a defect.
- `weedToolForOrder` falls back to `weeder` when no bound/configured implement matches; only an explicit unowned `tool` is refused. Low friction, noted rather than ranked.
