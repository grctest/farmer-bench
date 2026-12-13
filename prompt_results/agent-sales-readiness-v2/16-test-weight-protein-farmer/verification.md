# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only. Source-only audit of `src/farmbench/**` against `lat.md/crops.md`, `lat.md/enterprise-economics.md`, `lat.md/nutrient-herd-detail.md` and `README.md`.
- **No runtime probes** (rerun rules): no dispatcher, app, full test suite, check chain or model provider. Stage 7 is a source-level arithmetic comparison; all runtime outcomes are *not re-probed*.

## Evidence index

| Claim | Evidence |
| --- | --- |
| `harvestGrade` ignores protein | `src/farmbench/engine/harvest.ts:275-297` |
| Protein folded outside it | `crop-completion-harvest.ts:774-789`, `1336-1352` |
| N program -> protein persisted | `crop-operations.ts:619-665` |
| Protein carried to settlement | `market-sale-paths.ts#lotQualityPricingInputs` |
| Malting band constant | `crop-quality.ts#MALTING_PROTEIN_BAND_PCT`, `maltingBarleyQuality` |
| Premium only on elevator/specialty | `logistics.ts:1831-1846`, `markets-specialty.ts:1555` vs `market-sale-paths.ts#settledLotPriceCents` |
| Caller prices ignored | `markets.ts#sellSpotLot:1035-1038`, `logistics.ts:2089-2094` |

## Environment limitations

None - no I/O errors; no path skipped.

## Not done (by rule)

- No `lat check` and no lat.md edits (RULES.md forbids modifying lat.md/ in this batch).
- No fixed-seed 365-day dispatcher run.
