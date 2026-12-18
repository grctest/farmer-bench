# Stage 2 - Age proxy

**Question:** `machineAgeYears` - does it derive age from hours, and is the result used anywhere beyond display?

**Status: works.** The hours proxy is a real valuation input, not a label.

## What the docs promise

`lat.md/machinery-labor.md#Acquisition and auctions` says auction outcomes depend on `machineAgeYears`. `lat.md/scoring.md#NAV and outcomes#Single-authority valuation adjustments` says the machinery NAV bucket reads the recorded resale written by `withRecomputedResale`, and that the as-of sale quote applies hours/age depreciation.

## What the code does (live chain)

- `src/farmbench/engine/machinery.ts#machineAgeYears` (`machinery.ts:1844-1850`) is `floor(engineHours / 1000)`, 0 for null, and throws on negative/non-finite hours.
- `src/farmbench/engine/machinery.ts#machineAgeYearsAt` (`machinery.ts:1859-1890`) prefers a persisted acquisition date and otherwise falls back to `machineAgeYears`.
- Live chain into NAV: `realisticResaleValueCents` (`machinery.ts:580-595`) passes `machineAgeYears` when no `asOf` clock is supplied -> `withRecomputedResale` (`machinery.ts:561-574`) stores `resaleValueCents` -> `src/farmbench/engine/scoring.ts#collectRawSums` sums it into the machinery bucket (`scoring.ts:780-783`).
- Live chain into settlement: `auctionRealisedGrossCents` (`machinery.ts:1987-1991`) computes `ageYears` via `machineAgeYearsAt` and multiplies `ageFactor` into the hammer; it is called by `settle_machine_auction` (`machinery-auction.ts:214`), `get_auction_quote` (`quotes.ts:559`) and the observation preview (`observe-views.ts:1509`).
- Live chain into tool readouts: `get_machinery_status` (`machinery.ts:817`) and `sell_machine` result (`machinery.ts:1598`) both report `machineAgeYearsAt(machine, state.clock)`.

## What works

- The proxy is consumed by real cash and NAV paths, not only by a display field. A 3,200-hour tractor is age 3, so the auction age factor is 0.88 and the appraisal aging term is 0.15.
- `machineAgeYearsAt` is the better authority where an acquisition date exists (bulk tanks get one at purchase, `machinery.ts:1205-1210`) because an idle machine still ages.

## What is broken or missing for an AI agent

1. **Two age bases coexist.** NAV writes call `withRecomputedResale` without a clock (all call sites except `events.ts:1037`), so persisted resale uses the hours proxy; `sell_machine` and the auction pass `state.clock`, so they use calendar age when stamped. `get_machinery_status` reports `saleQuoteCents: machineSaleQuoteCents(machine)` without the clock (`machinery.ts:816`) while `sell_machine` uses `machineSaleQuoteCents(machine, state.clock)` (`machinery.ts:1522`) - the same tool family quotes the same machine two ways.
2. **Most machines never get a calendar age.** Only bulk tanks are stamped at purchase (`machinery.ts:1188,1207`); the opening fleet has no acquisition stamps (`src/farmbench/engine/scenario.ts:587-620`). So `AUCTION_AGE_DEPRECIATION_PER_YEAR` is really an hours-depreciation curve for almost the whole fleet, despite the name.
3. **Whole-year granularity.** `floor(hours/1000)` means 999 hours is age 0; the source comment calls it "provisional", with no test or band tying it to real hours-per-year data.

## Fixes

- Introduce one `machineAgeYearsFor(machine, clock)` used by `realisticResaleValueCents`, `machineSaleQuoteCents`, `auctionRealisedGrossCents` and every readout; stop calling `withRecomputedResale` without the clock on live writes.
- Stamp `acquisitionYearIndex`/`acquisitionDay` on the opening fleet in `src/farmbench/engine/scenario.ts#buildStartingState` (or record an explicit `ageBasis: 'hours-proxy'` on the machine) so the agent can tell which basis a mark used.
- Publish the basis next to `estimatedAgeYears` in `get_machinery_status`.

## Evidence

| Claim | Evidence |
|---|---|
| Hours proxy feeds NAV | source-verified: `machinery.ts:580-595` -> `561-574` -> `scoring.ts:780-783` |
| Hours proxy feeds auction | source-verified: `machinery.ts:1987-1991` -> `machinery-auction.ts:214` |
| Two age bases | source-verified: `machinery.ts:816` vs `1522`; `withRecomputedResale` callers |
| Only bulk tanks stamped | source-verified: `machinery.ts:1188,1207`; `scenario.ts:587-620` |
