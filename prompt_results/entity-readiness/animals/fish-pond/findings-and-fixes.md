# Findings and fixes - fish pond / aquaculture

Source-only audit. No runtime probe. Severity: Critical / High / Medium / Low.

| ID | Severity | One line |
|---|---|---|
| FP-06 | High | Grade-C fish lots are unsellable and undisposable; the published 0.85 multiplier is unreachable |
| FP-02 | Medium | Pond chores do not bind labour; `CARE_TASK_SPECS.pond` is unreachable through `recordCareTask` |
| FP-05 | Medium | Stocking capital is never relieved; harvest mints inventory with no ledger entry |
| FP-07 | Medium | Season bounds gate only stocking and harvest; Night growth/mortality run year-round |
| FP-04 | Low | No named pond disease/treatment model (numeric pressure + generic treat only) |
| FP-08 | Low | Stale `stockedYearIndex` after harvest permits off-season restocking |
| FP-09 | Low | Published remediation symbols drift (`pondWaterDeliveredL` absent; `pondDroughtSeverity` private) |
| FP-10 | Low | `residueLb` is persisted but has no consumer (no nutrient credit or disposal) |
| FP-11 | Low | Harvest work-order creation does not check stocked/ready/season |
| FP-12 | Low | `advance_aquaculture_night` preview disagrees with the real growth rule |
| FP-13 | Low | `fish` has no catalog product identity; only `sell_fish` understands the lot |
| FP-14 | Low | One unsound fish lot refuses the entire sale request |

Counts: 1 High, 3 Medium, 8 Low.

## FP-06 (High) - Grade-C fish are a dead end

- **Where:** `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock` (`lot.grade === 'C' -> UNSOUND_LOT`), `#sellFish`, `#FISH_GRADE_MULTIPLIER` (C: 0.85).
- **Why:** the published grade table prices C at 0.85 and the stage brief says fish sell at the multiplier, but the sole fish outlet refuses every C lot. There is no diversion, compost, render or discard path for `fish` inventory (`grep productId === 'fish'` finds only `sellFish`, the lien guard and alerts). Early harvest (`growthDays < 60`) or health below 70 reliably produces C, so a whole crop can be stranded.
- **Exact fix:** either (a) allow C lots to settle at the published 0.85 multiplier (keep the hard refusal only for `dead`), or (b) keep the refusal and add a disposal path (e.g. a pond-sludge/compost action that removes C lots at zero or negative value and posts the loss). Do not leave the 0.85 table advertised without a reachable outlet.
- **Positive regression:** a pond harvested at 50% health with grade C either pays `lb * 500 * 0.85` or is removed by an explicit disposal that posts `losses`, and inventory returns to zero.
- **Negative regression:** a grade-A lot still pays 550c/lb, and a `dead` lot is still refused with `DEAD_FISH_NOT_SALEABLE`.

## FP-02 (Medium) - Pond labour is not bound

- **Where:** `careForFishPond`, `aerateFishPond`, `treatFishPond` (`workerAvailable` check only), `src/farmbench/engine/care.ts#CARE_TASK_SPECS` (`pond` spec), `#recordCareTask` (herd-only).
- **Why:** the handlers find an available worker but never reserve hours, update shift load or post a wage; the 500c care charge is booked to `feed`. `CARE_TASK_SPECS.pond` (1 h, 500c, +10 health, duty `care`) exists but `recordCareTask` only indexes `state.livestock` by herd id, so a pond id always no-ops, and `careForFishPond` does not call it. Repair has no worker check at all.
- **Exact fix:** extend `recordCareTask` (or a pond-specific recorder) to address ponds, have `careForFishPond` use it, and reserve/pay the worker hours; add the same worker gate to `repairFishPond`.
- **Positive regression:** three pond-day care visits leave the worker with 3 fewer available hours and post 3 h of wages; the pond carries three care records.
- **Negative regression:** a blocked care action charges no cash and names `hire_worker`.

## FP-05 (Medium) - Fish cost basis is never relieved

- **Where:** `stockFishPond` (`livestock` debit), `harvestFishPond` (no posting), `sellFish` (full revenue to `livestock_sales`), `advanceAquacultureNight` (disposal posts `losses` but no asset relief).
- **Why:** the stocking charge lands on the `livestock` asset account, but no herd record carries it and nothing credits it back at death, harvest or sale. Harvest adds an inventory lot to NAV without a ledger entry, and sale credits full revenue. The income statement has fish revenue with no cost of goods, and the asset account keeps a phantom balance (this feeds tax and account-balance reports).
- **Exact fix:** at stocking, debit a fish inventory/production asset (or expense) that the harvest relieves; at harvest, post `inventory` debit / the stocking asset credit for the harvested basis and `losses` for the dead share; at sale, credit inventory and recognize only the margin in `livestock_sales`.
- **Positive regression:** after stock + harvest + sale the stocking asset account is zero and cumulative income equals sale revenue minus stocking and care costs.
- **Negative regression:** a pond that dies before harvest posts the loss and leaves no phantom asset.

## FP-07 (Medium) - Season is not applied to the Night simulation

- **Where:** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`, `#pondActionInSeason`, `POND_SEASON_START_DAY`/`POND_SEASON_END_DAY`.
- **Why:** only `stockFishPond` and `harvestFishPond` call `pondActionInSeason`; the Night tick advances growth, mortality, water and disease for every stocked pond in every season, and care/aerate/treat/repair/sale have no season check. A pond stocked on day 329 grows and dies all winter.
- **Exact fix:** gate the productive part of the Night tick on the season (e.g. no growth outside it, reduced or maintained mortality), or document carry-over explicitly and add the season check to the actions that claim to be seasonal.
- **Positive regression:** a pond stocked late in the season stops accumulating growth days after the season closes and the status says so.
- **Negative regression:** a pond stocked in-season still reaches 120 growth days inside days 60-330.

## FP-04 (Low) - Generic disease model

- **Where:** `pondDiseasePressure`, `treatFishPond`, `POND_DISEASE_ALERT_PCT`.
- **Why:** disease is one 0..100 number reduced 50 points by a 1,200c generic treatment; there is no named pathogen, no contagion event, no withdrawal and no condemned lot. Shared-water exposure is the only spread.
- **Exact fix:** add a named disease state with a treatment record and (if treated) a withdrawal that reaches fish sale, or document the numeric model as the intended ceiling.
- **Positive regression:** an outbreak names a disease, persists, and its treatment is recorded on the pond.
- **Negative regression:** a healthy pond has no disease state and no withdrawal.

## FP-08 (Low) - Off-season restock through stale carried dates

- **Where:** `pondActionInSeason` (carry-over exception), `harvestFishPond` (keeps `stockedYearIndex`/`stockedDay`), `stockFishPond`.
- **Why:** after harvest the pond keeps last year's stocking dates; before day 60 of the next year `pondActionInSeason` returns true for a "carry-over" pond, and `stockFishPond` accepts a new stock even though nothing is carried over.
- **Exact fix:** require `pond.fingerlings !== undefined` for the carry-over exception, or clear the stocking dates at harvest.
- **Positive regression:** restocking day 30 of the next year is `OUT_OF_SEASON`.
- **Negative regression:** harvesting a carry-over pond stocked last year before day 60 still works.

## FP-09 (Low) - Remediation symbol drift

- **Where:** `src/farmbench/engine/animal-enterprises.ts#pondDroughtSeverity` (private), `pondWaterDeliveredL` (absent).
- **Why:** the task's post-remediation notes name both as new/renamed live symbols; source has only a private drought helper and inline delivered-litre arithmetic.
- **Exact fix:** export `pondDroughtSeverity` and factor the delivered litres into a named `pondWaterDeliveredL` (or correct the notes where they are maintained - not in this audit).
- **Positive regression:** both symbols exist and are imported by the Night path.
- **Negative regression:** no behaviour change; delivered litres are identical before and after the rename.

## FP-10 (Low) - Inert residue seam

- **Where:** `harvestFishPond` (`residueLb`), `src/farmbench/engine/state/invariants-extra.ts`.
- **Why:** the residue is written and bounded but never valued, credited to soil nutrients or disposed.
- **Exact fix:** connect it to a nutrient credit when the pond is drained/cleaned, or post a disposal cost, or document the safe exclusion in the tool readout.
- **Positive regression:** cleaning a post-harvest pond yields a bounded soil nutrient credit or a disposal charge and clears `residueLb`.
- **Negative regression:** an unharvested pond has no residue.

## FP-11 (Low) - Permissive harvest order creation

- **Where:** `createFishHarvestWorkOrder`.
- **Why:** it checks only pond and field existence; it will book an order for an unstocked, immature or out-of-season pond that harvest later refuses.
- **Exact fix:** validate stocked, `growthDays > 0`, in-season and no existing open fish order before creating.
- **Positive regression:** an order is refused for an unstocked pond with a specific code.
- **Negative regression:** a ready stocked pond still gets an activatable order.

## FP-12 (Low) - Preview disagrees with the tick

- **Where:** `advance_aquaculture_night` tool entry 152.7 vs `advanceAquacultureNight`.
- **Why:** the preview always shows `growthDays + 1`; the tick adds 0 when health < 50 and 0.5 under the `under` ration.
- **Exact fix:** compute the preview from the same rule (health/ration) or return a range instead of a single projection.
- **Positive regression:** an `under`-ration pond previews +0.5.
- **Negative regression:** a healthy `plan` pond previews +1.

## FP-13 (Low) - No catalog identity for fish

- **Where:** `src/farmbench/catalog/data/products/*` (no `fish` row), `sellFish`.
- **Why:** the lot is `productId: fish`, unit lb, but no product definition exists, so generic inventory/product tooling cannot name, price or route it.
- **Exact fix:** add a `fish` product row (category livestock, unit lb) and have `sellFish` read its base price instead of the provisional constant.
- **Positive regression:** inventory listings and alerts show a named `fish` product with the 500c/lb reference.
- **Negative regression:** the sole-outlet rule still holds (no general buyer lane).

## FP-14 (Low) - Whole-sale refusal on one unsound lot

- **Where:** `sellFish` (loop over all fish lots, `fishLotConsumptionBlock` on each reached lot).
- **Why:** a single C/dead lot refuses a request that could be filled from sound lots, and the outcome depends on lot order.
- **Exact fix:** skip unsound lots when computing availability and consume only sound lots, or refuse with the unsound lot ids and a partial-sale alternative.
- **Positive regression:** with one A lot and one C lot, selling the A quantity succeeds.
- **Negative regression:** selling more than the sound quantity still refuses.
