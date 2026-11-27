# Findings and fixes — cull-cow-sale farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — HIGH: observation quote and enabling tool diverge from the sale path
`src/farmbench/engine/observe-views.ts:866-870` publishes `readQuoteCentsPerHead = standing*(100-monthsLate)` and `enablingTool: 'send_to_processing'`; settlement uses `cullPriceCurve` and `manage_livestock action:sell` (`registry-livestock.ts:2211-2223,2502`). **Fix:** call `cullQuoteForHerd` in the observation slice and advertise the sale action.

## F-02 — HIGH: two cull outlets price and reward differently
`sellLivestock` (`registry-livestock.ts:2151-2426`) applies class curve, commission, welfare payout and `recordSaleReputation`; `cull_livestock` (`animal-care.ts:855-960`) applies only `defaultCullPriceCentsPerHead` at `:929`, fixed standard transport and no reputation. **Fix:** funnel `cull_livestock` through `cullQuoteForHerd` and shared settlement, or retire one tool.

## F-03 — MEDIUM: transport mortality reported, not settled
`registry-livestock.ts:2421` echoes `transportMortalityHead`; mutation at `:2364-2371` removes only sold head. `transportWelfare` (`livestock-welfare.ts:340-358`) can produce deaths. **Fix:** deduct mortality in the same write and route to disposal, or relabel as estimate.

## F-04 — LOW: standstill/withdrawal not pre-observable
`slices.culls` (`observe-views.ts:859-871`) omits gate results although `livestock-sale-gate.ts:274-397` blocks. **Fix:** add `gateCode`/`daysRemaining` from `liveHeadSaleGateBlock`.

## Verified working (not findings)
All four named helpers have live settlement callers; caller prices rejected; cash, herd value and reputation mutate (stages 3-7).

## Runtime status
`[RP]` No probe executed; see Verification boundary in README. All findings `[SV]` with exact file/line chains.
