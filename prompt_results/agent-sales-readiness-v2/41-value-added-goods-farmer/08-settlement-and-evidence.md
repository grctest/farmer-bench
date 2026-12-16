# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A finished-good sale posts cash through `sellSpotLot`, consumes the processed lot and updates elevator standing (`markets.ts:240-270`), so cash, inventory and standing move in-season. Processing itself transfers livestock/crop value into inventory with a recorded conversion gain/loss (`lat.md/livestock.md:19`).
- **source-verified** Expired batches are refused before any posting, so spoilage is a real loss (the batch stays unsellable), not a cosmetic label.
- **committed-artifact** `lat.md/enterprise-economics.md` and the value-added observation slice document the processing lines; the lifecycle lens `saleLens('41-value-added-goods-farmer', 'processed lot value', {valueCents:130000, grade:'A'}, {valueCents:35000, grade:'processing'}, ['value-added','raw'], 500, 300)` exists (`lifecycle-drivers-environmental.ts:1390-1400`).

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the value flow is traced from the code.
- **source-verified** The register price has no calibration band, so "published price" is engine policy rather than a calibrated market value.

Verdict: real cash and real spoilage rejection; the weak points are lot selection and price provenance.
