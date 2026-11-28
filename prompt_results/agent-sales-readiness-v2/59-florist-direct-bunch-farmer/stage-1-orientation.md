# Stage 1: Orientation — The florist-direct-bunch farmer

**Stage verdict: works-with-gap.** Lots, grades, standing, daily capacity, labour and certification gate are all exposed before a sale; the premium readout is the catalog headline, not the settled premium.

## Intent from the design docs
`lat.md/marketing-channels.md#Marketing channels#Direct channels` describes headline premiums, capacity, labour and standing; `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` describes channel loading; `lat.md/community-welfare.md#Community and welfare#Counterparty reputation` describes standing effects.

## What the current source actually does
- **runtime-probed:** `get_market_channels` lists `florist_direct` with `crop_ids:["cut_flowers","sunflower_flowers"]`, `capacity_unit:"bunch"`, `daily_capacity_units:2400`, `accepted_grades:["florist_a","florist_b","florist_c"]`, `labour_minutes_per_unit:2`, `effectivePremiumPct:18`, `remainingCapacity:2400`, `enablingTool:"sell_direct"`.
- **runtime-probed:** fresh seed-1 observation has no florist sales slice; after a sale, buyer standing for `florist_direct` moved 50 -> 51 with `lastReason:"sale settled"`.
- **source-verified:** `src/farmbench/tools/registry/quotes.ts:320-335` computes `effectivePremiumPct = catalog premium + defaults`, so the readout is not the standing-scaled premium used at settlement (F-01).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59b.ts`
- Seed: `1`
- Observed ledger delta: cash 0 at read; standing 50 -> 51 after the sale
- Source symbols inspected: `src/farmbench/tools/registry/quotes.ts#get_market_channels`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/catalog/data/markets/markets.json#florist_direct`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
