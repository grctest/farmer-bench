# Findings and fixes — named constants extraction (analysis only)

Severity-ranked from current source on 2026-11-27. No literal was changed, no value invented, no constant relocated across an architecture boundary; every fix is a proposal for a later, separately authorized pass.

| ID | Severity | Finding |
|---|---|---|
| K-01 | High | `catalog/crops.ts:265` and `engine/agronomy.ts:488` duplicate the frozen `DAYS_PER_CROP_YEAR` as literal `365`; the crops error text also hard-codes `1-365`. |
| K-02 | High | `engine/agronomy.ts:488` has an unnamed 21-day spray-drift re-entry window mixed into the year-stride arithmetic. |
| K-03 | Medium | `cli/commands/smoke.ts:17` repeats the `128` seed-character cap declared in `cli/commands/run.ts:13-17`; nothing enforces agreement. |
| K-04 | Medium | `catalog/labour.ts:50` (`24` h/day) and `catalog/loader.ts:503` (`40` acres) are rule-bearing literals with no owner constant. |
| K-05 | Info | Frozen anchors (`DAYS_PER_CROP_YEAR`, `CANONICAL_SYSTEM_ORDER`, `PHASE_WINDOWS`, `RNG_STREAMS`, `ERROR_CODES`, `CANONICAL_TOOL_ERROR_CODES`) already exist and must not be re-inlined or rounded. |

## K-01 — High — duplicated crop-year literal

**Evidence (source-verified).** `src/farmbench/catalog/crops.ts:262-266` `withinPlantingWindow` throws on `day > 365` with message `'1-365'`. `src/farmbench/engine/agronomy.ts:488` computes `now - (entry.yearIndex * 365 + entry.day) <= 21`. `src/farmbench/core/calendar.ts:12` owns `DAYS_PER_CROP_YEAR = 365`, documented as frozen in `lat.md/core-primitives.md:37-39`. `core` ranks below `catalog` and `engine` in `scripts/check-architecture.ts#LAYER_ORDER`, so both modules may import it.

**Fix (proposed).** Reference `DAYS_PER_CROP_YEAR` in both sites; build the crops error message with `String(DAYS_PER_CROP_YEAR)` so the text tracks the constant. Keep the comparison operators and values unchanged.

## K-02 — High — unnamed 21-day window

**Evidence (source-verified).** `engine/agronomy.ts:488` uses `<= 21` against `entry.yearIndex * 365 + entry.day` for spray-drift entries. No named constant exists for this re-entry window in `lat.md/crop-operations.md` or source.

**Fix (proposed).** Define module-private `SPRAY_DRIFT_REENTRY_DAYS = 21` in `engine/agronomy.ts` with Purpose/Owner/Sync (unit: days; crop-year coordinates). Keep `<=` semantics and the surrounding fold order — `lat.md/design-decisions.md#Hash order` forbids reordering anything that reaches a hash.

## K-03 — Medium — duplicated seed cap

**Evidence (source-verified).** `cli/commands/run.ts:13-17` declares `stringFlag('--seed', 'seed', 128, …)`; `cli/commands/smoke.ts:17` rejects `value.length > 128` with its own message. Both currently agree at 128, but they are independent literals.

**Fix (proposed).** Export `MAX_SEED_CHARS = 128` from `cli/args.ts` and reference it in both files. Keep each file's error message text (they differ) and the argument-shape guards in `cli.ts` untouched.

## K-04 — Medium — catalog rule literals

**Evidence (source-verified).** `catalog/labour.ts:50` rejects `owner_operator.max_hours_per_day > 24` (hours/day); `catalog/loader.ts:503` requires `startingAcres === 40` (acres). Both messages hard-code the number. `CONTRIBUTING.md:62-64` requires catalog estimates to keep provenance blocks; neither literal is an estimate.

**Fix (proposed).** Define `MAX_OWNER_OPERATOR_HOURS_PER_DAY = 24` in `catalog/labour.ts` and `OPENING_LEASE_ACRES = 40` in `catalog/loader.ts`, each with a Purpose/Owner/Sync comment stating the unit and, for the latter, its frozen opening-scenario authority. Do not move either constant out of its catalog module.

## K-05 — Info — do-not-reinline set

**Evidence.** `core/calendar.ts:12,21,30`, `engine/tick.ts:26`, `engine/clock.ts:20`, `core/rng.ts:7`, `core/errors.ts:22`, `tools/tool-codes.ts:31` are all present and documented in `lat.md/design-decisions.md` / `lat.md/core-primitives.md` / `lat.md/error-model.md`.

**Fix.** None. Reference these constants instead of duplicating their values. Provisional catalog values tagged `estimate`/`low` keep their provenance blocks and are not promoted to truth.

## Blockers

- `bun` missing → `bun run types`, `bun run lint`, `bun run check`, `bun run reference:check` not executed; `tsc --noEmit` and `biome check` were run instead (both exit 0).
- Golden and reference-year artifacts were not recomputed; invariance is a source-level expectation only.
