# Findings and fixes — Market-data terminal (`market_terminal`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- RESOLVED-S1/S2/S3 hold: `marketSensorMultiplier` is source-bound for farm-wide terminals and a fresh price signal is capped at `ADVICE_SALE_PRICE_CAP_BPS`; MD-03 drift corrected — `automation-assets.ts#sellAutomationAsset` is exposed at `tools/registry/operations.ts:932`; purchase price derives from catalog cost and hidden price is never published.

## Open findings

### MD-01/YM-02 — Medium — Duplicate active-sensor installs are not refused

source-verified. `info-sensors.ts#duplicateActiveSensor` is exported but a source-wide search finds no live caller in `buy_sensor` (`tools/registry/info-economy.ts`), so buying a second active sensor of the same kind/scope is not refused.

**Fix:** Call `duplicateActiveSensor(state, kind, fieldId)` in `buy_sensor` before the cash debit and return a specific `DUPLICATE_SENSOR` code.

**Positive regression:** A second active install of the same kind/scope is refused with `DUPLICATE_SENSOR` and no cash moves.  
**Negative regression:** A distinct kind or field scope installs normally; a forged scope cannot bypass the check.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — catalog acquisition, noise authority, decision reach, once-only settlement and NAV residual are source-present; duplicate active installs are not refused because `duplicateActiveSensor` has no live caller, and economics were not runtime-probed.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
