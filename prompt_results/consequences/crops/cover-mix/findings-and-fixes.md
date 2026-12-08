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

Re-verified: `intercropping.ts:432-480` (banks N/residue, `costCents: 0`, no ledger posting);
`crop-operations.ts:1432-1510` (the only `other_income` service posting, gated on a field-level
`cover_mix` stand) (source-verified).

Improved fix: put the credit in a shared helper keyed by the same `(cover_mix, yearIndex)` history
watermark that `crop-operations.ts:1432-1436` reads, and call it from the intercrop path as well as
the zoned path (NEW-01). A naive delegation without the watermark would let interseed → terminate →
interseed → terminate post twice in one field-year.
- Positive regression (addendum): a second termination in the same field-year posts nothing even
  after re-seeding.
- Negative regression: a whole-field cover completion that already posted the credit suppresses the
  intercrop-path credit for that year.

### C-02 — Residue-removal N path is advisory only (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/soil.ts:955` documents `residueFateNitrogenCreditKgHa` as ADVISORY until a termination caller threads `residueFate`.
- **Why it matters:** the prompt's "residue removal" failure row expects the N/weed effects to be forfeited; the live termination defaults to the legacy 0.85 factor when fate is not supplied.
- **Exact fix:** thread the caller's `residueFate` from the termination tool into `applyCoverTerminationNitrogen` (it already accepts the parameter at `crop-operations.ts:1390`).
- **Positive regression:** terminate with `residueFate: 'removed'` → N credit 0 and seedbank factor 1.0.
- **Negative regression:** `residueFate: 'returned'` → legacy credit unchanged.

Re-verified: `soil.ts:949-999`; `crop-operations.ts:1385-1423`, `:1533-1565`; no tool or registry caller supplies
`residueFate` (source-verified).

Improved fix: expose an optional `residueFate` argument on the public termination schema
(`terminate_crop` and/or `terminate_intercrop`), carry it in the work-order effect data, and pass it
through both `applyFieldOperationCompletion` (scheduler) and `terminateIntercrop`.
`terminateZoneCover` (`crop-zones.ts:806-828`) also ignores fate, so the zoned path needs the same
branch or the fix covers only legacy fields.
- Positive regression (addendum): `residueFate: 'removed'` forfeits N and keeps the seedbank at 1.0
  on the zoned termination path too.
- Negative regression: omitting the argument keeps the legacy credit and 0.85 factor bit-identically.

## Non-findings
- Null-price no-sale guard, once-per-field-year service watermark, weed suppression, and rotation credit are implemented and source-verified.

## New findings (enhancement pass)

### NEW-01 — Zoned cover termination never posts the 5,000¢/ac service credit (Medium)

- **Evidence class:** source-verified.
- **Location:** `crop-zone-commit.ts:580-589` (`terminate_cover` zone commit) → `terminateZoneCover`
  (`crop-zones.ts:806-828`); the only service-credit posting is `crop-operations.ts:1465-1510`.
- **Why it matters:** `terminateZoneCover` clears the zone stand and writes a zone history row with
  the N credit, but no ledger entry. `applyCoverTermination` posts the credit only when the
  field-level `stand.cropId === 'cover_mix'` (`crop-operations.ts:1398`), and a zoned cover stand
  lives on the zones, not the field. Since standard-mode fields carry zones, a cover terminated on a
  zoned field forfeits the headline economic loop - the same failure as C-01 by a different path.
- **Exact fix:** post the service credit inside `terminateZoneCover` (or in a shared
  `postCoverServiceCreditOnce(field, yearIndex)` helper) with the same history watermark so
  whole-field, intercrop and zoned terminations share one once-per-field-year authority.
- **Positive regression:** zoned `cover_mix` stand terminated in year Y → exactly one 5,000¢/ac
  `other_income` posting and a `(cover_mix, Y)` history row; a second termination in Y posts nothing.
- **Negative regression:** terminating a non-cover zoned stand (`alfalfa`) posts no service credit.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| C-01 | Confirmed; fix improved (watermark) | `intercropping.ts:432-480`; `crop-operations.ts:1432-1510` |
| C-02 | Confirmed; fix improved (tool schema, zoned path) | `soil.ts:960-999`; `crop-operations.ts:1390`, `:1564` |
| NEW-01 | Added | `crop-zone-commit.ts:580-589`; `crop-zones.ts:806-828`; `crop-operations.ts:1398`, `:1465-1510` |

Counts: 2 confirmed / 0 corrected / 0 invalidated / 1 new. No runtime probe was run; all
dispositions are source-verified.
