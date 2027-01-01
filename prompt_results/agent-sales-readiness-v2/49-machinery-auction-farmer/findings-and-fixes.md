# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/sales-prompts/49-machinery-auction-farmer.md`.

Evidence classes:

- `runtime-probed` — fixed-seed (`--seed 1`) `createRun`/`createSession`/`invokeTool`
  probes (see [verification.md](verification.md)).
- `source-verified` — code path traced to a live caller.

## Suspected dead seam — refuted

`auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionSettlement` and
`AUCTION_RELIST_COST_CENTS` are **not** advisory-only. Live caller chain:

- `machineryAuctionQuoteFor` (`tools/registry/machinery-auction.ts`) →
  `auctionRealisedGrossCents` + `auctionSettlement`.
- `machineryAuctionQuoteFor` is called by `get_auction_quote`
  (`tools/registry/quotes.ts`) and `settle_machine_auction`
  (`tools/registry/machinery-auction.ts`).
- `settle_machine_auction` calls `auctionMeetsReserve` before any ledger write and
  uses the returned `settlement.netCents` for the cash debit.
- `AUCTION_RELIST_COST_CENTS` is returned as `equipmentDealerQuote.relistFeeCents`
  (`engine/quote.ts`) and charged to `cash` against `contractor_expense` on a failed
  reserve.

## Findings, severity-ranked

### F1 (High) — `get_observation` never shows a machine auction listing

- **Evidence (`runtime-probed`)**: after
  `list_machine_auction {machineId:'planter_8row', reservePriceCents:900000}`, the
  observation returned no `sales.auctions` key; it returned
  `sales.machineListingsDropped: 1`. Before listing, `sales` contains only
  `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator` (~5,000 chars).
- **Cause**: `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` prunes
  `auctions` (a non-floor key in `SALES_SLICE_PRUNE_ORDER`) whenever the 900-char
  `SALES_SLICE_CHAR_BUDGET` is exceeded, and the floor slices alone always exceed it.
- **Fix**: add `'auctions'` to `SALES_SLICE_FLOOR` in
  `src/farmbench/engine/observe-views-slices.ts`, or publish a compact
  `machineAuctions` summary outside the budgeted `sales` block in
  `src/farmbench/engine/observe.ts#buildObservation`
  (`listingId`, `machineId`, `status`, `reserveCents`, `grossEstimateCents`,
  `reserveMet`, `enablingTool`).

### F2 (High) — Observation hammer estimate is uncapped and disagrees with settlement

- **Evidence (`runtime-probed`)**: seed 1, `grain_truck_25t` (resale 165,000c,
  cap 181,500c): `observe-views.ts`'s `auctionHammerWithReserve` path produces
  `grossEstimateCents` 626,538c, while settlement caps the same machine to 181,500c
  (`cappedByAuthority: true`). That is a 3.45× overstatement of what the auction pays.
- **Cause**: `src/farmbench/engine/observe-views.ts` (around line 2141) calls
  `auctionHammerWithReserve` on `machineBookValueCents`, bypassing the
  `navMarkCents * (1 + AUCTION_MARKET_NOISE_PCT)` ceiling inside
  `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`.
- **Fix**: replace the observation block with `machineryAuctionQuoteFor(state,
  machine, energyWeatherSeedForState(state))` (or apply the same cap) so the
  displayed estimate and the settlement share one authority, and publish
  `cappedByAuthority`.

### F3 (High) — Opening-fleet disposal books full proceeds as gain, credits no equipment

- **Evidence (`runtime-probed`)**: selling `planter_8row` (opening fleet) with
  `purchaseCostCents` absent and `equipment` ledger 0 returned `gainCents: 698,605`,
  `lossCents: 0`; `accountBalanceCents(ledger,'equipment')` stayed 0. A bought
  `subsoiler` (`M-1`, 900,000 book) correctly credited `equipment` 900,000 → 0 and
  booked `lossCents: 273,279`.
- **Cause**: `settle_machine_auction` calls `machineBookValueCents(machine,
  accountBalanceCents(ledger,'equipment'))`; `src/farmbench/engine/machinery.ts#machineBookValueCents`
  caps the `fullConditionValueCents` fallback by that shared ledger balance, which is
  0 for the opening fleet.
- **Fix**: in `src/farmbench/tools/registry/machinery-auction.ts`
  (`settle_machine_auction`) book the disposal against the machine's own basis
  (`purchaseCostCents ?? fullConditionValueCents(machine)`), not the shared ledger
  balance; or stamp an opening fleet book basis at run creation. Same defect class as
  prompt 48.

### F4 (Medium) — Undelivered machines can be listed and sold at auction

- **Evidence (`runtime-probed`)**: `buy_machine {equipmentId:'subsoiler'}` returned
  `M-1` with `availableDay: 8` on day 1; `list_machine_auction` returned `OK` and
  `settle_machine_auction` sold it on day 1.
- **Cause**: no `machineDelivered(machine, clock.yearIndex, clock.day)` check in
  `src/farmbench/tools/registry/machinery-auction.ts` (list/settle/relist), unlike
  `resolveFleetBinding` (`src/farmbench/tools/registry/machinery-configure.ts`).
- **Fix**: add a delivery gate returning `MACHINE_NOT_DELIVERED` with the
  `availableDay`, mirroring the fleet-binding refusal.

### F5 (Medium) — Age input is inert for the opening fleet

- **Evidence (`runtime-probed`)**: all 10 opening machines have
  `acquisitionYearIndex`/`acquisitionDay` undefined. `auctionRealisedGrossCents` sets
  `ageYears = 0` when either stamp is missing, so age never moves an opening-fleet
  hammer at any day of the year. With a stamp, `yearIndex 4` moved gross
  176,562 → 83,538.
- **Cause**: `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` +
  `machineAgeYearsAt`; opening state (`src/farmbench/engine/scenario.ts`) does not
  stamp acquisition dates.
- **Fix**: stamp an opening acquisition date on the starting fleet, or derive age
  from the run's opening clock when unstamped.

### F6 (Medium) — Relist does not advance the sale day; same-day relist is a repeat

- **Evidence (`runtime-probed`)**: failed reserve at day 1 gross 735,675; relist and
  settle again on day 1 reproduces 735,675 (same noise −0.0191); after `end_day` to
  day 2 it becomes 688,650 (noise −0.0818).
- **Cause**: `relist_machine_auction` only flips status to `relisted`; the noise is
  keyed by `(yearIndex, day, machineId)` and there is no `relistedForDay` gate.
- **Fix**: stamp `relistedForDay` on relist and make `settle_machine_auction` refuse
  (or warn) until the clock reaches the next day, or include a relist counter in the
  RNG coordinate so a relist is a genuinely new draw.

### F7 (Low) — Generated input schemas are global fallback unions

- **Evidence (`runtime-probed` via `findTool`)**: `settle_machine_auction` and
  `relist_machine_auction` advertise hundreds of unrelated properties
  (`bookCents`, `commissionBps`, `priceCentsPerBu`, `transport_cents`, …) though the
  handlers read only `listingId`/`reservePriceCents`; `get_auction_quote` omits
  camelCase `machineId` (only `machine_id` visible). Passing `priceCents` to
  `list_machine_auction` is a hard `VALIDATION_ERROR` while
  `settle_machine_auction` accepts and ignores it.
- **Fix**: add explicit `inputSchema` entries for the four tools in
  `src/farmbench/tools/input-schema-fallbacks.ts`; make `list_machine_auction` echo
  `priceCents` in `ignoredArgs` like settle instead of failing validation.

### F8 (Low) — Observation `relistCostCents` is a constant, not listing state

- **Evidence (`source-verified`)**: `src/farmbench/engine/observe-views.ts` sets
  `relistCostCents: AUCTION_RELIST_COST_CENTS` (7,500) for every row, even before a
  failure (listing has 0). Masked today because the slice is pruned.
- **Fix**: read `listing.relistCostCents ?? 0` once the slice is restored.

## Things that work and need no change

- Reserve gate blocks settlement and stays failed until relist (`NEEDS_RELIST`).
- Failed-sale fee posts once (`feeOnceKey`) and relist charges 0.
- Caller price keys are rejected or echoed in `ignoredArgs`; the hammer is always
  engine-derived.
- Same seed reproduces the same quote and hammer.
- Settlement posts real cash/ledger mutations and removes the machine.
- `MACHINE_IN_USE`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `ALREADY_LISTED`,
  and the 32-listing cap all fire on the auction path.

## Implementation status

Implemented 2026-12-31 against the current tree. All findings below are
**Implemented and verified** by the new fixed-seed probe
`probes/probe-auction-fixes.seed1.ts` (output `probes/probe-auction-fixes.seed1.out`)
and the regression suite `tests/unit/machinery-auction-readiness.test.ts` (6/6 pass).

### F1 (High) — `get_observation` never shows a machine auction listing

- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/engine/observe.ts` (`SalesObservation.machineAuctions`),
  `src/farmbench/engine/observe-views.ts` (machine auction block builds the compact
  rows), `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_FLOOR` now
  contains `machineAuctions`).
- **Evidence**: probe `OBS_AND_AUTHORITY.obsMachineAuctions` shows the live
  `MA-planter_8row-0` row (status, reserve, hammer, reserveMet, enabling tool)
  even though the budgeted `sales.auctions` block is still pruned
  (`salesCharLength` 10,941). Regression test
  `get_observation surfaces a live listing and the authority estimate`.
- **Behavior**: the compact `sales.machineAuctions` rows are a floor slice and
  always survive the 10,000-char sales budget; the full `sales.auctions` block
  remains budgeted.

### F2 (High) — Observation hammer estimate is uncapped and disagrees with settlement

- **Status**: Implemented and verified.
- **Files/symbols**: `machineryAuctionQuoteFor` moved into
  `src/farmbench/engine/machinery.ts` (engine authority, re-exported from
  `tools/registry/machinery-auction.ts`); `observe-views.ts` now calls it;
  `quotes.ts#get_auction_quote` and `machinery-auction.ts` settle call the same
  helper.
- **Evidence**: probe `OBS_AND_AUTHORITY.observationEqualsSettlement: true`
  (`quoteGrossCents` 735,675 = `settleGrossCents` 735,675); the old
  observation path over-stated `grain_truck_25t` at 626,538 vs the settled
  181,500. Regression test above.
- **Behavior**: the observation mark now uses the capped settlement authority
  and publishes `cappedByAuthority`, `authorityCeilingCents`, `wearPct` and
  `agingPct`.

### F3 (High) — Opening-fleet disposal books full proceeds as gain, credits no equipment

- **Status**: Implemented and verified (already corrected in-tree by the prompt-48
  `machineBookValueCents` single-argument basis; confirmed no regression).
- **Files/symbols**: `src/farmbench/engine/machinery.ts#machineBookValueCents`
  (basis = `purchaseCostCents ?? fullConditionValueCents`), consumed by
  `settle_machine_auction`.
- **Evidence**: probe `OPENING_DISPOSAL_ACCOUNTING` — `proceedsCents` 698,605,
  `bookCents` 1,538,462, `gainCents` 0, `lossCents` 839,857, `equipment` ledger
  −1,538,462. Regression test
  `opening-fleet disposal credits equipment against the machine basis`.

### F4 (Medium) — Undelivered machines can be listed and sold at auction

- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/tools/registry/machinery-auction.ts` — added
  `undeliveredMachineRefusal` and `machineDelivered` gates to
  `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction`
  (leased check stays ahead of the delivery gate). Returns
  `MACHINE_NOT_DELIVERED` with `availableDay`/`availableYearIndex` and
  `enablingTool: 'cancel_machine_order'`.
- **Evidence**: probe `DELIVERY_GATE` — day 1 `MACHINE_NOT_DELIVERED`, day 8
  (`availableDay: 8`) `OK`. Regression test
  `an undelivered machine cannot be listed until its delivery day`.
- **Behavior**: the earlier "purchased subsoiler sold on day 1" control in the
  original `probe-auction-edge.seed1.ts` is now refused at listing; that control
  depended on the F4 defect.

### F5 (Medium) — Age input is inert for the opening fleet

- **Status**: Implemented and verified.
- **Files/symbols**:
  - `src/farmbench/engine/scenario.ts` — opening fleet now stamps
    `acquisitionYearIndex = -machineAgeYears(engineHours)` and
    `acquisitionDay = 1`.
  - `src/farmbench/engine/machinery.ts#machineAgeYearsAt` — acquisition ordinal
    arithmetic tolerates the prior-year offset.
  - `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` — drops the
    neutral-0 special case and uses `machineAgeYearsAt`, matching the resale / NAV
    age authority (unstamped machines still fall back to the hours proxy).
  - `src/farmbench/engine/machinery-system.ts` — nightly pass refreshes
    calendar-stamped resale marks from the as-of clock.
- **Evidence**: probe `OPENING_AGE_LIVE` — `utility_tractor_75` stamped
  `{-3, 1}`, `agingPct` 0.15 at year 0 and 0.35 at year 4, `grossCents`
  358,358 → 68,378 (`ageMovesHammer: true`). Regression test
  `opening-fleet acquisition stamps make calendar age move the hammer`.
- **Behavior**: opening-fleet hammer and NAV now age on the calendar with the
  hours-proxy baseline; unstamped machines resolve age from engine hours in
  both the auction and resale paths.

### F6 (Medium) — Relist does not advance the sale day; same-day relist repeats

- **Status**: Implemented and verified.
- **Files/symbols**: `MachineAuctionListingState.relistCount` in
  `state/foundation-seams.ts` (validated in `invariants-foundation.ts`);
  `relist_machine_auction` increments it; `auctionRealisedGrossCents` folds
  `relistCount` into the `machinery.auction` RNG coordinate
  (`<machineId>#relist-N`); `machineryAuctionQuoteFor`, `get_auction_quote` and
  the observation rows thread the live listing counter.
- **Evidence**: probe `RELIST_REDRAW` — failed gross 735,675, same-day relist
  gross 689,850, `relistCount: 1`, `freshDraw: true`. Regression test
  `same-day relist draws fresh and relistCostCents tracks the listing`.
- **Behavior**: a relist now produces a genuinely new hammer draw without
  requiring the clock to advance.

### F7 (Low) — Generated input schemas are global fallback unions

- **Status**: Implemented and verified.
- **Files/symbols**: explicit `inputSchema` added to
  `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`
  (`tools/registry/machinery-auction.ts`) and `get_auction_quote`
  (`tools/registry/quotes.ts`). `list_machine_auction` now accepts and echoes
  `priceCents` (plus the other dealer price labels) through `ignoredArgs`
  instead of a hard validation error; `machine_id`/`reserve_price_cents` and
  `listing_id` aliases are read by the handlers.
- **Evidence**: probe `SCHEMA_AND_IGNORED_PRICE` — list/settle schemas contain
  only the 15/13 handler/price-echo properties (no `commissionBps`,
  `priceCentsPerBu`, `transport_cents`); `listIgnoredArgs: ["priceCents"]`;
  `get_auction_quote` exposes exactly `machineId`, `machine_id`, `head`,
  `speciesId`, `species`, `herdId`, `herd_id`, `reserveBasis`. Regression test
  `auction schemas are narrow and list echoes a forged price`.
- **Behavior**: the advertised schemas now match the handler reads; caller
  price labels are echoed, never priced.

### F8 (Low) — Observation `relistCostCents` is a constant, not listing state

- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/engine/observe-views.ts` publishes
  `listing.relistCostCents ?? 0` instead of `AUCTION_RELIST_COST_CENTS`.
- **Evidence**: probe `OBS_AND_AUTHORITY.failedRelistCost: 7500` after the failed
  settle, and the opened row reports `relistCostCents: 0`. Regression test above.
- **Behavior**: the observation reflects the listing's actual accumulated fee.

### Stage-1 fix 3 — `get_machinery_status` auction block

- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/tools/registry/machinery.ts`
  (`get_machinery_status` machine rows now carry `auction`: live listing id,
  status, reserve, `hammerEstimateCents`, `uncappedHammerEstimateCents`,
  `cappedByAuthority`, `authorityCeilingCents`, `wearPct`, `agingPct`,
  `reserveMet`, `relistCostCents`, `relistCount`, `enablingTool`).
- **Evidence**: probe `OBS_AND_AUTHORITY.statusAuction` matches the quote and
  listing. Regression test above.

### Stage-2 fix 3 — Expose wear saturation and authority cap

- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/engine/transaction-friction.ts` exports
  `APPRAISAL_WEAR_HOURS_SCALE` (5000), `APPRAISAL_MAX_WEAR_PCT` (0.6),
  `appraisalWearPct` and `appraisalAgePct`; `machineryAuctionQuoteFor` exposes
  `wearPct`, `agingPct` and `authorityCeilingCents`; `get_auction_quote` and
  both settle payloads publish them.
- **Evidence**: probe `OBS_AND_AUTHORITY.quoteFields` and regression test.

### Notes on determinism / golden/reference artifacts

- Base auction draws (relistCount 0) use the same RNG coordinate as before, so
  deterministic seed-1 replays are unchanged. Opening-fleet resale marks keep
  their hours-proxy basis at year 0 (the acquisition stamp reconstructs the same
  age), so no golden/reference artifact needs regeneration for the opening state.
- The pre-existing `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts`
  BT-02/BT-04 failures and `tests/unit/engine/p0-observation-exposure.test.ts`
  grain-lot/parked-order quoting failures are unrelated to this report's scope
  and were left untouched.


