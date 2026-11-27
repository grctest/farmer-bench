# Stage 7 — Caller price

Intent: a caller-supplied price must be rejected/reported and never used (`lat.md/enterprise-economics#Chains and sale paths`, `lat.md/marketing-channels#Direct channels`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO` before dispatcher). Source-verified below; no forged-input dispatcher result was captured.

**Source symbols inspected:** `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:97-104`), `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118`), `input-schema-fallbacks.ts:258`, `ignoredArgs` at `markets.ts:684-697`, `market-channels.ts:691-699`.

- `FINISHED_GOOD_PRICE_ARGS` is the set `price`, `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg`, `unitPriceCents` (`markets.ts:97-104`). `sell_product` collects any present keys into `ignoredArgs` (`:684-686`) and returns them in `data` (`:696`) while the price used is the engine register (`:125`).
- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:118`) is merged into the schema fallback list (`tools/input-schema-fallbacks.ts:258`) and into the direct-channel ignored set (`market-channels.ts:691-696`), which additionally ignores `grade` and `gradeId` (`:694-695`).
- On `sell_direct`, the caller price cannot enter `directSalePriceCents`: `rawBasePrice` is `finishedPrice ?? marketPrice(...) ?? catalog base` (`market-channels.ts:886-894`), all state-derived.
- No caller price argument appears in `sellFinishedGoodLot`'s signature (`markets.ts:111-116`), so there is no path for a mark to reach `sellSpotLot`.

**Verdict:** `works` — caller marks are reported as ignored and cannot set settlement price or grade.

**Findings:** none functional at this stage; residual evidence gap F-05 (probe blocked).
