# Stage 6 — Caller-price rejection

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with forged `price`/`unit` arguments; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Caller keys are echoed ignored and the engine quote is authoritative; committed proxy delta 13,948c seed 3 is **committed-artifact** with no forged arm.
- Source symbols inspected: `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`:118`); `tools/input-schema-fallbacks.ts:258`; `tools/registry/markets-tool-sell-spot.ts:95`; `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`).

A forged caller price or unit cannot set the ¢/lb quote; the defect is the engine's own base constant (F-01), not a caller override.
