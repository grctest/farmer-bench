# Stage 1 — Orientation

**Works (source-verified + runtime-probed).** `get_market_channels` (`src/farmbench/tools/registry/market-channels.ts`) returns every catalog channel with `price_premium_pct`, `effectivePremiumPct`, `daily_capacity_units`, `remainingCapacity`, `soldToday`, `gateSatisfied`, `saleUnit`, `enablingTool` and `provenance`. At seed 1 the observed payload included:

- `direct_csa`: premium 22%, capacity 600 bu, remaining 600, `gateSatisfied:true`, `enablingTool: sell_direct`.
- `food_hub`: premium 8%, capacity 2500, `requires_certification: local_csa`, `gateSatisfied:false`, `enablingTool: sell_direct`.
- `direct_local`: premium 0, no declared capacity; `florist_direct` (18%, bunches) and `oil_crush` (4%, lb) also present.

`get_market_standing` (`runtime-probed`) returns `counterpartyStanding` and `directSales` maps, so prior standing is observable. `buildObservation` (`src/farmbench/engine/observe.ts`) carries sale-opportunity slices with enabling tools; the tool fallback register (`src/farmbench/tools/input-schema-fallbacks.*`) supplies provider arg keys for these reads.

**Broken / missing.** The read reports `gateSatisfied` but does not name the missing certification in its data (only the catalog `requires_certification` field), and the all-direct-rows provenance is provisional (finding F-03). No orientation blocker in this stage.

**Fix.** Surface `requiredCertification` alongside `gateSatisfied` in the channel read; see F-03 for provenance labelling.

Grounding: `lat.md/marketing-channels.md#Direct channels`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`.
