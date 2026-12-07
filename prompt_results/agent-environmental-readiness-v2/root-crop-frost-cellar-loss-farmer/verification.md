# Verification - root-crop frost cellar loss

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime is marked **not re-probed**.

## What was verified (source-verified)

- Frost loss derives from night minimum and protection, bounded [0, 0.05] - `crop-quality.ts:471-477`.
- Night pass shrinks quantity and value, regrades, accumulates loss and emits the notice - `crop-quality.ts:480-534`, `agronomy.ts:2145-2153`.
- Protected and non-root lots are skipped - `crop-quality.ts:496-500`.
- Protection is a paid, persisted state with an idempotent ledger posting - `storage.ts:150-207`, `crop-quality.ts:2504-2524`.
- `get_storage_status` / observation disclose temperature, RH, ventilation, protected flag and realized loss - `observability.ts:265-300`, `observe.ts:445-450`.
- Sale grade comes from lot state - `markets.ts:763-785`.

## What was NOT verified

- No 365-day run; the protected-vs-unprotected profit counterfactual is arithmetic certainty, not a measured NAV delta.
- No sub-zero Night was executed to observe the notice.

## rg / grep queries used

- `rootFrostExposureLossPct|applyRootFrostExposure|rootCellarConditionMultiplier|ROOT_FROST_EXPOSURE|configure_root_store` under `src/farmbench`
- `clampCondition|frostExposure|holdingTempC` under `src/farmbench`
- `effectiveGradeForLot|regradedRootGrade|spotQuoteForLot` under `src/farmbench`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 15+ citations across stages |
| committed-artifact | `lat.md/crops.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md` |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Conclusion

Stages 2, 3 and 5 are fully functional; Stage 1 is partially functional (no forward projection, RFC-02) and Stage 4 is partially functional (notice names the wrong enabling tool, RFC-01). The suspected notice-only seam is resolved: the Night writer really mutates and regrades lots.
