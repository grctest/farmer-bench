# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only. Source-only audit of `src/farmbench/**` against `lat.md/crops.md`, `lat.md/season-workflows.md`, `lat.md/enterprise-economics.md` and `README.md`.
- **No runtime probes** (rerun rules): no dispatcher, app, full test suite, check chain or model provider. Stage 7 is a source-level arithmetic comparison; runtime outcomes are *not re-probed*.

## Evidence index

| Claim | Evidence |
| --- | --- |
| Night sweep is wired | `agronomy.ts:2148-2155`, `2211-2212` |
| Day ladder live | `crop-quality.ts:1487/1513`, `market-system.ts:252` |
| Drying only regrades `high moisture` | `crop-quality.ts#grainGradeAfterDrying:2760-2778` |
| Clock reset on dry | `storage.ts:1325-1336`, `drying.ts:819-834` |
| Multiple Night writers | `agronomy.ts:2150`, `market-system.ts:714-761` |
| NAV reads lot value | `scoring.ts#computeNav` |

## Environment limitations

None - no I/O errors; no path skipped.

## Not done (by rule)

- No `lat check`, no lat.md edits (RULES.md forbids modifying lat.md/ in this batch).
- No fixed-seed 365-day dispatcher run.
