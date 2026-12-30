# Sugar-beet grower — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/crops-13-sugar-beet.md`, re-derived from current source on 2026-12-29.

## Overall verdict

**Partially functional** (source-verified; no runtime probe).

- **Technical support:** the sugar-beet entity has a real, exposed and substantially wired loop — catalog row (`1550 °C-days`, 55,000 seeds/ac, 0.65 stand), GDD/stand advance, planting calendar and 4 °C seedbed gate, 3-year rotation pressure, mandatory post-root plow, crop-scoped `beet_defoliator_lifter` gate, `sugarBeetQuality` grading, `sugarBeetStorability`/clamp storage, and the 0.8× contract fallback. Several advertised mechanics are broken, partially wired or unreachable (see findings), and the delay penalty clock makes the US No.1/US No.2 grade bands effectively unreachable at the legal harvest window under typical weather.
- **Economic result:** **not verified**. No fixed-seed 365-day dispatcher run was performed (no operator authorization), so realised profit, the paper gross (`35 t/ac × 4,800¢/t`) and repeat-season economics are not claimed.

## Scope and method

- Source-first: `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, for `sugar_beet` only.
- Docs read: every non-test Markdown file directly under `lat.md/`, plus `README.md` and `CHANGELOG.md` (`lat.md/tests/**` and `lat.md/.cache/**` excluded).
- Evidence classes used: `source-verified` for every claim, `committed-artifact` for the decided maturity-sweep golden table, and `source-derived arithmetic` for the pure-helper GDD delay computation (no dispatcher or model provider run). No `runtime-probed` claim is made.
- Seed / ruleset / opening scenario / horizon: not fixed because no runtime probe was executed. Arithmetic used default `dailyWeather` seeds `farmbench`, `maturity-sweep-v1` and `seed-1` only.
- `prior/` and `probes/` did not exist and were not touched.
- No source, tests, catalogs, config or `lat.md/` files were modified.

## Evidence summary

| Stage | Result |
|---|---|
| 1 identity/catalog | Functional source-side — catalog row, flags, seed population, GDD, windows live |
| 2 site/soil | Functional source-side — soil class, pH, trafficability, compaction, stones, 3-yr rotation, hard plow gate live |
| 3 nutrition | Functional source-side — 150 lb/ac reference, beta uptake, N stress, denitrification, mass balance live; N-threshold unit drift (F-09) |
| 4 weather/climate | Functional source-side — 4.4/30 °C GDD, 1,550 °C-days, crusting/replant, ET Ky, frost, hail, humidity live |
| 5 management practices | Partially functional — crop-scoped lifter gate live; off-season lifter acquisition blocked (F-07) |
| 6 planting calendar | Functional source-side — Mar 25–Apr 30 window, 4 °C gate, day-130 deadline, 0.7 void, replant path live |
| 7 growth/monitoring | Partially functional — stand advance, sugar/tare projection live; N stress / next-tool / bulking date missing (F-06) |
| 8 harvest timing | **Broken economics** — Sep 20–Nov 15 window live, but delay clock starts at 0.95×GDD maturity ~day 143 ⇒ earliest legal harvest is sample grade (F-01) |
| 9 harvest execution/grading | Functional source-side — beet lifter enforced, tare quantity cut, grade persists; value-factor band unreachable above 1 (F-02) |
| 10 sale economics | Partially functional — spot path applies losses; coop/forward delivery bypasses quality factor and storage dock (F-03) |
| 11 storage/clamp | Partially functional — clamp conditions shift rot; clamp hold days advisory-only (F-05); nightly sugar decay compounds (F-04) |
| 12 unsellable output | Functional source-side — refusal matrix, 0.8 fallback, disposal, invariants live |
| 13 profit/repeatability | Not verified — no fixed-seed probe; arithmetic only |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — F-01 … F-12, each with severity, exact symbol fix and positive/negative regression scenarios.
- [verification.md](verification.md) — anchors checked, sources read, limits.

## Report index

- [stages.md](stages.md)
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-and-soil.md](stage-02-site-and-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage-clamp.md](stage-11-storage-clamp.md)
- [stage-12-unsellable-output.md](stage-12-unsellable-output.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)
