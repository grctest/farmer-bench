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

**Partially functional** — the single-crop loop is exposed, registered and largely wired
end to end from catalog through harvest, storage, settlement and scoring, but several
advertised `oats` mechanics are advisory, absent or ungated:

- the Jul 5–25 harvest window is advisory for `oats` (no `OUTSIDE_HARVEST_WINDOW` gate);
- the food-grade oats contract lists `moisture_record` / `test_weight_record` documents
  that are never checked against the lot's persisted moisture or test weight;
- `oats` has no small-grain pest/disease profile;
- `coop_contract` and `direct_csa` channels omit `oats` from `markets.json`;
- the nutrient uptake baseline targets 100 bu/ac above the 90 bu/ac ceiling.

Technical support and economic viability are reported separately:

- **Technical support:** 16/16 report sections traced; 48/48 named prompt anchors
  resolve in current source; 5 substantive findings (2 High, 3 Medium) plus 4 Low.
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
