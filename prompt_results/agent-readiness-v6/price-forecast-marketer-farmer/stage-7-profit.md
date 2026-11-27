# Stage 7 — Profit (price-forecast marketer farmer)

**Stage verdict: Not verifiable.** Technical support for the sale and timing mechanics is source-verified. Persona-specific economics are not: no fixed-seed run was executed, and the committed lens is an explicit price proxy.

**Recorded context (not probed):** seed example `1`, ruleset `standard`, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Does forecast accuracy change cash or NAV? | `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport`; consumers in `info-value.ts`/`info-economy.ts` only | source-verified | No; advisory only |
| Does a report day move prices? | `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`, live at `finance-system.ts:148` | source-verified | Yes, once per report/year when opted in |
| Does a price signal move a sale? | `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`, live at `markets-tool-sell-spot.ts:570` | source-verified | Yes, capped at `ADVICE_SALE_PRICE_CAP_BPS`=100 (1%) |
| Does the persona have a persona-specific counterfactual? | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1069` `marketLens('price-forecast-farmer', ... 530, 315, ...)`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Only a proxy that sets corn price and reads cash; accuracy is not exercised |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Reference seed 1 unprofitable; seeds 2–3 profitable; not persona-specific |

## Complete trace

`scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) computes holding and forced-liquidation NAV at opening and terminal from ledger, inventory, herds, machinery and state seams. It does not read forecast submissions, calibration reports or marketing-plan coherence. Cash and receivables from `sell_spot`, elevator settlement and forward contracts post through `postLedgerEntry` (`src/farmbench/engine/ledger.ts:141`) once per settlement marker; NAV therefore reflects realized sales but not the accuracy of the prediction preceding them.

No accurate-vs-inaccurate-vs-no-information control was run, so the economic separation requested in stage 7 cannot be reported. The honest conclusion is: timing support is technically live, forecast-driven persona profitability is **not established**.

## Findings raised in this stage

- **PFM-08 (High, design):** missing persona-specific counterfactual; see [findings-and-fixes.md](findings-and-fixes.md).
