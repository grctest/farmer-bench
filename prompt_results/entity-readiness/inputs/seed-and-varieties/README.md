# `seed-*` / variety ids — FarmBench individual-entity readiness audit

Prompt: `prompts/plan-prompt/input-07-seed-and-varieties.md`.
Entity: seed SKUs and variety ids (seed and varieties, catalog price).

**Persona record (declared, not re-probed):** fixed seed `1`, ruleset `realism_v1`,
canonical opening `standard`, horizon `365` days (1,460 ticks). No live provider,
no fixed-seed dispatcher probe, no tests. Runtime behavior is **not re-probed**;
all current findings are source-verified or committed-artifact evidence.

## Overall verdict

- **Overall: Partially functional**
- **Technical support: Partial.** Catalog identity, at-most-once purchase,
  next-morning delivery, seed-lot identity, population/variety effect, work-order
  binding, inventory consumption, ledger/NAV settlement and invariant coverage are
  source-live. Two coverage/mechanic gaps and one economically exploitable
  trust-boundary gap remain (S-5 High, S-1/FLW-02 Medium, S-2/S-3/S-4/S-6 Low).
- **Economic viability: Not established.** No seed/variety choice counterfactual
  exists in the committed lens artifact; a fixed-seed provider run was not probed.

## Stage index (section 3, one document per stage)

| # | Stage document | Result |
|---|---|---|
| 1 | [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md) | Partially functional (S-2) |
| 2 | [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md) | Fully functional |
| 3 | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | Partially functional (S-1, S-5, FLW-02) |
| 4 | [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md) | Partially functional (FLW-02) |
| 5 | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) | Partially functional (S-5) |
| 6 | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) | Fully functional (S-6 Low friction) |
| 7 | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) | Fully functional |
| 8 | [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md) | Not verifiable (S-4) |

[stages.md](stages.md) is a short index only; the eight documents above carry the
evidence matrices and complete traces.

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol
  fixes, positive/negative regressions, and the "Resolved since prior audit" section.
- [verification.md](verification.md) — what was read, declared configuration, what was
  deliberately not run, and evidence-class accounting.

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/seed.json` — 17 `seed-*` SKUs + 2 `plug-*` trays
  (catalog price, unit and provenance on every row).
- `src/farmbench/catalog/data/varieties/varieties.json` — 13 variety ids, 9 crop ids.
- `src/farmbench/engine/varieties.ts` — 13 engine variety rows over 8 crop ids;
  `varietiesForCrop`, `rankVarieties`, `rankVarietiesCanonical`.
- `src/farmbench/catalog/seed-populations.ts` — `seedRateSeedsPerAcre`,
  `seedPopulationForCrop`, `SEED_POPULATION_BANDS`.
- `src/farmbench/engine/input-market.ts` — `isSeedProductId`, `mintOrderedSeedLot`,
  `placeInputOrder`, `deliverDueInputOrders`, `requireSeedInventoryForPlantOrder`,
  `consumeSeedInventoryForPlantOrder`, `inputMarketObservation`.
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` — `order_input`;
  `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`.
