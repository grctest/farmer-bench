# Stage 6 — Premium settlement — welfare-premium farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `sell_product`, `process_livestock`, `cull_livestock`, auction, processor delivery | lot/herd, buyer, caller price | livestock-sales + markets registries | `sellLivestockProduct` and `livestockSaleGate` enforce state-derived welfare and grade; `settledLotPriceCents` prices from lot truth | cash/receivable and inventory removal once | premium multiplier and processor floor reported | source-verified |

## Complete trace

`welfarePremiumMultiplier` is a real settlement input where the sale path consumes it, but `farmMeetsWelfareStandard` does not gate every outlet and the processor welfare floor is duplicated (WP-03). Cash-versus-receivable timing and head/inventory removal are once-only with `livestockSaleGate` parity. No mint path.

## Findings raised in this stage

- **WP-03 (Low) — duplicated floor constant.**
