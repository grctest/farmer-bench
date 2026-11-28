# Stage 4: Purchased input — The net-metering farmer

**Stage verdict: works-by-design.** Electricity is catalogued buy-only at 12c/kWh with no sale/credit counterpart row.

## Intent from the design docs
`lat.md/catalog-domains.md#Products, markets, and finance` describes catalogued inputs; the prompt asks whether the electricity row is buy-only.

## What the current source actually does
- **source-verified:** `src/farmbench/catalog/data/products/utility.json` publishes `electricity` with `base_price.amount_cents:12`, `unit:"kWh"`, `price_index:null`, `supplier_id:null`; there is no `electricity_sale` or credit product.
- **source-verified:** `src/farmbench/engine/input-market.ts#seedOrderDepositCents` and the input-order path treat utility products as costs; no catalog entry exposes a sellable electricity lot.
- **runtime-probed:** the only export credit on this run comes from `sell_power_export` (stage 6), not from buying the catalog row; buying electricity cannot produce a receivable.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54b.ts`
- Seed: `1`
- Observed ledger delta: cash 0 (catalog read); 12c/kWh is cost-only
- Source symbols inspected: `src/farmbench/catalog/data/products/utility.json#electricity`, `src/farmbench/engine/input-market.ts#seedOrderDepositCents`, `lat.md/catalog-domains.md#Products, markets, and finance`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
