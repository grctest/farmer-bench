# Stage 6 — Premium settlement (v4)

**Works.** Welfare premiums reach cash on live product sales (`tools/livestock/registry-livestock-sales.ts:532-547,908`) and processor paths (`engine/livestock-processing.ts:345-372`). `sell_product` and `send_to_processing` are reachable and post balanced ledger entries; caller price overrides are ignored on livestock products.

**Fixed (WP-04).** The processing path now imports the canonical `WELFARE_MINIMUM_STANDARD`/`welfarePremiumMultiplier` (`engine/livestock-processing.ts:13-14,32,372`) instead of its own literals. Residual: `engine/livestock-health.ts:269` still hardcodes `PROCESSOR_WELFARE_MINIMUM = 50`.

**Still open (WP-08).** Processor pickup outcome is still driven by average herd `healthPct`, not the welfare index (`engine/livestock.ts:555-571`). Source-verified, runtime not re-probed.
