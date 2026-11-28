# Stage 6 — Unsold perishability

**Stage verdict: works at Night; sale-time check is advisory.** **Evidence: source-verified.**

Intent: `lat.md/flowers.md#Quality, storage, and postharvest`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` holding a lot past shelf life; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent); committed proxy delta 4,946c seed 3 (**committed-artifact**) has no expired arm.
- Source symbols inspected: `engine/value-added-processing.ts#advanceProcessingNight` (`:818-890`, expiry at `:824-830`, 60% write-down at `:836-863`), `#gradedLotSaleGate` (`:332-358`, one caller `market-channels.ts:638`), `#SHELF_LIFE_SPOILAGE_SHARE` (`:283`); sale flag reads `markets.ts:144-148`.

The Night write-down is a real NAV/ledger effect, but an unsold lot sold before the Night tick can settle past its dated shelf life (F-03).
