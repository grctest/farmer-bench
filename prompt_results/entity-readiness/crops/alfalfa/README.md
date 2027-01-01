# Alfalfa (perennial forage) — entity-readiness audit

Audit of FarmBench for the single crop **`alfalfa`** ("Alfalfa (perennial forage)") under
`prompts/plan-prompt/crops-14-alfalfa.md`. Re-derived from the current tree on **2026-12-29**.

## Current verdict after implementation (2026-12-31)

**Fully functional (technical).** All 15 findings from the audit pass are now implemented and
verified by targeted tests (`tests/unit/entity-readiness/crops-alfalfa-impl.test.ts`, plus the
existing `crops-alfalfa.test.ts`): the four-cut calendar is enforced and reachable, zoned harvest
grades rain on hay, wet baling >=22% is refused on the graded path and at every sale outlet, the
hay moisture grade band and establishment date/soil-temp gates are live on both whole-field and
zoned paths, alfalfa has a replant trigger and a reachable 0.65 stand-age floor, the graded and
forage yield/price loops share the catalog basis, forage stages and dormancy are persisted, the
+2% legume credit is not self-applied, the previously zero-caller helpers have live callers, and
stony ground is priced. Economic profitability remains un-probed (no fixed-seed dispatcher run was
authorised), so the economic verdict is still not measured.

The original pre-implementation audit verdict and evidence are preserved below.

## Overall verdict

**Partially functional** — the perennial stand, moisture/curing model, quality grading,
grade-discounted settlement and No-Contract fallback all resolve in current source, but the
advertised four-cut harvest calendar, rain-on-hay grading in the default zoned path, and the
wet-baling hard gate do not actually run end to end.

- **Technical support:** partially supported. The identity/catalog, soil/rotation, nutrient
  (N-fixing) and quality/settlement seams are live. The harvest-window calendar
  (`kind: 'months'`) is unenforced, the 1,000 °C-day per-cut target cannot produce the
  catalog's [5, 6, 8, 9] cut months, the default zoned harvest passes `rainDamagePct: 0`,
  and a 22%+ wet hay lot on the graded `harvest_field` path is neither refused nor fire-gated.
- **Economic result:** **not re-probed.** No fixed-seed dispatcher run was executed, so no
  profitability claim is made. Source arithmetic shows the catalog's 6 t/ac ceiling is split
  to 1.5 t/ac per cut and an uncontracted lot is capped at `0.8x`; the forage seam prices the
  same crop at 18¢/kg (`hay`) rather than 15,000¢/t (`alfalfa`).

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read from the current `src/` tree in this pass |
| `committed-artifact` | Pinned by a committed test/constant in the tree, not re-run |
| `runtime-probed` | A fixed-seed dispatcher run was executed (none in this pass) |
| `historical` | Carried from an earlier report only (not used to establish status) |

No `runtime-probed` claims were made and no model provider was run. No full test chain or
`bun test` was executed.

## Findings summary (ranked)

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Harvest months `[5,6,8,9]` are not enforced as a gate for `kind: 'months'` |
| F-02 | High | Four cuts/year impossible: 1,000 °C-day per-cut target yields ~3 cuts in months 2/5/6 |
| F-03 | High | Zoned harvest hardcodes `rainDamagePct: 0`; the default run's fields are zoned |
| F-04 | High | Wet baling ≥22% is only refused on the forage seam, not on graded `harvest_field` lots |
| F-05 | Medium | A 16% ideal-band hay lot is graded `high moisture` against the 15.5% grain ladder |
| F-06 | Medium | `alfalfaEstablishmentFactor` receives a run day but compares against Jan-based 250 |
| F-07 | Medium | `alfalfaEstablishmentFactor` omitted from the default zoned planting path |
| F-08 | Medium | 5 °C soil-temperature gate enforced only on zoned planting |
| F-09 | Medium | No `REPLANT_TRIGGERS` entry for alfalfa: crusting replant never fires |
| F-10 | Medium | Published 0.65 stand-age floor unreachable (stand life 4 → floor 0.76) |
| F-11 | Medium | Two parallel loops with incompatible units, yields and prices (`alfalfa` vs `hay`) |
| F-12 | Low | Forage stages (bud/bloom/dormancy) are read-only; machine stage is the grain ladder |
| F-13 | Low | +2% legume rotation credit is granted to alfalfa following alfalfa |
| F-14 | Low | Exported anchor helpers `weatherYearFor`/`zoneStandPlanterParity` have zero callers |
| F-15 | Medium | Stony-ground penalty advertised to the agent but not priced for alfalfa |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — symbol anchor, caller and source-trace verification
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity.md](stage-01-identity.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather.md](stage-04-weather.md)
- [stage-05-management.md](stage-05-management.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-grading.md](stage-09-harvest-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable.md](stage-12-unsellable.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)

## Fixed audit context recorded

| Item | Value |
|---|---|
| Seed | not re-probed (source-only) |
| Ruleset | current tree, single realism mode (`SPATIAL_DEFAULTS`: 1 m zones + grid on) |
| Opening scenario | `buildStartingState` plus `buildOpeningStripZonesForField` two-strip zones |
| Horizon | 365 days per season, 4 cuts per catalog year; seasons 1–3 reasoned for stand age |
| Evidence classes | `source-verified`, `committed-artifact` only |

## Implementation detail

See the "Implementation status" section at the end of
[findings-and-fixes.md](findings-and-fixes.md) for per-finding files, symbols, tests and
intentional behavior changes. The verification commands and results are in
[verification.md](verification.md).
