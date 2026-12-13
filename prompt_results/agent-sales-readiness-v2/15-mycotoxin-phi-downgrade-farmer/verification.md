# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only. Source-only audit of `src/farmbench/**` against the non-test `lat.md` docs (`compliance-trade.md`, `crops.md`, `catalog-domains.md`) and `README.md`.
- **No runtime probes** (rerun rules): no dispatcher, app, full test suite, check chain or model provider. Stage 7 is a source-level comparison; all runtime outcomes are *not re-probed*.

## Evidence index

| Claim | Evidence |
| --- | --- |
| PHI stamps sample grade at harvest | `crop-completion-harvest.ts:646-667`, `1334`, `1383` |
| Zoned harvest blocks PHI | `crop-zones.ts:1279-1283` |
| Mycotoxin risk reaches sample cap | `drying.ts:1465-1473`, `crop-quality.ts#settlementGradeCapForLot` |
| Sample grade is a real haircut | `grade-discounts.ts#GRADE_DISCOUNTS`, `markets.ts#sellSpotLot` 1035-1038 |
| Residue failure rejects + fines | `registry-livestock-sales.ts:827-919` |
| Residue result never cleared | `food-safety.ts:354-373`; grep shows no clearing write |
| Traceability gates livestock only | `registry-livestock-sales.ts:769-782` vs `observe-views.ts:946` |

## Environment limitations

None - no I/O errors on any path used. No path was skipped.

## Not done (by rule)

- No `lat check`, no lat.md edits (RULES.md forbids modifying lat.md/ in this batch).
- No fixed-seed 365-day dispatcher run.
