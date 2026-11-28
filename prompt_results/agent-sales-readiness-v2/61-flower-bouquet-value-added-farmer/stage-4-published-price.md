# Stage 4 — Published price

**Stage verdict: works but uncalibrated.** **Evidence: source-verified.**

Intent: `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent). Committed proxy delta 5,946c seed 3 (**committed-artifact**) is priced from the proxy lot, not from a catalog `processed_bouquet` row.
- Source symbols inspected: `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:195-203`) returns the `PROCESSING_LINES[kind].salePriceCentsPerKg` literal; live callers `tools/registry/markets.ts:125,669`, `tools/registry/market-channels.ts:384`, `tools/registry/value-added-processing.ts:109`. `tools/registry/markets.ts:181-206` posts revenue through `sellSpotLot`.

The helper is authoritative at sale time — a caller mark is not used — but the number has `estimate`/`low` provenance only (F-02).
