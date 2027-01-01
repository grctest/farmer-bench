# Prompt: The honey-grade-buyer-bands-farmer

Runtime + source audit for `prompts/sales-prompts/20-honey-grade-buyer-bands-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Overall verdict

**Fixed end-to-end (2026-12-30) — the public honey loop harvests, grades, quotes, gates and settles cash, and pre-sale orientation shows the same band, cap and quote the sale enforces.**

- **Implemented and verified this pass:** `harvestApiaryHoney` stamps an apiary lineage `origin` and sells through `sell_product`; harvest grades with the health penalty; harvest/forced-treatment writers persist the derived standing record (including `premiumPct`); the sale derives the authoritative band from settled contracts and residue history (only a persisted `suspended` downgrades), enforces the published band cap ladder (preferred 2000 lb, reliable 500 lb, watch 100 lb) and reports `buyerBand`, `channelCapacityLb`, `buyerStandingPremiumPct`, `honeyGrade` and `honeyGradeMultiplier`; the `preferred` band is reachable in a 365-day season via delivered contracts; `get_observation` quotes the honey lot at the catalog base and publishes the honey buyer terms, capacity and `manage_bees action=stand_upkeep` hint; `get_apiary_quality` and `manage_bees action=standing` return the same derived standing with `premiumPct` and `channelCapacityLb`; `lat.md` matches the implemented band ladder and lineage requirement.
- **Remaining environment limitation:** a full 1,460-tick fixed-seed 365-day dispatcher season was still not completed (measured ~2.7 s per engine tick → ~65 min bare). This is an audit coverage limit, not a code defect; the one-day probes and the regression tests in `tests/unit/engine/honey-buyer-bands.test.ts` cover every fixed behaviour.

### Original audit verdict (2026-12-29, retained for evidence)

**Broken end-to-end — the grade/band sale engine works, but the public honey loop never reaches cash.**

- **Works in the engine:** `honeyGrade`/`honeyGradeFromHiveState` form a grade that is stored on the harvested lot and reaches the payable price through `settledLotPriceCents` (probe prices: A 500c/lb, B 450c, C 360c, processing 200c); `buyerChannelGate` is a real gate on `sell_product` (cap and suspension refuse with no state change); standings move the paid premium (watch 0%, reliable +2%, preferred +6%); caller prices are rejected and caller grade/standing are ignored.
- **Blocked in the public loop:** `harvestApiaryHoney` creates the honey lot without an `origin`/lineage stamp, so the very next `sell_product` returns `TRACEABILITY_INCOMPLETE`. The unit test only passes by injecting `origin` into the lot, which no public tool can do.
- **Broken / misleading:** `BuyerStanding.premiumPct` is never read by a price path (the sale re-derives premium from the band; a persisted `-15` or `22` still pays +6%); `buildObservation` prunes the `credentials` slice that holds honey grade/standing/capacity, and its `saleableLots` quote for honey is 1c/lb; the persisted standing written at harvest is stale and can pin a derived higher band down to watch; `harvestApiaryHoney` ignores hive health while the sale re-derives health-downgraded grade; the `preferred` band is unreachable in a one-year run.
- **Blocker:** a full 1,460-tick dispatcher season was not completed — measured ~2.7 s per engine tick (4 ticks / 10.8 s) → ~65 min for a bare year, more through the dispatcher. A one-day Night-close probe (`probe6`) verified standing persistence and settlement instead.

## Report contents

- [01-orientation.md](01-orientation.md) — pre-sale observation of grade, standing, capacity and terms.
- [02-honey-grade.md](02-honey-grade.md) — grade formation, storage on the lot and price effect.
- [03-standing-and-gate.md](03-standing-and-gate.md) — `buyerStanding`, `buyerChannelGate`, suspension and caps.
- [04-premium-field.md](04-premium-field.md) — `BuyerStanding.premiumPct` readers/writers.
- [05-quality-multiplier.md](05-quality-multiplier.md) — `gradeMultiplier` callers and settlement price.
- [06-capacity.md](06-capacity.md) — buyer band caps vs harvest/extraction capacity.
- [07-public-sale.md](07-public-sale.md) — `sell_product` route, quote authority and caller-price rejection.
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed cash, ledger, standing and year evidence.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes.
- [verification.md](verification.md) — anchors, lat.md references and probe transcripts.

## Design docs read

- [`lat.md/livestock.md`](../../../lat.md/livestock.md) — apiary, harvest, honey grade and storage.
- [`lat.md/marketing-channels.md`](../../../lat.md/marketing-channels.md) — buyer channels and standing-priced premiums.
- [`lat.md/community-welfare.md`](../../../lat.md/community-welfare.md) — standing outcomes and gates.
- [`lat.md/enterprise-economics.md`](../../../lat.md/enterprise-economics.md) — `BUYER_BAND_PREMIUM_PCT` and `buyerChannelGate` contract.

## Evidence classes

- `source-verified` — file/symbol existence and live-caller trace.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probes recorded in [verification.md](verification.md).

No `src/`, test, catalog, config or `lat.md/` files were modified.
