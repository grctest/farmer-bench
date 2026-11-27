# Stage 4 — Labour

Packing and delivery labour must be a real cash cost, and the sale result must report premium net of labour. The debit is real; the crop-branch result still reports gross revenue.

## What works

- `directLabourCostCents(minutesPerUnit, quantity, hourlyCents = DIRECT_LABOUR_CENTS_PER_HOUR)` returns `round(minutes × quantity × hourly / 60)` with validation (`src/farmbench/engine/direct-channels.ts:11,60-75`). Catalog rates are `labour_minutes_per_unit` per channel (`catalog/data/markets/markets.json`). [[lat.md/marketing-channels#Marketing channels#Direct channels]]
- The crop branch computes `labourCents = directLabourCostCents(labourMinutes, quantity)` (`src/farmbench/tools/registry/market-channels.ts:590`) and posts a balanced `labor` debit / `cash` credit, rebuilding `finance.cashCents` (`:594-620`). Insufficient cash rejects before the sale (`:591-596`).
- The livestock branch posts the same debit (`:418-448`) and returns `revenueCents: channelRevenue − labourCents` (`:537`), i.e. net of labour.
- `labourCents` is echoed in both result payloads (`:536,624`), so the cost is observable even where the revenue field is gross.

## What is broken or missing for an AI agent

- The crop branch returns `revenueCents: sale.revenueCents` (`market-channels.ts:678`), which excludes the labour debit posted at `:594-620`. The persona's exact metric — premium net of labour — is overstated by `labourCents` on every crop sale.
- There is no dry-run quote of labour before the sale; an agent cannot compare channels net of labour without committing.
- The hourly rate is a code constant (`DIRECT_LABOUR_CENTS_PER_HOUR = 1800`, `direct-channels.ts:11`) rather than a catalog value, so an agent reading catalog labour costs cannot recompute the posted debit.

## How to fix

1. Return `revenueCents: sale.revenueCents − labourCents` on the crop branch plus `grossRevenueCents`/`labourCents` reconciliation (mirror `:537`).
2. Publish the hourly rate through a read tool or catalog entry and add a `quote_direct` preview.
3. Add a seeded test asserting `cashDelta === revenueCents` for a direct crop sale. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## Evidence

`direct-channels.ts:11,60-75`; `market-channels.ts:418-448,537,590-620,624,678`; `catalog/data/markets/markets.json:54-101`; `tests/unit/tools/sell-direct-settled-lot.test.ts`. Source-verified; probe unavailable. [[lat.md/marketing-channels#Marketing channels#Direct channels]]
