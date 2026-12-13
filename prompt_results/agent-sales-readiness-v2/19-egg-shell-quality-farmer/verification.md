# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only. Source-only audit of `src/farmbench/**` against `lat.md/livestock.md`, `lat.md/community-welfare.md` ("Housing and pasture"), `lat.md/enterprise-economics.md` and `README.md`.
- **No runtime probes** (rerun rules): no dispatcher, app, full test suite, check chain or model provider. Stage 7 is a source-level comparison; runtime outcomes are *not re-probed*.

## Evidence index

| Claim | Evidence |
| --- | --- |
| Shell multiplier feeds price | `registry-livestock-sales.ts:662`, `1242`, `1254-1257` |
| Shell quality also cuts output | `poultry.ts#layerLayMultiplier:642-655` |
| Egg grade double discount | `registry-livestock-sales.ts:245-250`, `663-686`, `1238-1257`; `grade-discounts.ts` |
| Housing premium live | `housing.ts#eggPremiumMultiplierFor:304-306`; `registry-livestock-sales.ts:310-324`, `1242` |
| `RANGE_EGG_PREMIUM_PCT` fixture-only | `grazing.ts:122`, `1010`; `tests/unit/engine/housing-grazing.test.ts:313` |
| Caller prices ignored | `registry-livestock-sales.ts:193-201`, `488-490`, `1573-1575` |

## Environment limitations

None - no I/O errors; no path skipped.

## Not done (by rule)

- No `lat check`, no lat.md edits (RULES.md forbids modifying lat.md/ in this batch).
- No fixed-seed 365-day dispatcher run.
