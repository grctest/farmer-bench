# The oats-field farmer — FarmBench individual-entity audit

Static audit of the `oats` field crop ("Oats") for `prompts/plan-prompt/crops-05-oats.md`.
Re-derived from current source and `lat.md/` on 2026-12-29. No runtime dispatcher probe
was run (the prompt allows marking runtime as not re-probed without operator
authorization).

## Persona scenario recorded for this audit

| Field | Value |
|---|---|
| Crop | `oats` ("Oats") |
| Fixed seed | `oats-audit-01` (declared; not executed) |
| Ruleset | `standard` |
| Opening scenario | canonical starting farm (`home_place_40`, 40 ac, soil class B) |
| Horizon | 365 days (one crop year) |
| Evidence classes | `source-verified` only; no `runtime-probed` claims |

## Overall verdict

**Fully functional** (source-verified; implementation section appended 2027-01-01). All nine
findings (F-01..F-09) are implemented and covered by regression tests in
`tests/unit/entity-readiness/crops-oats-impl.test.ts` (OAT-17..OAT-25, 13 passing; the
existing oats suite stays green at 32 passing). The single-crop loop is exposed, registered
and wired end to end from catalog through harvest, storage, settlement and scoring, and the
previously advisory or missing oats mechanics are now enforced or wired:

- the Jul 5–25 harvest window is enforced by the shared harvest gate (`OUTSIDE_HARVEST_WINDOW`);
- the food-grade oats contract now gates its +75 c/bu premium on the lot's persisted
  12.5–13% moisture and 32 lb/bu test weight, settling an off-spec lot at the 0.8×
  spot fallback and recording the reason;
- oats carries the small-grain fusarium head-blight profile and protectant window, so
  scouting gates its sprays;
- `coop_contract` and `direct_csa` list oats alongside spot and the food hub;
- the nutrient uptake baseline now targets the 90 bu/ac catalog ceiling (scale 1.0);
- straw is a saleable `straw-bedding` byproduct with a once-keyed `other_income` outlet;
- the dead `weatherYearFor` export is gone and `advanceStandDayWithClimate` now has a
  production caller;
- oats' shared 60 °C drying-air ceiling is documented in `lat.md`.

Technical support and economic viability are reported separately:

- **Technical support:** 16/16 report sections traced; 48/48 named prompt anchors
  resolve in current source; all findings implemented and verified (see
  [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic viability:** not established. No fixed-seed 365-day run was executed, and
  no seed-1 or reference profitability is treated as proof for `oats`.

## Report contents

- [verification.md](verification.md) — symbol, file and `lat.md` anchor verification and
  rechecked callers.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with file/symbol fixes
  and positive/negative regression scenarios.
- [stage-01-identity.md](stage-01-identity.md) — catalog identity, seed rate, flags, GDD, nurse crop.
- [stage-02-site-soil.md](stage-02-site-soil.md) — soil, pH, trafficability, compaction, rotation.
- [stage-03-nutrition.md](stage-03-nutrition.md) — N reference, uptake, export, denitrification.
- [stage-04-weather.md](stage-04-weather.md) — GDD, drought, heat, frost, disease, mould.
- [stage-05-practices.md](stage-05-practices.md) — management, machinery, spray, mulch, nurse crop.
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md) — Mar 20–Apr 25, optimum, day 120.
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) — stages, GDD, flowering forecast, status.
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md) — Jul 5–25, moisture, drydown, shatter/lodging.
- [stage-09-harvest-execution.md](stage-09-harvest-execution.md) — combine, header, grading, straw lot.
- [stage-10-sale-economics.md](stage-10-sale-economics.md) — channels, grade/moisture, settlement, straw.
- [stage-11-storage.md](stage-11-storage.md) — safe storage, drying, aeration, Night rot, mycotoxin.
- [stage-12-unsellable.md](stage-12-unsellable.md) — severe gate, refusal, fallback, disposal, invariants.
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) — full-year reconciliation, rotation memory.

## Method

- Source-first: every claim below is tied to a current file/symbol or a `lat.md/` section,
  and labelled `source-verified`. Prior reports were not used to establish status.
- No source, test, catalog, config or `lat.md/` file was modified during the audit.
- `prior/` and `probes/` (if present) were left untouched.
