# Findings and fixes — named constants extraction (analysis only)

Severity-ranked from current source on 2026-11-28. No literal was changed, no value invented, no constant relocated across an architecture boundary; every fix is a proposal for a later, separately authorized pass.

| ID | Severity | Status | Finding |
|---|---|---|---|
| K-01 | Medium | **Partially resolved** | `catalog/crops.ts` now uses `DAYS_PER_CROP_YEAR`; `engine/agronomy.ts` still uses literal `365` at six sites. |
| K-02 | High | Open | `engine/agronomy.ts:488` has an unnamed 21-day spray-drift re-entry window. |
| K-03 | Medium | Open | `cli/commands/run.ts:19` / `smoke.ts:17` duplicate the 128-character seed cap. |
| K-04 | Medium | Open | `catalog/labour.ts:50` (24 h/day) and `catalog/loader.ts:531` (40 acres) are rule-bearing literals with no owner. |
| K-05 | Info | Open by design | Frozen anchors already exist and must not be re-inlined or rounded. |

## Previously reported, now fixed

- **K-01 (crops half)** — `src/farmbench/catalog/crops.ts:5,260,269,271` now imports and uses `DAYS_PER_CROP_YEAR`, including `String(DAYS_PER_CROP_YEAR)` in the error text. The literal-`365` finding no longer reproduces in that file. [source-verified]

## K-01 — Medium — remaining agronomy 365

**Evidence [source-verified].** `engine/agronomy.ts:234,483,520,525,529` use bare `365` for year stride and day fractions. `core/calendar.ts:12` owns the frozen value; `core` ranks below `engine`, so the import is legal.

**Fix (proposed).** Reference `DAYS_PER_CROP_YEAR` at all five sites; do not change comparison operators or fold order.

## K-02 — High — spray-drift window

**Evidence [source-verified].** `agronomy.ts:468-490` checks `now - (entry.yearIndex * 365 + entry.day) <= 21`. `WEED_CONTROL_FRESHNESS_DAYS = 21` (`:238`) is a different rule and must not be merged.

**Fix (proposed).** Define module-private `SPRAY_DRIFT_REENTRY_DAYS = 21` with Purpose/Owner/Sync (unit: days, crop-year coordinates); preserve `<=` and the fold order (hash-order obligation).

## K-03 — Medium — seed cap

**Evidence [source-verified].** `run.ts:19` `stringFlag('--seed', …, 128, …)` and `smoke.ts:17` `value.length > 128` are independent literals that currently agree.

**Fix (proposed).** Export `MAX_SEED_CHARS = 128` from `cli/args.ts`; reference in both; keep each error message text.

## K-04 — Medium — catalog rule literals

**Evidence [source-verified].** `labour.ts:50` rejects `> 24` hours/day; `loader.ts:531` requires `startingAcres === 40`; both messages hard-code the number.

**Fix (proposed).** `MAX_OWNER_OPERATOR_HOURS_PER_DAY = 24` and `OPENING_LEASE_ACRES = 40`, module-private with unit/authority comments. Do not move across boundaries.

## K-05 — Info — do-not-reinline set

**Evidence [source-verified].** Six frozen anchors listed in step 4 are present. **Fix:** none.
