# Findings and fixes (cover mix)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Medium | 1 | F-CM-01 |

## Open findings

### F-CM-01 — Medium

Finding: Residue-removal forfeiture settlement caller unconfirmed

File and symbol: ``src/farmbench/engine/soil.ts#coverCropNitrogenCredit``

Fix: Wire residue fate into `coverCropNitrogenCredit` settlement (removed biomass forfeits N/mineralisation and weed-pressure effects) or document the gap.

Positive regression: return residue, assert full N/weed legacy posts once

Negative regression: remove residue, assert N/quality/weed effects are lost rather than silently granted.

## Resolved since prior audit

- Prior F-H1 (null-price refusal branch): Resolved — double gate verified: `src/farmbench/engine/harvest.ts` refuses to mint `cover_crop` lots (`UNSELLABLE_CROP: ... cannot be minted as a saleable lot`) AND `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` returns `#unsellableCropRefusal` (`UNSELLABLE_CROP_CODE`) when `basePriceCentsPerUnit` is null. Anti-mint is gate-verified, not catalog-anchored alone.

- Prior F-H2 (service-credit watermark): Resolved — `src/farmbench/engine/scoring.ts#soilServiceCreditCents` dedupes per `${SOIL_SERVICE_CREDIT_MEMO}: ${fieldId} year ${year}` memo key so replayed/double-posted termination keeps the first 5,000¢/ac credit; writer is the termination completion, reader stays consistent on replay.

- Prior F-M1 (premature-grazing outcome): Resolved — same verification as alfalfa: `src/farmbench/engine/intercropping.ts#grazeCoverCrop` biomass floor + herd/ruminant/rest-day preconditions with enabling tools; early graze banks no N credit.

- Prior F-L1 (traceability hook): Resolved as by-design — `src/farmbench/engine/food-safety.ts` documents `cover_mix` has no sale path (catalog `base_price` null) and the traceability gate covers grain lots; no cover-mix caller is required.

## Verified as current (not findings)

- 750 GDD at 0/25 C, Sep 1–Oct 5, 70/16/7 lb/ac blend, `INTERSEED` true, 38 lb/ac N, 5,000¢/ac service credit, `base_price` null — committed-artifact.

- `INTERCROP_PROFILES`, `terminateIntercrop`, `grazeCoverCrop`, `intercropFactor`, `intercropAlerts` — source-verified.

- `COVER_TERMINATION_CROP_IDS` includes `cover_mix` — source-verified.

- `coverCropNitrogenCredit`, `advanceWeedSeedbank`, `soilServiceCreditCents`, `rotationQualityCreditEligibleSuccessor`, `rotationPathogenPressure` — source-verified.

- `postLedgerEntry` once-only; `computeNav` / `forcedLiquidationNav`; `assertStateInvariants` — source-verified.
