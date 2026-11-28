# Stage 7 — Caller-price rejection

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with a forged `close`/`price` argument; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source path ignores caller keys and settles from `marketPrice(state, crop)`; committed proxy delta 4,946c seed 3 is **committed-artifact** with no forged arm.
- Source symbols inspected: `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`:118`), `#marketPrice` (`:537`), `#spotQuoteForLot` (caps a caller price at 2× the graded quote); `tools/registry/markets-tool-sell-spot.ts:95`; `tools/input-schema-fallbacks.ts:258`.

A forged close is reported ignored and cannot set the engine quote; unit mismatch fails closed at the sale tool.
