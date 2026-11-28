# Stage 5 — Shelf life and spoilage

**Stage verdict: advisory-only at sale time.** **Evidence: source-verified.**

Intent: `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 5,946c seed 3 (**committed-artifact**) has no expired arm.
- Source symbols inspected: `engine/value-added-processing.ts#advanceProcessingNight` (`:818-890`, Night-only flag + 60% write-down at `:836-863`); `#finishedGoodSaleGate` (`:417-451`, lineage/withdrawal only, no date comparison); `#gradedLotSaleGate` (`:332-358`, reads `gradedSpoiled`); `#SHELF_LIFE_SPOILAGE_SHARE` (`:283`); sale-side flag reads `tools/registry/markets.ts:144-148` and `tools/registry/market-channels.ts:660-674`; `engine/food-safety.ts#traceabilityComplete` (`:310`), `#finishedGoodSaleBlock` (`:342`).

The Night write-down is real, but an agent selling before the Night driver can settle an out-of-date lot (F-03), and `-GRADED` lots are covered at one outlet only (F-04).
