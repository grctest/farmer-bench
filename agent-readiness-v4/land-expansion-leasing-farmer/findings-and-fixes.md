# Findings and fixes — land-and-capital expansion farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, and `FIXED`-with-residual finding was re-opened against current source. A light seed-1 probe confirmed tool registration and three read-tool responses; full-season probes were not re-run. **All other findings are source-verified, runtime not re-probed**; no probe result is fabricated. v2/v3 IDs are retained; **status is v4 status**.

Severity: **Blocker** = cannot run profitably/crashes/core advantage unwired; **High** = misled/mispriced/settlement dropped; **Medium** = dead code or survivable value loss; **Low** = cosmetic. Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.

---

## LE-06 — High — still-open — NAV breakdown cannot be fully reconciled

**Evidence.** `src/farmbench/tools/registry/observability.ts:448-462` lists `cash, inventory, machinery, structures, livestock, apiary, growingCrops, perennialStands, land, receivables, prepaidExpenses, debt, obligations` but not `coopEquity`, `automationAssets`, `sensors`, `waterRights`, `termLoanDebt`, or leased-land use value/rent liability — all present in `scoreFarmRun`. Source-verified, runtime not re-probed.

**Exact fix.** Add the missing buckets plus `leasedLandUseValue` and a lease-rent liability; verify with `assertNavBreakdownReconciles` after expansion purchases.

## LE-11 — High — still-open — Contractor bookings never settle or act

**Evidence.** `src/farmbench/tools/registry/machinery.ts:1282` still reports a spray booking via `effectNote='spray_applied'` with no real pest effect; `contractor_booking` is listed as a payable type in `src/farmbench/engine/finance/obligations-night.ts:47` with no Night charge handler; `applyContractorBookings` (`src/farmbench/engine/contractor-capacity.ts:366`) is used only by the quote helper (`contractor-capacity.ts:331`). Source-verified, runtime not re-probed.

**Exact fix.** Real spray/plant effects, Night booking charge plus work, consume the capacity pool at booking, and one cancellation rate.

## LE-07 — High — still-open — Auction deadline invisible in briefing

**Evidence.** Auction listings in `src/farmbench/engine/observe-views.ts:517-526` carry `enablingTool:'bid_on_land_auction'`, but `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:309`) has no auction-closing branch (leases do appear). Source-verified, runtime not re-probed.

**Exact fix.** Add a catalog-derived auction deadline with `daysUntilClose` and `enablingTool` to `namedDeadlines`.

## LE-03 — Blocker — PARTIAL — Underwriting cap still open for commercial credit

**Evidence.** FIXED part: caller `rating` is ignored (`src/farmbench/tools/registry/finance-credit.ts:138`), rating comes from state (`:136`), filing booleans come from recorded applications (`:146-158`), `navCents = Math.max(0, computeNav(state).total)` (`:175`), DSCR is derived (`:181`), and FSA products are capped via `CALIBRATED_LENDERS` (`:159-167`). Remaining: commercial products get `Number.POSITIVE_INFINITY` cap (`:166`). Source-verified, runtime not re-probed.

**Exact fix.** Add commercial `maxCents` to the cap table; verify an oversized commercial loan is capped.

## LE-14 — High — PARTIAL — Tile/water ops partly wired

**Evidence.** `installTile` is now called from `src/farmbench/tools/registry/field-work.ts:1013` and `dailyTileDrainageMm` feeds `src/farmbench/engine/tile-drainage.ts:167`. Remaining: the frost ordinal in `src/farmbench/engine/water-operations.ts` still differs from `agronomy` (`=== now - 1`), and scheduled irrigation/fertigation can bypass `checkIrrigationFeasibility`. Source-verified, runtime not re-probed.

**Exact fix.** Align the frost ordinal; route pivot service through `servicePivot`; gate scheduled passes on feasibility and failed assets.

## LE-13-residual — Medium — FIXED — Water right bounds acres and prices energy from catalog

**Evidence.** The water-date crash is FIXED (`src/farmbench/engine/water-rights.ts:74,88-89` writes `lastIrrigationDay`), and `buy_water_right` now rejects `acres > field.acres` (`src/farmbench/tools/registry/water.ts:115-120`) and reads `energy_cost_cents_per_kwh` from the catalog source (`:35`). Source-verified, runtime not re-probed.

**Fix.** None required for the residual: acreage validation and catalog energy pricing are live; recalibrating well flow remains an external-data item.

## LE-15 — Medium — PARTIAL — Machinery lifecycle/dead helpers

**Evidence.** FIXED part: refuel respects a reserve floor (`FUEL_TANK_RESERVE_L`, `src/farmbench/engine/machinery-system.ts:252`), yard restock uses `YARD_TANK_CAPACITY_L` (`src/farmbench/tools/registry/machinery-logistics.ts:595-605`), and burn comes from catalog machinery data (`machinery-system.ts:185-236`); `refuelTank`/`orderYardFuel` are registered (`:20,215,284`). Remaining: dead `equipment-acquisition.ts` helpers and zero-basis leased machines. Source-verified, runtime not re-probed.

**Remaining fix.** Wire or remove the dead helpers and give leased machines a real cost basis; the fuel-discount/reserve gap is closed.

## NEW-3 — Medium — PARTIAL — `pledge_collateral` value argument

**Evidence.** `src/farmbench/tools/registry/finance-credit.ts:454-500` now accepts `collateralValueCents`/`collateral_value_cents`, validates it, and can derive it from an asset lot (`:484`), reporting `collateralValueCents` in the result (`:526`). A `valueCents` alias is still not accepted. Source-verified, runtime not re-probed.

**Exact fix.** Alias `valueCents` into the documented keys and add it to `TOOL_ARG_KEYS_BY_NAME`; reject a pledge with no derivable value.

---

## NEW-2 — High — FIXED — Sale-auction reserve converted to per-acre

**Current evidence.** `src/farmbench/tools/registry/land-auctions.ts:292-298` divides a sale lot's total reserve by `parcel.acres` before passing `reserveCentsPerAcre` to `settleLeaseAuction` (`:352`). The ~38× fair-value demand is gone. Source-verified, runtime not re-probed.

## NEW-1 — High — FIXED — Flex-lease trigger bonus persisted and settled

**Current evidence.** `src/farmbench/tools/registry/leases.ts:792-797` writes `cropshare_<id>_triggerCents` and `_bonusSharePct` into `programsState.funds`; `src/farmbench/engine/lease-engine.ts:926-936` reads them in `settleDueCropShare` and passes `triggerCents`/`bonusSharePct` to `leaseStructureSettlement`. Source-verified, runtime not re-probed.

## LE-04 — Blocker — FIXED — Collateral raises borrowing capacity

**Current evidence.** `src/farmbench/engine/finance.ts:229-242` computes `headroomCents = pledgedCollateralHeadroomCents(...)` and uses `operatingLineCents + headroomCents` as the draw cap; `pledgedCollateralHeadroomCents` is at `src/farmbench/engine/credit.ts:651`. Source-verified, runtime not re-probed.

## LE-01 — High — FIXED — State-derived lender/credit reads

**Current evidence.** `src/farmbench/tools/registry/finance.ts:1010` initializes rating from `creditRatingFromApplications(applications)`, and `effectiveFiled`/covenant inputs derive from state; caller overrides are confined to opt-in `whatIf` (`:1014-1047`). Source-verified, runtime not re-probed.

## LE-16 — Blocker — PARTIAL — Published flags verified; seed 1 unprofitable, no expansion driver

**Current evidence.** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. No dedicated `expansion_farmer` driver or expansion-specific profit band exists — a product-level addition, deferred locally.

## Other preserved FIXED paths

LE-02 (capacity from serviceable fleet, `src/farmbench/engine/scheduler/capacity.ts:55`); LE-05 (`checkLenderCovenants`, real term-loan default at `src/farmbench/engine/lender.ts:662-674`); LE-08 (parcel transfers/soil/capital gains); LE-09 (lease rent formulas, `lease-engine.ts:216,871,1011`); LE-10 (notice/termination tools); LE-12 (`accrueEmergencyMicroInterest` period rate); LE-17 (`AUCTION_${reason}` codes); LE-18/19/20 (`uniqueNoticeId`, opportunities, machine NAV basis).

---

## v3 findings now closed by applied fixes

- **LE-01** — state-derived lender/credit status.
- **LE-04** — collateral-backed line headroom.
- **NEW-1** — flex-lease trigger/bonus persisted at Night.
- **NEW-2** — per-acre sale-auction reserve.
- **LE-16** (profit half) — PARTIAL: published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no expansion-specific band.
- **LE-13-residual** — `buy_water_right` bounds acres to the field and prices energy from the catalog (`water.ts:35,115-120`).
- **LE-15 (fuel half)** — refuel reserve floor and catalog tank/burn now live (`machinery-system.ts:252`, `machinery-logistics.ts:595-605`).
- **New caveat** — land/machinery/manure sales now require lien release (`SALE_REQUIRES_LIEN_RELEASE` in `registry/leases.ts`, `registry/machinery-auction.ts`, `registry/manure.ts`); recorded in stages 3 and 6.
- **LE-14** (install half) — tile installation wired into field work.

## Recommended fix order

1. LE-06 (NAV reconciliation) and LE-11 (contractor settlement) — largest money-truth gaps.
2. LE-07/LE-03-residual/LE-14-residual — deadline, underwriting and feasibility correctness.
3. LE-14/LE-15/NEW-3 — dead helpers and argument hygiene.
4. Add an `expansion_farmer` driver as a product decision; preserve all FIXED paths and regressions.
