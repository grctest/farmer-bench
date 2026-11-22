# Stage 6 — Forecast-driven sale

Can the agent act on its forecast and realize a different sale price?

## Intent (docs)

[[lat.md/marketing-channels#Marketing plans]] groups plans, forecast submissions and forward/spot channels as one marketing system; [[lat.md/marketing-channels#Forward contracts and collections]] describes price-locking tools. The persona "submits price forecasts with intervals, reads calibration, and sells when the forecast favours a later or earlier date" (prompt §2). That requires a route from a submission to a timed sale whose price differs because of the forecast.

## Reality (code)

**No such route exists.** The live sale surface (`src/farmbench/tools/registry/markets.ts`) offers `sell_spot` (`:160`, `phase: 'E'`), `place_limit_order` (`:763`), `sign_marketing_contract` (`:793`), `price_hta` (`:927`), `sell_forage` (`:945`), `sell_product` (`:1033`), `buy_futures` (`:1183`), `close_position` (`:1292`). None accepts a forecast id, variable, value or interval; none reads `info.forecastSubmissions` or `state.forecasts`. Timing is under agent control in the trivial sense that `sell_spot` can be invoked on any evening, but the engine has no forecast-gated action and no mechanic that changes the quote because a forecast was made.

**The plan's target price is inert.** `MarketingPlanCrop.targetPriceCentsPerUnit` (`src/farmbench/engine/info-state.ts:106-116`) is validated and stored (`marketing-plan.ts:46-61`, `tools/registry/info-economy.ts:183-215`) but `evaluateMarketingPlan` (`marketing-plan.ts:126-198`) scores only acreage match (`:137-155`), sale/contract shares (`:159-164`) and strategy mismatch (`:165-174`); the target is not in `MarketingPlanCropScore` (`:104-112`) or the returned evaluation (`:187-197`). A full-tree search of `src/**/*.ts` finds the target only in state shape, validators, an invariant (`invariants-sensing-marketing-water.ts:269-270`) and an observation echo (`tools/registry/info-records.ts:128`) — never in a sale or settlement path.

**Sale quoting is engine-derived.** `sell_spot` rejects a caller price (Stage 7) and uses the market close. So even if an agent "believes" a higher price, it cannot pass that price to the ledger; it can only wait for the seeded path to move. With weather-only calibration there is no legitimate forecast of that movement.

**No scoring/standing link.** `buildObservation` carries no forecast state (Stage 1); no result code, notice or buyer-standing field is produced by submitting or satisfying a forecast. `[[lat.md/runner-scripts]]` confirms `oracle_partial` has no forecast-access hook.

## Runtime evidence

No probe possible (Stage 1). Caller absence is a traced static fact; no seed is needed to show that no sale handler reads a submission.

## Works / broken / missing

- **Works:** spot, contract, futures and direct sale tools settle real cash/receivables against engine quotes; an agent can choose *when* to call them.
- **Broken:** the documented forecast→sale decision has no implementation, so a forecast cannot change a sale price or date in any system-enforced way.
- **Missing:** a forecast-gated sale action, submission→sale linkage (e.g., memo with submission id), and use of the plan target price as a threshold checked against the engine quote.

## Fixes

See F-05 and F-06 in [findings-and-fixes.md](findings-and-fixes.md).
