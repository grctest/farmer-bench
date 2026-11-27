# Stage 5 — Bunching labour

Bunching labour must be posted against cash as the real cost of cutting, bunching and delivering, and the hourly constant must trace to a loaded wage rather than a dead literal. The posting is real; the rate is a literal.

## What works

- `directLabourCostCents(minutesPerUnit, quantity, hourlyCents = DIRECT_LABOUR_CENTS_PER_HOUR)` returns `round(minutes × quantity × hourly / 60)` with validation (`direct-channels.ts:61-76`). The default rate is 1,800 cents/hour (`:12`).
- Both direct-sale branches call it: livestock at `market-channels.ts:597` and ordinary lots at `:781`.
- The cost is a balanced `labor` debit / `cash` credit posted after settlement (`market-channels.ts:803-828`), with an `INSUFFICIENT_FUNDS` guard that rolls back to `preAuditState` (`:782-788`). It is also reported in the result as `labourCents` (`:874`).
- The same constant is reused by automation (`automation.ts:158`) and agritourism (`diversified-enterprises.ts:494`), so it is a shared rate, not a per-tool invention.

## What is broken or missing for an AI agent

- **The rate is a code literal, not a loaded catalog wage.** `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` at `direct-channels.ts:12` is labelled "Published provisional hourly cost" but appears nowhere in `catalog/provisional.ts#PROVISIONAL_REGISTER`, `catalog/source-register.ts#SOURCE_REGISTER` or `catalog/data/labour/labour.json`. There is no provenance row an agent can read to confirm the wage (F-06).
- No flower-specific `labour_minutes_per_unit` exists: the only values are 1.5 (`direct_csa`, `markets.json:82`) and 0.25 (`food_hub`, `:108`), both grain/pumpkin/potato outlets. Cutting, bunching and delivering stems has no published minutes-per-bunch.
- The ordinary crop branch reports **gross** channel revenue in `revenueCents` (`market-channels.ts:888`) while the livestock branch reports net (`:725`); an agent comparing branches sees inconsistent economics.
- Labour is charged after the sale inside a `try` block (`:789-902`); an exception in the labour ledger rolls back the sale by returning `preAuditState` (`:896-901`), which is correct but means a labour bug can silently void a valid sale.

## How to fix

1. Move the 1,800¢/hour rate into a catalog wage record with provenance and load it in `directLabourCostCents` instead of the default literal (`direct-channels.ts:12,64`).
2. Add `labour_minutes_per_unit` for the florist channel, denominated per bunch, in `markets.json`.
3. Report `netRevenueCents = revenueCents - labourCents` consistently on both branches at `market-channels.ts:725,888`.

## Evidence

- `src/farmbench/engine/direct-channels.ts:12,61-76`; `tools/registry/market-channels.ts:597,781,782-788,803-828,874,888,896-901`; `engine/automation.ts:158`; `engine/diversified-enterprises.ts:494`; `catalog/data/markets/markets.json:82,108`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'direct_csa', crop: 'pumpkin', quantity: 100 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `cash + sale.revenueCents` then `cash − round(1.5×100×1800/60) = −4,500¢`, balanced by `labor` debit, at `market-channels.ts:790-828`. [[lat.md/marketing-channels#Marketing channels#Direct channels]]
