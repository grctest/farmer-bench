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

