# Findings and fixes (alfalfa)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| High | 1 | F-H1 |
| Medium | 2 | F-M1, F-M2 |
| Low | 1 | F-L1 |

## High

### F-H1 — Prompt price basis drifts from catalog; wet-bale refusal caller unconfirmed
- Finding: the prompt frames a 20,000¢/t price while `catalog/data/crops/alfalfa.json` pins `base_price.amount_cents` 15,000¢/t on a `spot_reference` basis (committed-artifact). The 8%/yr decay to the 0.65 floor matches `alfalfaStandAgeFactor` exactly, so only the price framing drifts. Separately, the above-22% wet-bale combustion/refusal caller chain past `siloHeatingRisk` (`src/farmbench/engine/storage-logistics.ts`) is unconfirmed for hay lots, so Gate 8 cannot claim refusal, only downgrade.
- Fix: correct prompt/catalog prose to 15,000¢/t spot, and wire or document the wet-bale hay-lot refusal gate. Exact file/symbol: `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`.
- Positive regression: sell a sound 14–16% bale and assert the exact catalog-basis cash.
- Negative regression: present an above-22% bale to every buyer and assert identical downgrade/refusal with no full-price path.

## Medium

### F-M1 — Premature-grazing domain outcome unconfirmed
- Finding: `grazeCoverCrop` (`src/farmbench/engine/intercropping.ts`) is a verified handler, but the graze-before-biomass outcome — no N credit plus a live domain-gate check, including the no-herd seam — was not confirmed in this audit.
- Fix: wire or document the graze precondition (biomass threshold plus herd-domain check) with an enabling-tool alert. Exact file/symbol: `src/farmbench/engine/intercropping.ts#grazeCoverCrop`.
- Positive regression: graze at real biomass with a herd and assert the lawful outcome posts once.
- Negative regression: graze before biomass (or without a herd) and assert no N credit and a disclosed refusal, not silent acceptance.

### F-M2 — `mycotoxinRiskIndex` caller unconfirmed
- Finding: the drying-module mycotoxin helper listed in the prompt has no confirmed caller in this audit's verified set; moisture pricing rests on `drydownMoisture`/`moistureDiscountCents`/`estimateFieldHarvestMoisturePct`, which are verified.
- Fix: wire the helper into the bale-grade path or remove it from the prompt's anchor list. Exact file/symbol: `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` (live path).
- Positive regression: dry a borderline lot and assert the exact moisture discount posts once.
- Negative regression: submit a musty lot and assert the downgrade persists through every outlet.

## Low

### F-L1 — Generic-combine misuse consequence caller unconfirmed
- Finding: the catalog `forage_cutter` entry and the forage cutting loop (`src/farmbench/engine/forage.ts`) are verified, but the priced regrowth/cut-quality consequence for binding a generic combine was not confirmed beyond scope-check mechanics.
- Fix: wire or document the misuse consequence. Exact file/symbol: `src/farmbench/engine/forage.ts`.
- Positive regression: cut with `forage_cutter` on window and assert base quality.
- Negative regression: bind a generic combine and assert scope rejection or priced quality loss on the persisted lot.

## Verified as current (not findings)

- 1,000 GDD/cut at 5/30 °C, seed Aug 10–Sep 10, cuts in months 5/6/8/9, 6 t/ac ceiling — committed-artifact.
- `alfalfaEstablishmentFactor`, `alfalfaStandAgeFactor` (8%/yr, 0.65 floor), `alfalfaForageQuality` — source-verified.
- `rotationQualityCreditEligibleSuccessor` (+2%), `rotationPathogenPressure`, `perennialStandValueCents` — source-verified.
- `COVER_TERMINATION_CROP_IDS` includes `alfalfa`; `terminateIntercrop` verified — source-verified.
- `advanceStoredCropQuality` single nightly writer with 0.95 cap; `postLedgerEntry` once-only; `computeNav`/`forcedLiquidationNav`; `assertStateInvariants` — source-verified.
