# Stage 5 — Seed path

The agent expects seed to be a purchasable input and checks whether any tool sells it. Seed is **strictly cost-only**: `seedOrderDepositCents` is a non-refundable deposit inside a prepaid purchase, and no tool exposes a seed sale. This is a consistent design choice rather than a broken seam, but it means the "seed revenue path" in the persona's lens does not exist at all.

## What works

- `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:274-281`) is correctly implemented: it returns 0 for non-seed categories and `max(1, round(orderCostCents * SEED_ORDER_DEPOSIT_PCT))` with `SEED_ORDER_DEPOSIT_PCT = 0.1` (`:271`). It has exactly one production caller — the order-placement result payload at `:841` — and documents a non-refundable deposit/forfeited-on-cancellation cost. [[lat.md/machinery-labor]]
- Seed order placement (`order_input`) debits cash and schedules delivery; it is a genuine buy-side mutation (`input-market.ts:820-851`). Seed SKUs are catalog category `seed` (`src/farmbench/catalog/data/products/seed.json`), and `isSeedProductId` recognises them (`:397-404`). [[lat.md/catalog-domains]]
- Saved-seed/licence and refuge mechanics are cost/compliance oriented (`relicense_seed`, `seedOrderRefugeCheck` at `:288-304`), with no resale counterpart.

## What is broken or missing for an AI agent

- **No seed sale tool exists.** Grep across `src/` found none: `sell_forage` rejects non-hay/silage products (`markets.ts:953-960`), `sell_product` requires catalog category `livestock` (`registry-livestock-sales.ts:172-177`), and the crop-sale tools redirect crop products only (`markets.ts:1084-1105`). Probe (seed 1): `sell_forage(seed-corn)` → `VALIDATION_ERROR`, `sell_product(seed-corn)` → `UNKNOWN_ID {'productId':'seed-corn'}`. There is no `sell_seed`, no seed lot minted for sale, and no revenue account for seed.
- `seedOrderDepositCents` is reported in order `data` only (`:841`); it does not itself post the cash debit — that happens elsewhere in order placement — so the documented "deposit" is a disclosed number, not an independent mutation. This is acceptable but means the helper is informational, not a settlement primitive.
- The persona's "seed byproduct" expectation is unsupported by catalog or tools; an agent cannot recover seed cost by reselling unused seed.

## How to fix

- If seed resale is intended, add a `sell_seed` tool (or a `seed` branch in a sale tool) that debits a named seed inventory lot and posts cash, with engine-derived pricing and caller-price rejection matching `sellLivestockProduct`.
- If buy-only is the intended contract, document it explicitly in [[lat.md/catalog-domains]] / [[lat.md/tool-catalog]] so agents do not waste rounds probing a nonexistent revenue path, and surface a `redirect`/`NOT_SELLABLE` result code instead of generic `UNKNOWN_ID`.

## Evidence

Source-verified: `input-market.ts:271,274-281,288-304,397-404,820-851`; `seed.json` (category `seed`); `markets.ts:953-960,1084-1105`; `registry-livestock-sales.ts:172-177`. Probe (seed 1): `C sell_forage(seed): false VALIDATION_ERROR {"product":"seed-corn","reason":"product must be hay or silage"}`; `D sell_product(seed): false UNKNOWN_ID {"productId":"seed-corn"}`. [[lat.md/tool-catalog#Markets and logistics]]
