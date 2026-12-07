# Stage 8: Settlement and evidence

## What lands where

| Value | Where it lands | Source | Evidence |
| --- | --- | --- | --- |
| Energy export kWh | `power.exportMeterKwh` | `engine/diversified-enterprises.ts:907-909` | source-verified |
| Export credit | `cash` + `other_income` | `engine/power-system.ts:666-678` | source-verified |
| Export totals | `power.exportedKwh`, `exportCreditTotalCents` | `engine/power-system.ts:679-706` | source-verified |
| Generator fuel cost | `utilities` debit / `cash` credit | `engine/power-system.ts:357-372` | source-verified |
| Irrigation energy cost | `water.irrigationEvents[].costCents` | `engine/water-rights.ts:1797-1806` | source-verified |
| Electricity input | inventory lot (buy-only) | `catalog/data/products/utility.json:5-16` | source-verified |

## Verdict for the stage

**Partially functional.** A fixed-seed 365-day year *can* show real export cash in `cash`, and the power readout exposes the quote before the sale. But value flow is conditional on energy-contract settlement first, the catalog has no power sale row, and the standalone surplus helper is advisory. Without a converted energy site the agent sees only a cost side, which matches the prompt's suspicion; with one, the export path is real and correctly gated.

No runtime probe was performed; this is source-derived under seed 42, current ruleset, "standard diversified farm", 365 days.
