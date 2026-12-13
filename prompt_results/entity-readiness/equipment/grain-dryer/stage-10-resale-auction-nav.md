# Stage 10 - Resale, auction and NAV

Verdict: **Partially functional** (source-verified). Finding GD-06.

## Claim under test

The dryer is a fixed asset whose resale follows condition. `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers of a sell/disposal action; price comes from source truth, not a caller label; cash and NAV post once; a worn/failed dryer is worth less; disposal removes the asset and the controller together; `scoreFarmRun` counts the dryer and any outstanding fuel liability.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Dryer resale | `machinery.ts#dryerResaleValueCents` 2145-2160 uses `resaleValueAtCondition` on `fullResaleValueCents` (or zero) | source-verified |
| Dryer settlement | `#dryerAuctionSettlement` 2163-2167 = `auctionSettlement(dryerResaleValueCents(dryer))` (3% + 15,000c) | source-verified |
| Disposal writer | `#withDryerDisposed` 2174-2179 removes `state.dryer` | source-verified |
| Tool caller | **None** in `src/` - the three functions are referenced only by tests | source-verified |
| NAV | `scoring.ts` has no `dryer` bucket; the dryer is not counted | source-verified |
| Controller coupling | `buy_automation` installs the controller independently; disposal does not remove it | source-verified |

## GD-06 (High): no disposal action and no NAV entry

The disposal seam exists (`dryerAuctionSettlement` + `withDryerDisposed`) but no tool calls it, and `scoreFarmRun` never counts `state.dryer`. Even a snapshot containing a dryer cannot be sold through the dispatcher, and its value never appears in NAV. The `grain_dryer_controller` is a separate automation asset, so "disposal removes the asset and the controller together" is not implemented.

Fix: add a `sell_dryer`/disposal action that settles `dryerAuctionSettlement` through the ledger and calls `withDryerDisposed` (also clearing the controller), and add the dryer's resale to `collectRawSums`/NAV. Positive regression: selling the dryer posts net proceeds once and removes both asset and controller. Negative: a second sale returns `UNKNOWN` and posts nothing.

## Notes

- No caller-supplied price is read even in the unwired helpers - the basis is condition-derived.
- A worn dryer would fetch less because `resaleValueAtCondition` is linear in condition, but nothing wears it (GD-05).
