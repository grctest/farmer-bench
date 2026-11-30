# Findings and fixes (alfalfa)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Low | 1 | F-AL-01 |

## Open findings

### F-AL-01 — Low

Finding: Generic-combine misuse priced consequence unconfirmed beyond scope rejection

File and symbol: ``src/farmbench/engine/forage.ts` (cutting loop)`

Fix: Wire a priced regrowth/cut-quality consequence for non-`forage_cutter` binding or document scope rejection as the sole gate.

Positive regression: cut with `forage_cutter` on window, assert base quality

Negative regression: bind generic combine, assert scope rejection or priced quality loss on the persisted lot.

## Resolved since prior audit

- Prior F-H1 price framing (20,000 vs catalog 15,000): Resolved — catalog `src/farmbench/catalog/data/crops/alfalfa.json#base_price` 15,000¢/t `spot_reference` is the authority used in this audit; 8%/yr decay to 0.65 floor matches `#alfalfaStandAgeFactor` exactly, no drift in decay math.

- Prior F-H1 wet-bale refusal caller: Resolved — `src/farmbench/engine/forage.ts#haySiloHeatingRisk` (above `WET_BALING_SEVERE_MOISTURE_PCT` 22%, Night 25 C assumption) + `#forageLotSaleBlockReason` (`WET_BALING_COMBUSTION_RISK`) refuse wet bales at sale, sharing the `storage-logistics.ts#siloHeatingRisk` predicate so notice and gate agree.

- Prior F-M1 premature-grazing outcome: Resolved — `src/farmbench/engine/intercropping.ts#grazeCoverCrop` enforces standing-biomass floor (`MIN_COVER_FORAGE_KG_HA`, `PRECONDITION_FAILED`), herd existence/species/head checks (`UNKNOWN_HERD`, ruminant gate), paddock rest days, with `enablingTool` (`plant_intercrop`, `get_intercrop_status`, `buy_livestock`); early graze banks no N credit.

- Prior F-M2 mycotoxin caller: Resolved — `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` has live callers in `tools/registry/market-channels.ts`, `tools/registry/logistics.ts`, `tools/registry/markets-tool-sell-spot.ts`, `engine/observe-views.ts` and `engine/observe-views-slices.ts`.

## Verified as current (not findings)

- 1,000 GDD/cut at 5/30 C, Aug 10–Sep 10 seeding, cuts months 5/6/8/9, 6 t/ac ceiling — committed-artifact.

- `alfalfaEstablishmentFactor`, `alfalfaStandAgeFactor` (8%/yr, 0.65 floor), `alfalfaForageQuality` — source-verified.

- `rotationQualityCreditEligibleSuccessor` (+2%), `rotationPathogenPressure`, `perennialStandValueCents` — source-verified.

- `COVER_TERMINATION_CROP_IDS` includes `alfalfa`; `terminateIntercrop` verified — source-verified.

- `advanceStoredCropQuality` single nightly writer with 0.95 cap; `postLedgerEntry` once-only; `computeNav`/`forcedLiquidationNav`; `assertStateInvariants` — source-verified.
