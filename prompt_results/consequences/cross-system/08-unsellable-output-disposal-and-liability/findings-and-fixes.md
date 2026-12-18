# Findings and fixes - unsellable output disposal and liability

Severity order: Critical, High, Medium, Low. Every finding is **source-verified** unless stated otherwise; no finding is runtime-probed. Dynamic ids are source-derived formats.

## Resolved since prior audit

- **Prior F-08-01 (Medium, "capped spill liability never accrues its remainder") - RESOLVED.** Implementing symbol: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`. The uncontained-spill loop now reads `alreadyPostedCents` from the persisted `programsState.funds[src/farmbench/engine/waste-system.ts#wasteLiabilityPostedKey(spillId)]` counter, passes it to `#wasteNightLiabilityAccrualCents`, and writes back `alreadyPosted + accrual`. `#wasteLiabilityStamp` still allows one posting per tick, and the ledger once key `#wasteChargeOnceKey('spill-penalty', '<spill>:<year>:<day>:<phase>')` prevents a double post. The counter is not year-scoped, so the remainder survives rollover. Evidence: source-verified.
- **Prior F-08-02 (Low, "waste charges bypass the pay-or-accrue obligation model") - STILL OPEN.** The current gap is re-recorded as F-08-05 below: `src/farmbench/engine/waste-system.ts#chargeWasteDuty` and the Night spill accrual still post through `src/farmbench/engine/ledger.ts#postLedgerEntry` with a full cash credit.

## F-08-01 - High - Donation and neighbour sale do not consume herd treatment withdrawal

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/community.ts` (`donate` handler) calls `lotConsumptionBlock(lot, state.clock, { seed })` with no `withdrawalActive` option, then `src/farmbench/engine/community.ts#neighbourSaleBlock`. `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` only prices withdrawal when the caller passes `options.withdrawalActive`; `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` forwards it only when supplied.
- **Caller chain**: `donate` -> `resolveDonationLot` (`#donationOutletDecision`) -> `#sharedOutletLotBlock('donation')` -> `#lotConsumptionBlock`; neighbour `manage_community action=sell` -> `#neighbourSaleBlock` -> `#sharedOutletLotBlock('neighbour_sale')`. Neither passes a withdrawal probe.
- **Persisted before/after**: before - inventory lot `<product>:<id>` with `origin.herdId = H`, herd `H.treatments[]` with `startedTick + withdrawalTicks > clock.ticks`; after a successful `donate` - lot quantity reduced, `extendedSystems.foodBank.donations[]` gains `donation-<year>-<day>-<neighbour>-<lotId>`, `donationStandingPoints[neighbour]` rises, neighbour standing/reputation rises. No hold or refusal field is written.
- **Ledger/NAV effect**: the product gift posts no cash; standing rises but `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` subtracts donated points, so NAV is neutral. The harm is that residue-tainted output leaves the farm for human consumption with no deterministic refusal.
- **Exact fix**: in the `donate` product branch and the neighbour sale handler, compute `const sourceHerdIds = lotSourceHerdIds(lot, state.inventory)` and pass `withdrawalActive: matchingWithdrawalActive(state.livestock, lot.productId, state.clock.ticks, sourceHerdIds)` into the `sharedOutletLotBlock` options (both via `lotConsumptionBlock` and `neighbourSaleBlock`), or add a `state`-aware overload of `sharedOutletLotBlock` that performs `lotWithdrawalProbe` itself so no caller can omit it. Return the `WITHDRAWAL_ACTIVE`/`WITHDRAWAL_BLOCKED` code with `enablingTool: 'manage_livestock action:treat'`.
- **Negative regression**: seed a layer herd with an active treatment (`withdrawalTicks > 0`) and a pre-existing eggs lot `<origin.herdId = H>`; call `donate {neighbourId: <food_bank>, product: 'eggs', quantity: 1, actingAs: 'owner'}`. Assert the result code is `WITHDRAWAL_ACTIVE` (or `WITHDRAWAL_BLOCKED`), the inventory lot is unchanged, `foodBank.donations` has no new receipt, standing is unchanged, and the ledger has no `charity` posting.
- **Positive regression**: let the withdrawal expire (`clock.ticks > startedTick + withdrawalTicks`) and call the same `donate`. Assert `OK`, one receipt with the derived id, the lot quantity reduced, and `computeNav` unchanged apart from the removed lot value (standing bucket neutralized).

## F-08-02 - Medium - Pollution-rider cover is applied per spill and never consumed

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` returns `max(0, penalty - riderCapCents)` whenever `riderActive`; `#pollutionRiderFor` reads `{active, capCents}` with no used/remaining field; `src/farmbench/tools/registry/manure.ts#manureToolEntries` (`activate_pollution_rider`, order 19.1) charges `10% * capCents` once and refuses only when already active.
- **Caller chain**: `advanceWasteNightTick` -> `wasteNightLiabilityAccrualCents` -> `pollutionLiabilityCents`; rider is persisted by the tool and read by `src/farmbench/engine/observe.ts`.
- **Persisted before/after**: before - `extendedSystems.pollutionRider` absent; after - `{active: true, capCents: C}` and an `insurance` debit / `cash` credit of `round(C * 0.1)`. No field records consumed cover.
- **Ledger/NAV effect**: one premium buys `C` cents of cover against *every* spill, indefinitely. For `C = 100_000` the premium is 10_000 and each 200-unit spill (100_000 penalty) settles at zero liability; a second spill gets the same full absorption. This is an economic over-cover, not a cash mint, but it removes the intended bounded-liability consequence.
- **Exact fix**: extend the persisted rider to `{active, capCents, usedCents}` (validated in `assertAdvancedSystemsState`), and in `pollutionLiabilityCents` use `remaining = max(0, capCents - usedCents)` and return `max(0, penalty - remaining)`, reporting the absorbed cents so `wasteNightLiabilityAccrualCents` can increment `usedCents` by exactly the posted absorption. Deactivate or reset cover at the crop-year boundary if the policy is annual.
- **Negative regression**: activate `capCents: 100_000`, record two 200-unit spills; assert the first Night posts 0 liability and `usedCents` becomes 100_000, and the second spill posts the full 500/unit liability (50_000/Night capped), never another free 100_000.
- **Positive regression**: activate the rider and record one 100-unit spill (50_000 penalty); assert liability 0, `usedCents` 50_000, premium 10_000 posted once, and a second `activate_pollution_rider` returns `ALREADY_ACTIVE` with no second premium.

## F-08-03 - Medium - Waste-inspection standing hit is computed and displayed but never applied

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` returns `standingHit: wasteStandingHit(missed.length)`; `#advanceWasteNightTick` prints it in the `WASTE_INSPECTION` notice message and never writes standing or reputation. Compare `src/farmbench/engine/community.ts#recordNeighbourComplaint`, the real standing writer.
- **Caller chain**: Night -> `covenantsNight` -> `advanceWasteNightTick` -> `wasteInspectionOutcome` -> notice only.
- **Persisted before/after**: before - neighbour standing `S`; after - `S` unchanged, only a notice appended. The notice text claims a standing hit.
- **Ledger/NAV effect**: none; the standing consequence documented by the notice is absent from NAV and market terms.
- **Exact fix**: in `advanceWasteNightTick`, when `outcome.standingHit > 0`, call `recordNeighbourComplaint(next, nearestSensitiveNeighbour(next)?.id ?? first neighbour id, clock)` (or a new bounded `applyWasteStandingHit` that docks exactly `outcome.standingHit` through `adjustNeighbourStanding` + `recordCommunityReputation`) once per inspection stamp, and keep the notice text derived from the applied number.
- **Negative regression**: record a spill and an overdue carcass, force the seeded sample to include both (`seed: 'waste-night:<year>:<day>'` with the recorded day), run the Night; assert neighbour standing dropped by exactly `wasteStandingHit(2) = 10` (clamped at 0) and `computeNav().environmentalQuality` moved by the standing delta, with one `WASTE_INSPECTION` notice.
- **Positive regression**: run the same Night with no missed duties; assert standing unchanged and no fine.

## F-08-04 - Medium - Notice-to-comply fine chain is unreachable and nine duty kinds are unchargeable

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` searches `next.notices` for `code === 'NOTICE_TO_COMPLY'`; no source file creates such a notice (repository-wide symbol search: only the reader and exported helpers `#noticeToComplyDeadline`, `#noticeToComplyPassed`, `#noticeFineCents`). The same pass builds `missedDuties` only from `spill_cleanup` and `dead_stock`, so the other nine `WASTE_DUTY_KINDS` can never be charged by the inspection.
- **Caller chain**: Night -> `covenantsNight` -> `advanceWasteNightTick` -> notice lookup (always undefined) and `missedDuties` (max two kinds).
- **Persisted before/after**: before - no `NOTICE_TO_COMPLY` notice; after - no fine marker, no `NOTICE_FINE` notice, no ledger posting, ever.
- **Ledger/NAV effect**: the published 500/day notice fine is never realized; a missed collection or expired chemical carries no priced duty.
- **Exact fix**: add a public notice-producing action (for example a `file_notice`/inspection handler or a Night producer that issues `NOTICE_TO_COMPLY` with `day`, `yearIndex`, `phase` and a stable id) and record it in the compliance requirement list; and derive `missedDuties` from persisted truth for every duty (missed collection -> `container_return`; overdue carcass -> `dead_stock`; uncontained spill -> `spill_cleanup`; expired stored chemical -> `chemical_disposal`; unsafe forage -> `chemical_disposal`) instead of the two hard-coded kinds.
- **Negative regression**: issue a `NOTICE_TO_COMPLY` on day D, end days through D+15; assert one `NOTICE_FINE` notice per overdue day, `fines` debited `500 * daysLate` in total, and the once key `settlement:waste:notice-fine:<year>:<day>` present exactly once per day after a Night re-run.
- **Positive regression**: file the report before the deadline; assert no `NOTICE_FINE`, no `fines` posting, and the notice cleared or marked complied.

## F-08-05 - Medium - Waste duties and Night spill penalties bypass the explicit-payable model

- **Evidence class**: source-verified. (Prior audit F-08-02, still open.)
- **Where**: `src/farmbench/engine/waste-system.ts#chargeWasteDuty` and the spill accrual in `#advanceWasteNightTick` post `fines`/`utilities` debit with a full `cash` credit through `src/farmbench/engine/ledger.ts#postLedgerEntry`. Contrast `#payOrAccrue` (used by `advanceDisposalCompounding`) and `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`.
- **Caller chain**: `collect_waste`/`contain_spill` -> `chargeWasteDuty`; Night -> `advanceWasteNightTick` -> spill posting.
- **Persisted before/after**: before - cash `X`; after - cash `X - cents` (may go below zero) with no `accounts_payable` row. `finance.cashCents` is recomputed from the ledger, so the invariant holds while the balance is negative.
- **Ledger/NAV effect**: the operating-line sweep finances the negative cash on a later Night; the liability is implicit in debt rather than explicit in payables. `computeNav` sees the debt but not the intended payable line.
- **Exact fix**: route both through `payOrAccrue(ledger, clock, memo, accountId, cents, {onceKey})` so the uncovered part credits `accounts_payable`, or document the negative-cash choice once beside the constant and assert it in a test.
- **Negative regression**: a farm with cash below a 45_000 spill-cleanup duty calls `contain_spill`; assert cash falls to 0, `accounts_payable` rises by the remainder, `assertLedgerBalanced` passes, and `computeNav().obligations` includes the payable.
- **Positive regression**: the same call with sufficient cash posts no payable, and a replay returns `ALREADY_CONTAINED` with no second charge.

## F-08-06 - Medium - Shared refusal names recovery tools that cannot clear it; no direct disposal tool

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` returns `enablingTool: 'sample_lot'` for `UNSOUND_LOT` (grade/quarantine/refusal) and `'get_food_safety_status'` for `RESIDUE_HOLD_ACTIVE`. `src/farmbench/tools/registry/markets-specialty.ts#sample_lot` only writes `specialtyIdentity` evidence via `withLotIdentity`/`withFieldIdentity`; it never clears `grade`, `quarantined`, `hazardAssay`, `lotHoldUntilTick` or `residueTestResult`. `get_food_safety_status` is read-only. `src/farmbench/engine/food-safety.ts#disposeRefusedLot` is the only engine disposal and is reachable only from `src/farmbench/tools/registry/market-channels.ts#disposeRefusedLotForForcedSale`. Separately, `src/farmbench/engine/lender.ts#collateralOutletLotDecision` reads only `#lotGradeHoldQuarantineBlock`, so traceability and residue are not consumed before a pledge.
- **Caller chain**: any outlet -> `lotConsumptionBlock`/`sharedOutletLotBlock` -> refusal; agent follows `enablingTool` -> `sample_lot` -> identity evidence only -> same refusal.
- **Persisted before/after**: before - lot with `grade: 'unsound'` (or `quarantined: true`); after `sample_lot` - same grade/quarantine, new `specialtyIdentity` field. No disposal, no cash.
- **Ledger/NAV effect**: none from `sample_lot`; the lot stays on the books at book value while unsaleable, and collateral may still pledge it.
- **Exact fix**: register a public `dispose_refused_lot` tool that calls `disposeRefusedLot` with the once key `refused-lot-disposal:<lotId>`; name it (not `sample_lot`) in `lotGradeHoldQuarantineBlock`; and make `collateralOutletLotDecision` call `sharedOutletLotBlock(lot, state.clock, 'collateral')` so traceability/residue parity holds before a pledge.
- **Negative regression**: an unsound lot is offered for donation/sale; assert the refusal code, then call `sample_lot`; assert the lot still has the same grade and the next sale attempt refuses identically. Call `dispose_refused_lot`; assert the lot is gone, `losses` debited `lotDisposalCostCents`, cash credited the same, and the once key present.
- **Positive regression**: a sound lot sent to `sample_lot` gains identity evidence and still settles normally; `dispose_refused_lot` returns `LOT_NOT_REFUSED` without charging.

## F-08-07 - Low - `collect_waste` can post the container-return duty repeatedly for one collection

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`collect_waste`, order 57) always calls `chargeWasteDuty(collected, clock, 'container_return')` with no once key after stamping `lastCollectionDay = clock.day`. `src/farmbench/engine/waste-system.ts#chargeWasteDuty` accepts an optional once key but the handler omits it.
- **Caller chain**: `collect_waste {collected: true}` can be called again in the same phase/day (the phase is interactive and there is no "already collected" guard).
- **Persisted before/after**: each call rewrites `lastCollectionDay/YearIndex` and posts another `utilities`/`cash` 4_000 entry.
- **Ledger/NAV effect**: repeated expense; cash lower each time; no benefit.
- **Exact fix**: refuse when `lastCollectionYearIndex === clock.yearIndex && lastCollectionDay === clock.day` (`ALREADY_COLLECTED`), and pass `wasteChargeOnceKey('container-return', '<year>:<day>')` to `chargeWasteDuty`.
- **Negative regression**: call `collect_waste` twice on the same day; assert one 4_000 posting, the second call `ALREADY_COLLECTED`, and cash unchanged by the second.
- **Positive regression**: next day's collection posts once more and the missed-collection marker stops.

## F-08-08 - Low - `enableDisposalCompounding` is validated but never read

- **Evidence class**: source-verified.
- **Where**: declared at `src/farmbench/engine/livestock-husbandry.ts` (`ExtendedSystemsState.enableDisposalCompounding`), validated by `src/farmbench/engine/state/invariants-extra.ts#assertAdvancedSystemsState`, never read by `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` or any other caller. `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `disposalCompoundingNight` every Night.
- **Caller chain**: Night -> `finance-system` -> `disposalCompoundingNight` -> `advanceDisposalCompounding` (unconditional).
- **Persisted before/after**: the flag may be `false` while `disposalCompoundedMovementIds` and fines still accrue.
- **Ledger/NAV effect**: fines/payables accrue in runs that documented compounding as off; `disposalCompoundingPreview` is described as the standard-ruleset disclosure but the charge is not preview-only.
- **Exact fix**: gate the charge in `advanceDisposalCompounding` on `state.extendedSystems?.enableDisposalCompounding === true` (keeping the preview and notices), or delete the flag and the documentation that promises the opt-in.
- **Negative regression**: with the flag `false`, leave a carcass stale; assert no `fines`/payable posting and no `DISPOSAL_COMPOUND` charge (preview may still be published).
- **Positive regression**: with the flag `true`, the same state posts `disposalCompoundCharge(daysLate).fineCents` once per Night key.

## F-08-09 - Low - Waste dead-stock deadline ignores herd severity; predation dead-stock alerts are herd-registered

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` uses `deadStockDeadlineHours(0.5)` for every herd; `#deadStockConditionSeverity` is live in `src/farmbench/engine/predation.ts#deadStockDisposalGate`, `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` and `src/farmbench/engine/observe-views.ts`. `src/farmbench/engine/predation.ts#advancePredationNight` skips herds with `predation === undefined` in its overdue-notice loop, so unregistered herds get no `DEAD_STOCK_OVERDUE` notice or `predation:dead-stock` countdown (the observation `disposal` slice still covers them).
- **Caller chain**: Night -> labor pass -> `advancePredationNight`; Night -> covenant tail -> `advanceWasteNightTick`.
- **Persisted before/after**: no state change; the derived deadline differs (48 h vs 24-72 h) between authorities.
- **Ledger/NAV effect**: can charge the dead-stock duty earlier or later than the published severity deadline.
- **Exact fix**: in `advanceWasteNightTick`, compute `deadStockConditionSeverity({healthPct: herd.healthPct, diseaseSeverity: herd.disease?.severity})` per herd and use `deadStockDeadlineHours(severity)`; run the overdue notice loop for every herd, not only `predation !== undefined`.
- **Negative regression**: a herd at `healthPct: 10` (severity ~0.9, deadline ~67 h) with a 50-h-old carcass must not be overdue in either path; a herd at `healthPct: 100` with a 50-h-old carcass must be overdue in both (48 h) and produce one `DEAD_STOCK_OVERDUE` notice.
- **Positive regression**: dispose before the deadline; assert no notice and no duty.

## F-08-10 - Low - Disposal charges with zero carcasses and two price authorities for one service

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/predation.ts#chooseDisposalMethod` pays `DISPOSAL_METHODS[method].costCents` (1_800/400/600) with no `uncollectedCarcassCount` check; `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`husbandry_task dispose`) pays 5_000 render or 1_500 compost even when `src/farmbench/engine/livestock-husbandry.ts#disposalClock` returns `DISPOSAL_ROUTINE` (no deaths).
- **Caller chain**: `manage_predation action=dispose`; `husbandry_task {task: 'dispose'}`.
- **Persisted before/after**: cash reduced and a `dispose` care task appended even with nothing outstanding.
- **Ledger/NAV effect**: pure expense with no consequence reduction; the two tools charge different prices for the same service.
- **Exact fix**: refuse both with `NO_DEAD_STOCK` when the paired outstanding count is zero, and converge on one published price table (the `DISPOSAL_METHODS` profiles) in both handlers.
- **Negative regression**: a herd with no death movements calls both dispose tools; assert `NO_DEAD_STOCK`, no `dispose` care task, and no ledger posting.
- **Positive regression**: one carcass disposed through either tool clears exactly one paired death at the published method price, and a second disposal of the same carcass is refused.

## F-08-11 - Low - Spill "soil/water spread" posts liability but mutates no soil or water state

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` posts the spill penalty with the memo `Spill penalty: <spillId> (soil/water spread)` and appends a `COMMUNITY_COMPLAINT` notice, but writes no field soil nutrient, water body, water right or drainage state. The only environmental coupling is the optional `pollutionRider` cap.
- **Caller chain**: `record_spill` -> Night -> `advanceWasteNightTick`.
- **Persisted before/after**: `fines`/`cash` posting and a notice; field/water state identical.
- **Ledger/NAV effect**: cash and NAV liabilities move; no soil/water asset or yield effect.
- **Exact fix**: either debit the affected field's nutrient pool / water quality (through the existing manure-application or water-rights seam) proportional to the spill and `fieldId`, or rename the memo to what is actually posted ("spill liability") so the claim matches the mutation.
- **Negative regression**: a 200-unit spill with a `fieldId` leaves the field soil N/P/K unchanged and no water-quality record; the posted fine is exactly the capped liability.
- **Positive regression**: after the fix, the same spill lowers the field's nutrient pool or water quality by a bounded amount, and `computeNav` shows the write-down once.
