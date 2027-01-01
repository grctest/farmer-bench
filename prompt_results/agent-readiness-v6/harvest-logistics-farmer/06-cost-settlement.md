# Stage 6 — Cost settlement

Goal: reconcile crew bookings, contractor expenses, scheduler fuel/wear,
repair/downtime, and harvested quantity/value into one ledger and NAV, and
verify that deferred contractor items are settled by a live Night caller with no
duplicate charge.

Evidence: **source-verified**. Provenance as recorded in [README.md](README.md).

## 1. Costs produced by this loop

| Cost source | Trigger | Ledger posting | Amount authority | First settled |
|---|---|---|---|---|
| `manage_harvest action=crew` | `engine/harvest-logistics.ts#bookCustomCrew` | debit `contractor_expense`, credit `cash` | `max(45000 × days, costCentsPerAcre × bookedAcres)` where `costCentsPerAcre` comes from `HAND_HARVEST_LABOUR` (provisional), not the caller | same tool call |
| Immediate `hire_contractor` | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | debit `contractor_expense` (or `structures` for tiling), credit `cash` | `ratePerAcre × field.acres`; `ratePerAcre` is the market quote (`bookContractor`); caller offer is refused if below quote and echoed as ignored if above | same tool call |
| Booked `hire_contractor` (startDay/bookOnly) | `hire-contractor.ts` persists a `contractor_booking` scheduled item; `engine/coop-system.ts#settleDueContractorBookings` | debit `contractor_expense` (or `structures`), credit `cash` on settlement day | `amountCents = ratePerAcre × acres` locked at booking | Night pass of the due day |
| Cancelled/expired booking | `engine/coop-system.ts#settleBookingForfeiture` | 25% of locked cost; if cash short, `engine/finance/obligations-night.ts` `postUncoveredObligation` writes an `accounts_payable` obligation | `CONTRACTOR_CANCELLATION_PCT = 0.25` | cancel call or Night |
| Fuel + wear on own machines | `engine/machinery-system.ts#createMachinerySystem` | fuel drawn from machine tank (refuel/bulk purchases are already posted); wear reduces condition (no direct cash), breakdown repair later | `machinery.ts#machineFuelBurnL`, `applyMachineWear`, `fuelRateLPerHour`, `terrainFuelUplift`, `foulingUplift` | Night pass for `order.lastProgressTick === clock.ticks` |
| Rock ingestion repair | `engine/crop-completion-harvest.ts` (rock outcome branch) | debit `repairs`, credit `cash` once by order id | `ROCK_INGESTION_DAMAGE_CENTS` 25,000c + 2 days downtime when no trap | harvest completion |
| Harvest-day labour for cut flowers | `crop-completion.ts` → `postFlowerCutLabour` / `cutLabourCents` fallback | debit `labor`, credit `cash` (or worker pay accrual) | `HAND_HARVEST_LABOUR['cut_flowers'].costCentsPerAcre / bookedHoursFactor` | harvest completion |

## 2. Night callers that settle deferred items

- `engine/systems.ts` installs `createLaborSystem` into the tick order.
- At Night, `engine/labor-system.ts#runNightDomainPasses` (called from
  `createLaborSystem` on both the owner-only and the hired path) invokes
  `settleDueContractorBookings(next, clock, seed, contractorBookingEffectInput(next, crops, grainHandling))`.
  Owner-only path passes `crops` but not `grainHandling` (optional for harvest
  completion).
- `settleDueContractorBookings` is the only Night caller (`rg` over `src`).
- Per due item the guard order is: notice-id replay guard →
  stale/window/deferral expiry → cash-short deferral → `till` trafficability
  defer → `tiling` effect → `combine_harvest` maturity/crops-catalog defer →
  bound `spray_field`/`plant_field` checks → field effect → balanced ledger
  entry → reputation +2 → remove from `scheduled`.
- Double-charge guards: `NOTICE-CONTRACTOR-BOOKING-<id>` present ⇒ skip; the
  item is removed from `scheduled` in the same transition; the synthetically
  settled work orders use deterministic ids (`contractorBookingWorkOrder`) so
  `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` are replay-safe.

## 3. Double-charge audit

| Pair | Result | Evidence |
|---|---|---|
| Booked contractor + immediate contractor for the same work | mutually exclusive paths in one handler (immediate only when no `startDay`/`bookOnly`); the booked row is not also charged at booking time | source-verified |
| Night settlement replay in the same tick | notice id check + `scheduled` removal | source-verified |
| Contractor harvest vs owned-machine fuel/wear | contractor completion uses `machineId: 'CONTRACTOR'` / synthetic order with `machineId: null`; `machinery-system` finds only orders bound to a real machine or with `lastProgressHours` on a real machine → no owned fuel/wear | source-verified |
| Owned harvest fuel/wear twice (scheduler tick + completion) | fuel/wear are only charged in `machinery-system.ts` for `order.lastProgressTick === clock.ticks` and `lastProgressHours > 0`; harvest completion does not call `machineFuelBurnL`/`applyMachineWear` | source-verified |
| `manage_harvest action=crew` + flower cut labour | **double charge**: the mandatory flat crew payment and `postFlowerCutLabour`/cut-labour fallback both post to `labor`/`contractor_expense` for the same cut | see HL-05 |
| `manage_harvest action=crew` + `hire_contractor` | independent systems; no shared capacity, no cross-overlap check — an agent can pay for both for the same day | see HL-04 and HL-09 |
| Repairs from rock ingestion | once by order id; no Night duplicate | source-verified |

## 4. Harvested quantity/value into the same ledger

- `applyCropWorkOrderCompletion` (`crop-completion.ts` line 1743) creates the
  harvest lot at `field.acres` and the crop's engine quality/moisture; the lot's
  book value is `valueCents` (`harvestToInventory` from `engine/harvest.ts`).
- `postHarvestLedger` moves the lot's cost basis to `inventory` (not cash) and
  records harvest summaries (`harvest-summary.ts`), while any cash sale later
  through `sell_spot`/`settle_elevator`/`sell_direct` uses
  `market-sale-paths.ts#settledLotPriceCents` (engine quote).
- So the loop feeds the same ledger and the same NAV inventory bucket; no
  parallel economy exists in the harvest-logistics seam.
- NAV: `scoring.ts#computeNav` counts cash (from `finance.cashCents` /
  `accountBalanceCents`), inventory (lot value), and obligations
  (`outstandingObligationsCents` includes pending `contractor_booking`
  `amountCents` so NAV is not overstated before Night). There is no NAV bucket
  for carts, crews or straw fate.

## 5. Gate results

- **Exposed / Reachable / Executed:** pass — every cost has a single writer and
  a live caller (tool call or Night system).
- **Effective:** partial — settlement is consistent for the regional contractor
  path; the flat-crew path is live but has no production effect beyond the hand
  harvest gate, and the cut-flower path double-charges.
- **Observable and recoverable:** partial — costs appear in ledger/allocation
  and notices; `manage_harvest status` does not report total logistics spend;
  `get_nav_breakdown` reports only NAV buckets.
- **Settled and durable:** pass for the region path; immediate crew cost is
  posted once; pending bookings counted as obligations. Harvest summaries
  survive rollover (`harvest-summary.ts`), but seed the cap problem (HL-09).
- **Repeatable and economical:** the flat crew record caps at 8 and never
  expires; a second season's bookings will hit `RECORD_CAP_EXCEEDED` (HL-09),
  so repeated seasonal cycles are not supported end-to-end.

## 6. Evidence matrix

| Prompt check | Result | Class |
|---|---|---|
| Crew booking and contractor expense post one ledger | pass (single writer each) | source-verified |
| Deferred bookings traced through every Night caller | `settleDueContractorBookings` is the single Night caller, reached from `runNightDomainPasses` for both owner-only and hired farms | source-verified |
| Fuel/wear honest and not duplicated by logistics | pass — logistics writes no machine state; fuel/wear only on real machine-progress orders | source-verified |
| Repair/downtime cost | rock ingestion repair + 2-day `readyTick` downtime; no duplicate | source-verified |
| Harvested quantity/value in same ledger | pass — harvest lot → inventory → market quote | source-verified |
| NAV includes pending contractor liability | pass (`outstandingObligationsCents`) | source-verified |
| No duplicate crew charge | **fail for cut flowers** (HL-05); no dedupe between the two crew systems | source-verified |
| Ownership of ledger account `contractor_expense` | charts of accounts defines it | source-verified |

## Stage verdict

**Partially functional.** Settlement plumbing is solid for the regional
contractor path, but the custom-crew economics are inconsistent (double-charge
on flowers, no ledger/NAV summary for the persona), and the two crew systems do
not coordinate. Findings: **HL-05**, **HL-07**, **HL-09**.

---

## Implementation update (2026-12-31)

This stage's verdict is the pre-remediation record. The cut-flower double charge is removed (HL-05: a paid custom crew replaces the per-cut labour settlement) and the flat-crew cap is recoverable through the Night prune and `cancel_crew` (HL-09). Covered by `tests/unit/v6-harvest-logistics-farmer.test.ts` and `tests/unit/engine/flower-cut-labour-gate.test.ts`.
