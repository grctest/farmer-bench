# Flower seed and plug SKUs — FarmBench individual-entity readiness audit

Input entity: `flower_seed_and_plugs` ("Flower seed and plug SKUs").
Prompt: `prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md`.

This is a **source-verified audit of the current codebase**. No tests, no full
check chain, no live model provider and no dispatcher probe were run. Runtime
behavior was **not re-probed**; all claims below are derived from current
source and current `lat.md/` docs. The prior report in this folder is treated
as a historical lead only (evidence class `historical`).

## Persona / configuration record

| Field | Value |
|---|---|
| Fixed seed | `1` (declared; no dispatcher run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `standard` opening (40-acre starting lease, standard fleet) |
| Horizon | 365 days, 4 phases/day |
| Runtime probe | skipped (no operator authorization) — see `verification.md` |

## Overall verdict

- **Overall: Partially functional**
- **Technical support: Partially functional.** Distinct, population-bearing,
  identity-bound **seed** SKUs (`seed-cut_flowers`, `seed-sunflower_flowers`)
  have a live order → deposit → delivery → lot → plant → seed-expense loop, and
  the planting identity prevents cross-crop aliasing. The two **plug** SKUs
  (`plug-cut_flowers`, `plug-sunflower_flowers`) are catalog-valid and
  purchasable but cannot be planted, and the published flower population bands
  never reach the persisted stand target. These are the two defining
  constraints of this entity, so the entity is not fully functional.
- **Economic viability: Not verifiable.** Flower economics are entirely
  `estimate`/`low` provenance; no fixed-seed flower-seed run was executed, so
  neither generic reference profitability nor a single seed establishes input
  profitability. Reported separately from technical support.

## Stage index (section 3)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | partially functional |
| 2 | Seed populations and planting rates | [stage-02-populations-rates.md](stage-02-populations-rates.md) | partially functional |
| 3 | Ordering, quote, lead time and deposit | [stage-03-ordering-quote-deposit.md](stage-03-ordering-quote-deposit.md) | fully functional |
| 4 | Inventory, delivery and lot creation | [stage-04-inventory-delivery-lots.md](stage-04-inventory-delivery-lots.md) | fully functional |
| 5 | Planting identity (no cross-crop alias) | [stage-05-planting-identity.md](stage-05-planting-identity.md) | fully functional |
| 6 | Seed expense and the enterprise budget | [stage-06-seed-expense-budget.md](stage-06-seed-expense-budget.md) | fully functional |
| 7 | Saved seed and relicensing | [stage-07-saved-seed-relicense.md](stage-07-saved-seed-relicense.md) | partially functional |
| 8 | Observation and the enabling tool | [stage-08-observation-enabling-tool.md](stage-08-observation-enabling-tool.md) | fully functional |
| 9 | Failure modes and recovery | [stage-09-failure-modes.md](stage-09-failure-modes.md) | fully functional |
| 10 | Profit, invariants and repeatability | [stage-10-profit-repeatability.md](stage-10-profit-repeatability.md) | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | FLW-01 |
| High | 1 | FLW-02 |
| Medium | 2 | FLW-03, FLW-04 |
| Low | 2 | FLW-05, FLW-06 |

Top findings:
1. **FLW-01 (Critical)** — plug trays are purchasable but `seedProductIdForCrop`
   only admits `seed-<cropId>`, so a plug lot cannot plant; the plug half of
   this entity has no loop.
2. **FLW-02 (High)** — `applyPlantCompletion` reads the flower population band
   only for canola; the persisted flower stand never receives the catalog
   final-stand target.
3. **FLW-03 (Medium)** — `savedSeed` can be applied to any seed SKU, including
   flower seed, with no hybrid/identity guard; `relicense_seed` has no
   flower-specific restriction.

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/seed.json#products` — four flower
  seed/plug SKUs among the seed rows.
- `src/farmbench/catalog/schemas.ts#CROP_IDS` / `#FLOWER_CROP_IDS` — both flower
  crops admitted, closed two-id flower set.
- `src/farmbench/catalog/data/crops/cut_flowers.json`,
  `src/farmbench/catalog/data/crops/sunflower_flowers.json` — validated crop
  definitions with cutting plans, seeds/ac rates, bunch yield and price.
- `src/farmbench/catalog/seed-populations.ts#SEED_POPULATION_BANDS`,
  `#seedPopulationForCrop`, `#seedRateSeedsPerAcre`.
- `src/farmbench/engine/input-market.ts#isSeedProductId`,
  `#seedProductIdForCrop` (private), `#requireSeedInventoryForPlantOrder`,
  `#consumeSeedInventoryForPlantOrder`, `#mintOrderedSeedLot`,
  `#placeInputOrder`, `#relicenseSeedLot`, `#SAVED_SEED_PRICE_SHARE`.
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`,
  `#applyCropWorkOrderCompletion`.
- `src/farmbench/engine/phenology.ts#createCropStand`.
- `src/farmbench/catalog/economics.ts#seedCostCentsPerAcre`,
  `#grossRevenueCentsPerAcre`, `#cropEconomicIndicators`, `#provenanceGaps`.

## Evidence legend

- **source-verified** — derived from current source/docs in this audit.
- **committed-artifact** — a dated checked-in artifact (not used to prove
  current behavior).
- **runtime-probed** — a fixed-seed dispatcher run (not performed).
- **historical** — prior report in this folder, used only as a lead.

## Resolved since prior audit

The prior report's "not re-reported" set is confirmed still resolved in current
source: flower seed/plug SKUs and both crop ids exist; population bands are
present; the planting identity (`requireSeedInventoryForPlantOrder` with
`seedProductIdForCrop`) prevents cross-crop aliasing; and ordering, deposit,
delivery and lot creation are live. No dated audit ID is re-reported as open
without a fresh source citation. The prior audit's severity for the plug and
population-band gaps (Medium) is **raised** here to Critical/High as the
prompt requires.
