# Stage 6 — Experiments (v4)

**Works.** Strip trials can be designed with cost and owner hours, and the read tools expose `stripTrialEstimate` (`src/farmbench/tools/registry/info-economy.ts`, `info-value.ts`). `settleStripTrialsNight` (`src/farmbench/engine/strip-trials.ts:260`) now has a live caller: `src/farmbench/engine/finance-system.ts:55,142` invokes it at night settlement — this closes v3 PA-13, which had reported the estimate stuck at `null` inside the scored horizon.

**Caveat.** The night hook was verified by source call-site inspection, not re-probed at runtime. Whether the settled estimate is consumed by planting/variety decisions for the *next* year remains a product-level question outside a single 365-day run.

**Fix (residual).** Expose the settled values through the read tools and let planting/variety selection consume them in a multi-year context.
