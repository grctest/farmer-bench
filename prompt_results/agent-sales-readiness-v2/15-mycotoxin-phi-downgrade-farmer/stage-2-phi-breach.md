# Stage 2 — PHI breach

Check: Trace `phiViolated`; does harvesting inside the interval actually flag the lot and block or penalize its sale?

## What works

PHI is enforced at harvest: `src/farmbench/engine/crop-completion.ts:1695-1719` scans completed spray work orders and sets local `phiViolated = true` when `daysSince < label.phiDays`; the lot grade becomes `sample` (`:2230-2231`) and `harvestReport.phiViolated` is persisted (`:2275`). `readGrainLotQuality` reads it (`harvest.ts:649,681`). `sample` carries a 0.15 haircut (`grade-discounts.ts:45`), applied by `qualityAdjustedPriceCents` in `settledLotPriceCents` (`market-sale-paths.ts:215-218`). [[lat.md/compliance-trade#Application label checks]]

## What is broken or missing for an AI agent

Citation drift: `phiViolated` is a local variable in `crop-completion.ts`, not an exported `crop-completion.ts#phiViolated` helper. The sale is **penalized, not blocked** — an agent expecting a rejection code will instead see a lower payable price.

## How to fix

Document penalty-as-grade in `lat.md/compliance-trade.md` and cite `crop-completion.ts:1698-1719,2230-2231` rather than a nonexistent symbol.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
