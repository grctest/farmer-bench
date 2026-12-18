# `sunflower` — FarmBench individual-entity readiness audit

Entity under audit: the oilseed crop `sunflower` (display name **"Sunflowers"**), catalog
`id: sunflower`. Scope is that one crop end to end (identity → site → nutrition → weather →
management → planting calendar → growth → harvest timing → harvest/grading → sale → storage →
unsellable/fallback → profit & repeatability), plus the four explicitly in-scope dependencies:
hired hive/pollination, the shared Sclerotinia host with `dry_bean`, the specialty oil buyer,
and bins.

- **Prompt:** `prompts/plan-prompt/crops-07-sunflower.md`
- **Audit mode:** source-verified, source-first; current code and non-test `lat.md/` docs only.
- **Persona record:** fixed seed `42`; ruleset `realism_v1`; canonical `standard` opening on the
  40-acre starting lease; horizon 365 days / 1,460 ticks (one crop year), with a mirrored
  730-day second season used only for the rotation/repeatability reasoning.
- **Runtime:** not re-probed. No dispatcher probe, no test command, no live model provider was
  run, per operator constraint. All conclusions are **source-verified** reading of current
  files; prior-report content is labelled **historical** and cannot establish current status.
- **Units kept distinct:** `lb/ac` yield, `¢/lb` price, `28–32 lb/bu` test weight (30 lb/bu
  midpoint used only for capacity/shrink/IP-premium conversion). `BUSHEL_WEIGHT_POUNDS`
  deliberately excludes `sunflower`.

## Overall verdict

**Partially functional.**

- **Technical support:** strong and source-verified. The crop is catalogued with its unique
  pounds-denominated identity, the 1,200 °C-day / 6.7 / 38 °C GDD basis, a live `fs25_boosted`
  pollination response, a live shared-Sclerotinia rotation penalty, a live oilseed silo-heating
  and night-spoilage path, and a single price authority (`settledLotPriceCents`) that settles
  pounds × cents at every outlet. No core-loop blocker, cash-mint, or wrong-unit bushel
  conversion was found in the current source.
- **Economic viability:** **not established.** This is a source-only audit; no fixed-seed
  365-day sunflower run was executed, so neither technical support nor profitability is proven
  by runtime. Two source-verified estimate caveats remain (uptake baseline 2,500 lb/ac vs the
  2,200 lb/ac ceiling; provisional provenance), and no paired hive/no-hive economics lane is
  shipped.

## Stage index (section 3)

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Identity, catalog and discovery | fully functional | [stage-01-identity.md](stage-01-identity.md) |
| 2 | Site and soil — best/worst ground | fully functional | [stage-02-site-soil.md](stage-02-site-soil.md) |
| 3 | Nutrition — good and bad | partially functional | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate incl. pollination | fully functional | [stage-04-weather.md](stage-04-weather.md) |
| 5 | Management practices | fully functional | [stage-05-management.md](stage-05-management.md) |
| 6 | Planting calendar | partially functional | [stage-06-calendar.md](stage-06-calendar.md) |
| 7 | Growth and monitoring | fully functional | [stage-07-growth.md](stage-07-growth.md) |
| 8 | Harvest timing | fully functional | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and grading | fully functional | [stage-09-harvest-execution.md](stage-09-harvest-execution.md) |
| 10 | Sale economics by grade | fully functional | [stage-10-sale.md](stage-10-sale.md) |
| 11 | Storage, rot and spoilage→price | fully functional | [stage-11-storage.md](stage-11-storage.md) |
| 12 | Unsellable and failed output | fully functional | [stage-12-unsellable.md](stage-12-unsellable.md) |
| 13 | Profit, invariants, repeatability | not verifiable | [stage-13-profit.md](stage-13-profit.md) |

## Aggregate deliverables

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions,
  and the *Resolved since prior audit* subsection.
- [verification.md](verification.md) — method, evidence-class legend, symbol coverage,
  what was and was not probed.

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/sunflower.json` — GDD 6.7/38/1,200; 22,000 seeds/ac;
  0.9 final stand; 143 L/ha provenance rate; window May 1–Jun 15 (optimum May 10–30);
  harvest Oct 1–Nov 10; ceiling 2,200 lb/ac; price 25¢/lb; N reference 50 lb/ac;
  `pollination_effect: fs25_boosted`; flags row/stubble/pollination_dependent/storage_sensitive.
- `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` — 22,000 planted seeds/ac,
  19,800 final stand, band 12k–40k, accepted.
- `src/farmbench/engine/bees.ts#CROP_POLLINATION` — `sunflower: [0.5, fs25_boosted(0.5)]`.
- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` —
  `sunflower: 'sclerotinia'` shared with `dry_bean`.
- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` — `sunflower_oil`
  IP programme, approved SKU `seed-sunflower`, 120¢/bu premium, oil/FFA/off-type gates.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` →
  `src/farmbench/engine/markets.ts#sellSpotLot` — `grossRevenueCents = round(paidQuantity ×
  settlementPriceCents)` with `paidQuantity` in pounds and price in ¢/lb.
