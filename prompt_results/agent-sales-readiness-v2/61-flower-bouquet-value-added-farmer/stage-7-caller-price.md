# Stage 7 — Caller price

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with a forged `priceCents`/`price` alias; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source path shows the forged value is echoed as ignored and never reaches `sellSpotLot`, whose price argument is `finishedGoodPriceCentsPerKg(product)` at `tools/registry/markets.ts:125,186`.
- Source symbols inspected: `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`:118`); `tools/input-schema-fallbacks.ts:258`; `tools/registry/markets.ts:684-697`; `tools/registry/market-channels.ts:691-699`; `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`).

Caller price and grade aliases are reported ignored, not applied. No caller-price mint seam remains on this lens.
