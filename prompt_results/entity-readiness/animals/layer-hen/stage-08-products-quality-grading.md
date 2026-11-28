# Stage 8 — Products and quality grading

Verdict: partial. Evidence: source-verified.

Eggs accrue at Night (`livestock-tick-helpers.ts:549-557`) and are booked by `collect_eggs` (`species-husbandry.ts:233`); catalog base price 320¢/dozen (`catalog/data/products/livestock.json`), and dozens are integer-converted through the sale paths (`registry-livestock-sales.ts` / `registry-livestock-depth.ts`). Range eggs carry the 1.12 premium via `eggPremiumMultiplierFor` (`housing.ts:288`, consumed at `registry-livestock-sales.ts:252-253`); caged eggs do not.

Spent hens are priced at 150¢/head (`spent-hens` catalog row) through `send_to_processing` (`lat.md/livestock-systems.md:61`), which applies the same withdrawal/quarantine gates as `sell_product`. `processorDeliveryAcceptance` (`livestock-processing.ts:738`) derives grade from persisted state and caller grade arguments are ignored (`:723`).

Gap (L-F2): `get_herd_status` publishes `dailyOutput = enterpriseDailyOutput(...)`, a flat 0.85×head figure that does not reflect photoperiod, molt, health or collection state — the agent cannot see the realizable dozens before collecting.
