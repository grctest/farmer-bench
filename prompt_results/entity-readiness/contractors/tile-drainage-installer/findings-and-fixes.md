# Findings and fixes - tile drainage installation

All findings are **source-verified**.

## TD-01 - High - Booked tiling charges and honours without installing

- **File/symbol:** `src/farmbench/engine/coop-system.ts#contractorTileInstallEffect` (`:724-761`, `:736-737` returns `null`), `#contractorBookingFieldEffect` (`:864-868`), `#settleDueContractorBookings` (`:1159-1279`).
- **Why:** the hire gate refuses an already-tiled or frozen field at booking time (`hire-contractor.ts:325-340`), but settlement runs weeks later. If the field is frozen then, `contractorTileInstallEffect` returns `null`, the field effect is a silent no-op, and settlement still posts the locked cost and +2 standing. If the field was tiled in the meantime, `installed` is true and the cost is debited to `structures` with no new tile. Neither case is refused or deferred.
- **Fix:** in `settleDueContractorBookings`, check the target field's tile/freeze state before charging: defer while frozen inside the written window (as harvest does), skip/refund or forfeit with a specific notice if already tiled, and post the cost only after a successful install (return an explicit outcome from `contractorBookingFieldEffect`).
- **Positive regression:** a booked tile job on a field that freezes before its window defers with a specific notice and no charge; once thawed it installs and charges once.
- **Negative regression:** a booked tile job on an unfrozen, untiled field posts one entry and +2 exactly as today.

## TD-02 - High - Immediate hires never persist crew-day drawdown

- **File/symbol:** `hire-contractor.ts` (`:701-712`, `:1088-1153`); `contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- **Why:** the physical pool is only checked, never drawn, for immediate work. With the scarcest pool (12 crew-days) the agent can install tile repeatedly in the peak week at the same price.
- **Fix:** persist an immediate-use drawdown consumed by `bookedCrewDaysForWeek`.
- **Positive regression:** repeated immediate tile installs in one week eventually return `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** one hire at neutral capacity is priced as today.

## TD-03 - Medium - Tile installation is not represented in NAV

- **File/symbol:** `src/farmbench/engine/scoring.ts#collectRawSums` (`:806-880`, structures `:824-837`), `#landMarketValueCents` (`:1524-1534`); posting `hire-contractor.ts:1088-1100`; `coop-system.ts:1239-1251`.
- **Why:** the completed tile cost is debited to the `structures` ledger account, but `computeNav` values `state.structures[]`, registered infrastructure and manure facilities, none of which the hire creates. Field drainage is not priced in land market value. The durable field-value change the prompt asks scoring to include is therefore invisible; the expense only shows as lower cash.
- **Fix:** either add a priced drainage asset (a `structures[]`/infrastructure entry or a land-improvement term in `landMarketValueCents` derived from `field.drainage`), or post tile cost to an expense account if it is intentionally not capitalised.
- **Positive regression:** after a tile install, terminal NAV includes the tile value and `scoreFarmRun` changes by (installed value - cash) rather than -cash alone.
- **Negative regression:** farms without tile score identically.

## TD-04 - Medium - Published tiling quote contradicts the charged rate

- **File/symbol:** `src/farmbench/tools/registry/machinery.ts#publishedRatePerAcreCents` (`:439-449`); `hire-contractor.ts#tilingRatePerAcre` (`:146-161`), charge `:531-596`.
- **Why:** the market readout returns `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM) = 95,000` c/acre flat, ignoring capacity, while the hire charges `contractorRate(12000, adjustedRemaining)` in 12,000-30,000. The two public surfaces disagree by 3-8x for the same service.
- **Fix:** quote the capacity rate for tiling in the market view (and keep the 95,000 catalog figure on `install_tile`), or explicitly label the market figure as the owned-install reference.
- **Positive regression:** `get_machinery_status`/`get_contractor_market` tiling `quotedRateCents` equals the rate the hire would charge in that week at the same standing.
- **Negative regression:** other services' quotes are unchanged.

## TD-05 - Medium - The hire installs the default tile system and discards the catalog cost

- **File/symbol:** `src/farmbench/engine/coop-system.ts` (`:738-739`); `src/farmbench/engine/tile-drainage.ts` (`:70-75,143-157`).
- **Why:** `DEFAULT_TILE_SYSTEM` is installed regardless of field condition, and the returned catalog cost (95,000 c/acre) is unused; the charge is the capacity rate. Design arguments (`spacingM`, `depthM`, `drainageCoefficientMmPerDay`) are not read on this path, and a field with degraded tile cannot get a repair-grade design. Also, installing over a blown-out system replaces the record with a fresh one, clearing the blowout flag without a repair charge.
- **Fix:** derive the design from field state (or accept validated design args), and price/record the install consistently with the cost that is charged.
- **Positive regression:** a field with a blown-out tile is either repaired through `repair_tile` or charged the new-system cost, and the installed record reflects the chosen design.
- **Negative regression:** a fresh field installs the same default system.

## TD-06 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `contractor-capacity.ts:238-264,385-395,499-514`; `src/farmbench/tools/registry/machinery.ts:483-505`.
- **Why:** as in the other contractor reports: book caps at physical free crew-days, hints do not. With a 12-crew-day pool the relative error is the same but the absolute scarcity is highest.
- **Fix:** cap hints/readout at physical remaining.
- **Positive regression:** readout agrees with bookability at scores 0/50/100.
- **Negative regression:** score-50 output unchanged.

## TD-07 - Medium - Unaffordable forfeiture escapes the cash penalty

- **File/symbol:** `coop-system.ts#settleBookingForfeiture` (`:582-640`, `:591-618`).
- **Why:** no penalty entry is posted when cash is short, while the booking is removed and -3 applied; explicit cancellation is refused without cash.
- **Fix:** carry the unpaid penalty as a liability, or block the forfeiture, or document forgiveness as policy.
- **Positive regression:** a cash-poor lapse still owes 25% and loses 3 standing.
- **Negative regression:** an affordable forfeiture is unchanged.

## TD-08 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530`.
- **Why:** eight quotes and a `currentWeek + 7` cap.
- **Fix:** extend to nine weeks or correct the contract text.
- **Positive regression:** the ninth week is bookable or explicitly out of horizon everywhere.
- **Negative regression:** weeks 0-7 unchanged.

## TD-09 - Low - Standing indirectly lowers the rate

- **File/symbol:** `contractor-capacity.ts:380-400,440-453,499-514`.
- **Why:** the rate curve consumes adjusted remaining capacity.
- **Fix:** price from physical remaining if capacity-only is the contract.
- **Positive regression:** fixed physical capacity yields one rate at 0/50/100.
- **Negative regression:** score-50 pricing unchanged.

## TD-10 - Low - Penalty and completed cost hit different accounts

- **File/symbol:** `coop-system.ts` (`:593-605` penalty to `contractor_expense`, `:1239-1251` completed job to `structures`).
- **Why:** the 25% forfeiture is expensed while the job is capitalised. That may be defensible, but an agent reconciling cash flow sees inconsistent treatment; combined with `TD-03` the completed asset is invisible while the penalty is a visible loss.
- **Fix:** document the treatment, or post the penalty against the same capitalised account when the booking was a capital improvement.
- **Positive regression:** cash-flow reconciliation of a cancelled tile booking shows one consistent account pair.
- **Negative regression:** an affordable cancellation still posts exactly one balanced entry.

## TD-11 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** `hire-contractor.ts:121,647-656`; `src/farmbench/engine/state/record-state.ts:97-114`.
- **Why:** persisted and read but absent from the type.
- **Fix:** declare `readonly startDay: number`.
- **Positive regression:** type-checking catches missing start days.
- **Negative regression:** legacy fallback to `dueDay` unchanged.

## TD-12 - Low - Compact observation has no tiling quote; the real effect is not the documented till path

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4823-5010`, booking rows `:4771-4782`); `hire-contractor.ts:1047-1059`; `coop-system.ts:864-868`; prompt's stage-2 expectation of `applyFieldOperationCompletion`.
- **Why:** the scarcest service is absent from the compact quote slice and booking capacity uses a year-0 draw. Separately, the source installs tile through `installTile`, not through the documented `till`/`applyFieldOperationCompletion` path; the durable outcome is real, but the design text and the implementation describe different mechanics.
- **Fix:** publish tiling's eight-week quotes (with `yearIndex`) and reconcile the documentation with the dedicated tile-install effect (or route tiling through the documented till operation).
- **Positive regression:** the tiling quote appears in observation and equals the market tool; the documented mechanism matches the source.
- **Negative regression:** the installed drainage record is unchanged.
