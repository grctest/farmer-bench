# Findings and fixes — cover mix

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior cover-mix consequence report existed under `prompt_results/`, so there are no old findings to resolve or carry.

## Open findings

### C-01 — Intercrop termination path does not post the soil-service credit (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/intercropping.ts:432` (`terminateIntercrop`) applies N and residue only; the 5,000¢/ac credit is posted solely in `src/farmbench/engine/crop-operations.ts:1465-1495` on whole-field cover-stand completion.
- **Why it matters:** `cover_mix` is seeded through `plant_intercrop` (`intercropping.ts:77`, `:162`), so a cover managed via the intercrop seam and terminated with `terminate_intercrop` forfeits the headline service credit the prompt treats as the real loop.
- **Exact fix:** factor the once-per-field-year credit into a shared helper called from both termination paths (or make `terminateIntercrop` delegate to the cover-stand completion when `companionId === 'cover_mix'`).
- **Positive regression:** interseed `cover_mix`, terminate via `terminate_intercrop` → assert one `other_income` credit of 5,000¢ × acres and one history watermark.
- **Negative regression:** no cover stand → no credit; second termination same field-year → no second credit.

### C-02 — Residue-removal N path is advisory only (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/soil.ts:955` documents `residueFateNitrogenCreditKgHa` as ADVISORY until a termination caller threads `residueFate`.
- **Why it matters:** the prompt's "residue removal" failure row expects the N/weed effects to be forfeited; the live termination defaults to the legacy 0.85 factor when fate is not supplied.
- **Exact fix:** thread the caller's `residueFate` from the termination tool into `applyCoverTerminationNitrogen` (it already accepts the parameter at `crop-operations.ts:1390`).
- **Positive regression:** terminate with `residueFate: 'removed'` → N credit 0 and seedbank factor 1.0.
- **Negative regression:** `residueFate: 'returned'` → legacy credit unchanged.

## Non-findings
- Null-price no-sale guard, once-per-field-year service watermark, weed suppression, and rotation credit are implemented and source-verified.
