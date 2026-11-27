# Stage 7 — Profit (welfare-premium farmer)

**Stage verdict: Not verifiable.** Welfare premium and care mechanics are source-verified as live. Premium economics are not measured by a real counterfactual and were not runtime-probed.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Does welfare score change a sale price? | `welfarePremiumMultiplier` consumers at `registry-livestock-sales.ts:827`, `livestock-processing.ts:771,854` | source-verified | Yes |
| Does care feed cost cash? | `care.ts#creditCareReserves:456-520` | source-verified | Yes (WP-01 closed) |
| Is there a real welfare counterfactual? | `lifecycle-drivers-environmental.ts:1191` `marketLens('24-welfare-premium-farmer', 'market.corn premium', 555, 300, ...)` | source-verified + committed-artifact | No; sets price by fiat |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Seed 1 unprofitable generically |

## Complete trace

`scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) sees premium cash through the ledger, but the published welfare lens transforms `market.corn premium` rather than invoking `welfareBand`/`farmMeetsWelfareStandard` and a welfare-gated sale. A careful-vs-neglected care-and-sale cycle crossing a year boundary was not executed, so the premium net of care/housing/transport cost cannot be asserted.

## Findings raised in this stage

- **WP-02 (High, design):** missing real welfare-premium counterfactual; see findings-and-fixes.md.
