# Stage 1: Orientation

Do observation and channel reads expose headline premium, standing, remaining capacity and gate status?

## Design intent

lat.md/marketing-channels#Direct channels: direct/CSA/food-hub trade premium for labour and standing; lat.md/compliance-trade#Certifications gates a channel.

## Source-verified evidence

- `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:335`) is the channel sale tool; `get_market_standing` (`:311-316`) exposes per-buyer score/blacklist/direct sales; catalog channels come from `context.catalog.markets.channels` (`:385-387`).
- Channel rows in `src/farmbench/catalog/data/markets/markets.json:54-163` carry `price_premium_pct`, `daily_capacity_units`, `labour_minutes_per_unit` and `requires_certification` (`food_hub` → `local_csa` at `:160`); loaded by `src/farmbench/catalog/markets.ts:16`.
- Observation surfaces sale opportunities with `enablingTool` (`src/farmbench/engine/observe-views.ts:522,679,3422`); `remainingCapacity` is returned by `sell_direct` (`:879-882`, `:1063-1066`).
- The `CERTIFICATION_REQUIRED` rejection (`:439-446`) returns `required` but no `enablingTool`, unlike buyer-standing/grade blocks (`:353-382`).

## Verdict

PARTIAL — premium/capacity/standing visible; certification rejection omits the enabling tool.

## Finding (LOW)

A certification-gated channel tells the agent what is required but not which tool satisfies it.

**Evidence:** market-channels.ts:439-446

**Fix:** Add `enablingTool: 'apply_certification'` (and the exact certification id) to the `CERTIFICATION_REQUIRED` data block.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
