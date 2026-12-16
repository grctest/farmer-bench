# Stage 1 — Identity and terms (option)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `open_option` (order 121, domain `options`, phase `*`) and `get_options` (order 204) in `src/farmbench/tools/registry/advanced-systems.ts` | Pass |
| Catalog premium | `#optionCatalogPremiumCentsPerUnit` = `max(1, round(strike × contract.premium_pct / 100))`; default volatility 20 in `#quoteOptionPremiumCents` | Pass |
| Expiry from engine | `#optionContractExpirySeries` resolves the catalog month/day in the current crop year, rolling forward after expiry; a caller may shorten but never extend | Pass |
| Caller premium/vol/exercise rejected | `open_option` echoes `volatilityPct`, `exercise`, sale-price aliases and a non-settlement `floorPriceCentsPerUnit` in `ignoredArgs` | Pass |
| Status readout | `get_options` publishes positions, strikes, expiries and marks | Pass |

Trace: `open_option` → `#openOptionPosition`. No finding.
