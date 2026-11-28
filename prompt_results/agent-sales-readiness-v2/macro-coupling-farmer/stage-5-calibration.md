# Stage 5 — Calibration — macro-coupling farmer

**Status: GAP — the calibrated reference is not the coupling baseline.**

## What works
- `FSA_CALIBRATED_REFERENCE_CENTS` (`engine/calibrated-finance.ts:281-286`) publishes corn 442, soybean 1071, winter wheat 635, oats 240, with calibrated program rules alongside. (**source-verified**)
- `lat.md/information-programs.md#Programs` documents these as the 2026 calibrated reference prices used by FSA/ARC/PLC settlement. (**source-verified**)
- Probe: the constant's keys are `corn/soybean/winter_wheat/oats`. (**runtime-probed**)

## Broken / missing
- Consumers are only `engine/fsa.ts:77-78`, `engine/programs.ts:127` and `tools/registry/programs.ts:147`; the coupling path uses `market.priceProfiles['corn'].basePriceCents` (500 fallback, catalog base in live runs). The calibration does not ground the macro quote. (**source-verified**)
- No quote labels the baseline source, so the agent cannot distinguish a calibrated reference from a provisional profile base. (**source-verified**)

## Fix
- Declare a single authoritative reference for coupling (FSA calibrated if intended), expose it as `referenceBaseCents` + `sourceId` in `inputMarketQuote`, and add a calibration-band check if the FSA value is the intended baseline.

## Evidence
- `engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS` (consumers listed) vs `engine/input-market.ts:699-705` (coupling base).
- Design anchor: `lat.md/validity.md` (probe-backed calibration), `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`.
