# Seed and varieties (`seed-* / variety ids`) — FarmBench individual-entity audit

Re-derived from current source on 2026-12-29. Source-only pass: no `bun test`, no full check chain, no live model provider, no dispatcher probe.

## Fixed persona parameters

| Parameter | Value |
|---|---|
| Seed | `1` (fixed; reference-year fallback seed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` — starting lease `F-001`, 40 ac, two opening strip zones (`buildOpeningStripZonesForField`), 1 m spatial grid |
| Horizon | 365-day crop year (4 phases/day = 1,460 ticks) |
| Entity | `seed-*` SKUs / `variety ids` (Seed and varieties, catalog price) |

## Overall verdict

**All flagged defects enforced (re-verified 2027-01-01).** Every finding F-S1..F-S12 is implemented in the current tree and covered by a test; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-01) and [verification.md](verification.md#implementation-pass-2027-01-01).

- **Technical support: full for this entity.** Identity, catalog, ordering, lead time, delivery, lot creation, integer quantity, crop-identity gate, at-most-once seed consumption, population computation, variety yield/maturity/disease traits, seed-lot establishment pricing and observation all trace end to end in source and are exercised by `tests/unit/engine/seed-lot-quality-consumption.test.ts`.
- The four material defects the audit found are closed: seed-lot establishment quality now survives the inventory draw-down (`seedLotFactor` booking snapshot plus settlement fallback), floor-priced seed SKUs are quoted on the same per-acre seed-cost basis the catalog indicator publishes, the zoned planting path persists `targetPopulationPerAcre`, `get_crop_guide.catalog.varieties` lists catalog varieties, `relicense_seed`'s schema admits `seedLotId`, `realism/seed_skus.json` publishes seeds-per-pound facts consumed by `seedRateSeedsPerAcre`, the licence fine is posted once, and `get_input_market` quotes variety-adjusted seed prices.
- **Economic result: still not evidenced by a run.** No fixed-seed 365-day run was executed in this pass either, so no profitability claim is made. The source-proven impossibility is gone: at the per-acre basis a soybean, dry-bean or sorghum seed order costs about 10% of gross revenue per acre instead of 1.4×–1.7×, and the indicator is never below the ledger debit (verified by test).

Original audit evidence below is preserved verbatim; only this verdict reflects the post-fix state.

## Evidence classes

- **source-verified** — derived from the current `src/` and `lat.md/` tree in this pass.
- **committed-artifact** — only used to preserve prior finding IDs (S-1..S-4, FLW-02); never used to establish current status.
- **runtime-probed** — not used; no probe was authorised or run.
- **historical** — prior report findings and the prompt's post-remediation notes.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| [F-S1](findings-and-fixes.md#f-s1-high--seed-lot-quality-is-dropped-when-a-lot-is-fully-consumed-or-unnamed) | High | Seed-lot quality dropped when a lot is fully consumed or unnamed |
| [F-S2](findings-and-fixes.md#f-s2-high--live-seed-cost-exceeds-gross-revenue-for-four-crops) | High | Live 1c/seed cost exceeds gross revenue for four crops (indicator hides it) |
| [F-S3](findings-and-fixes.md#f-s3-medium--zoned-planting-never-persists-targetpopulationperacre-flw-02) | Medium | Zoned planting never persists `targetPopulationPerAcre` (FLW-02) |
| [F-S4](findings-and-fixes.md#f-s4-medium--get_crop_guide-varieties-omits-catalog-varieties-for-four-crops) | Medium | `get_crop_guide.varieties` omits catalog varieties for four crops |
| [F-S5](findings-and-fixes.md#f-s5-medium--relicense_seed-schema-omits-seedlotid) | Medium | `relicense_seed` provider schema omits `seedLotId` |
| [F-S6](findings-and-fixes.md#f-s6-medium--realismseed_skusjson-is-a-stub-s-2) | Medium | `realism/seed_skus.json` is a stub (S-2) |
| [F-S7](findings-and-fixes.md#f-s7-low--unzoned-plant_field-silently-ignores-populationfactor) | Low | Unzoned `plant_field` silently ignores `populationFactor` |
| [F-S8](findings-and-fixes.md#f-s8-low--plug--skus-are-not-treated-as-seed-by-cancel_input_order) | Low | `plug-*` SKUs are not treated as seed by `cancel_input_order` |
| [F-S9](findings-and-fixes.md#f-s9-low--seed-lot-quality-ignores-loaded-catalog-bundle) | Low | `resolveVarietyTraits` reads shipped JSON, not the run bundle |
| [F-S10](findings-and-fixes.md#f-s10-low--variety-premiumdiscount-is-inert-on-1c-per-seed-skus) | Low | Variety premium/discount rounds to zero on 1c/seed SKUs |
| [F-S11](findings-and-fixes.md#f-s11-low--get_input_market-does-not-quote-variety-adjusted-prices) | Low | `get_input_market` does not quote variety-adjusted prices |
| [F-S12](findings-and-fixes.md#f-s12-medium--licence-refusal-posts-a-fine-then-relicense_seed-posts-it-again) | Medium | Licence refusal posts a fine, then `relicense_seed` posts it again |

## Report contents

- [stages.md](stages.md) — stage index and gate matrix
- [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md)
- [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md)
- [stage-03-application-mechanics.md](stage-03-application-mechanics.md)
- [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md)
- [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md)
- [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md)
- [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md)
- [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Scope guardrails

Single entity only: `seed-*` SKUs and catalog/engine variety ids, plus the inventory, cash, stand and yield state their purchase and application change. Crops, soil, weather and labour are audited only where this entity's loop directly depends on them. Plug trays are noted because they are part of the seed catalog, but the flower/plug planting path belongs to the flower-seed-and-plugs entity.

