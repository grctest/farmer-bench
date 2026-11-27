# Stage 6 — Unsold perishability

Intent: unsold flower lots must spoil or write down after the holiday (`lat.md/compliance-trade#Food safety`, `lat.md/flowers#Quality, storage, and postharvest`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `SHELF_LIFE_SPOILAGE_SHARE` (`engine/value-added-processing.ts:283`), `advanceProcessingNight` (`:824-896`; nightly caller `labor-system.ts:691`), `gradedLotSaleGate` (`:332-358`; sole caller `market-channels.ts:638`), `postharvest.ts:600,631`, `flower-quality.ts#advanceFlowerQuality`.

- A finished flower lot past its 10-/14-day shelf life is marked `spoiled` at Night and its value is haircut 60% with a cash-neutral `losses`/`inventory` posting (`value-added-processing.ts:830-869`). The sale outlets then refuse it with `EXPIRED_PRODUCT` by reading `batch.spoiled` (`markets.ts:144-148`; `market-channels.ts:660-674`).
- A raw bunch lot has a separate perishable path: `advanceFlowerQuality` decays vase life nightly and forces `cull` at zero vase life (`lat.md/flowers#Quality, storage, and postharvest`); `postharvest.ts:600,631` applies the same 0.6 share to held lots.
- Seam: `gradedLotSaleGate` returns `EXPIRED_PRODUCT` from a persisted `gradedSpoiled` flag and is wired only into `sell_direct` (`market-channels.ts:638`); the sale-time expiry of finished lots likewise reads a flag rather than the shelf-life date. A lot sold before the nightly pass can still settle after its date (F-03, Medium).

**Verdict:** `works` for nightly spoilage and flag-based blocker; `advisory-only` for direct date enforcement at sale.

**Findings:** F-03.
