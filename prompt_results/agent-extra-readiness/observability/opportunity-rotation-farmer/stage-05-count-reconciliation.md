# Stage 5 — Count reconciliation

**Claim under test:** does the documented opportunity count match the source?

**Source-verified.** `lat.md/tools.md#Observations` (line 30) states: "A bounded `opportunities` list (up to four) comes from `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`". The source constant is `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES = 8` (line 58), used by `selectObservedOpportunities` line 623. No other cap of four exists in the build path.

**Runtime-probed.** `--seed 1`, canonical opening: `Observation.opportunities.length === 8`. Pivot state: also 8. This is a direct contradiction of the doc's "up to four".

**Verdict:** FAIL on documentation accuracy; source behaviour is internally consistent. Finding F1 (Medium).
