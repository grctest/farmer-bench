# Potato grower — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/crops-12-potato.md`, re-derived from current source on 2026-12-29.

## Overall verdict

**Fully functional (technical support)** — post-remediation, 2027-01-02. Every defect originally reported in F-01…F-09 is implemented and verified against the current tree; the previously partial/contradictory mechanics (contract settlement, cure clock, harvest window, early-lift caps, digger bruise, blight peak, cure band, soil-temp gate authority, grade ladder) are now enforced through the public surface.

- **Technical support:** the potato entity has a complete, exposed and wired loop: catalog row, GDD/stand advance, planting calendar and 7.2 °C seedbed gate, 200 lb/ac N reference, late-blight pressure (peak-persisted), cure/storability grading with a 13–16 °C cure clock, Aug 15–Oct 15 harvest window and reachable early-lift caps, crop-scoped harvest gate with digger/stone bruise, one contract settlement decision, storage rot by condition, grade spread and invariants. See [findings-and-fixes.md](findings-and-fixes.md) "Implementation status".
- **Economic result:** **not claimed**. No fixed-seed 365-day dispatcher run was performed in this pass (no operator authorization), so realised profit, the reference 550 cwt/ac × 1,200¢/cwt gross and repeat-season economics remain unprobed.

### Pre-remediation audit verdict (superseded)

**Partially functional** (source-verified; no runtime probe).

- **Technical support:** the potato entity had a real, exposed and mostly wired loop — catalog row, GDD/stand advance, planting calendar and 7.2 °C seedbed gate, 200 lb/ac N reference, late-blight quality, cure/storability grading, crop-scoped harvest gate, contract settlement, storage rot and invariants. Several advertised mechanics were partial, contradictory or unreachable through the public surface (see findings).
- **Economic result:** **not verified** at audit time.

## Scope and method

- Source-first: `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants, for `potato` only.
- Docs read: every non-test Markdown file directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.
- Evidence classes used: `source-verified` for every claim in this report. No `runtime-probed` claim is made. Any committed-artifact witness would be labelled `committed-artifact`; none was needed.
- Seed / ruleset / opening scenario / horizon: not fixed because no runtime probe was executed (`runtime-probed` unavailable). The loop trace is source-derived only.
- `prior/` and `probes/` were not touched (neither exists in this folder).
- No source, tests, catalogs, config or `lat.md/` files were modified.

## Evidence summary

| Check | Result |
|---|---|
| Stage 1 identity/catalog | Partially functional — catalog, seed rate, flags, windows live; cure temperature inconsistent (F-02/F-07) |
| Stage 2 site/soil | Functional source-side — soil class, pH, trafficability, compaction, stone, 3-yr rotation and plow gate live |
| Stage 3 nutrition | Functional source-side — 200 lb/ac N reference, uptake curves, N stress, denitrification, mass balance live |
| Stage 4 weather/climate | Functional source-side — 7.2/29 °C GDD, 1,350 °C-days, blight, crusting, water stress, spray window live |
| Stage 5 management | Partially functional — crop-scoped planter/harvester gates live; digger-bruise inputs unreachable (F-05) |
| Stage 6 planting calendar | Functional source-side — window, 7.2 °C gate, day-140 deadline, void factor, replant path live |
| Stage 7 growth/monitoring | Partially functional — stand advance/predictions live; persisted blight pressure not published (F-06) |
| Stage 8 harvest timing | Partially functional — maturity gate live; Aug 15–Oct 15 window unenforced, early-lift cap unreachable (F-03/F-04) |
| Stage 9 harvest execution/grading | Functional source-side — scoped harvester, grade, storability, bruise, nutrient export live |
| Stage 10 sale economics | Partially functional — shared pricing live; contract gate contradicts guide (F-01) |
| Stage 11 storage | Partially functional — cellar rot clock live; 13–16 °C cure penalised, cure is static (F-02) |
| Stage 12 unsellable output | Functional source-side — hard refusal, disposal path, invariants prevent double sale |
| Stage 13 profit/repeatability | Not verified — no fixed-seed probe; arithmetic only |

### Post-remediation evidence summary (2027-01-02)

All previously partial stages are now enforced; targeted regression tests (runtime-probed, `tests/unit/entity-readiness/crops-potato-impl.test.ts`) cover F-01…F-09.

| Stage | Pre-remediation | Post-remediation |
|---|---|---|
| 1 identity/catalog | Partially functional (F-02/F-07) | Functional — cure band published; cure clock + band implemented |
| 5 management | Partially functional (F-05) | Functional — digger/stone bruise wired end to end |
| 7 growth/monitoring | Partially functional (F-06) | Functional — blight pressure peak published and used |
| 8 harvest timing | Partially functional (F-03/F-04) | Functional — Aug 15–Oct 15 window enforced; early-lift caps reachable + reported |
| 10 sale economics | Partially functional (F-01) | Functional — one contract decision used by harvest + sale; grade ladder published |
| 11 storage | Partially functional (F-02) | Functional — 13–16 °C cure clock, post-cure rot, cure-phase observation |
| 13 profit/repeatability | Not verified | Not runtime-probed (economic result still unclaimed) |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — F-01 … F-09, each with severity, exact symbol fix and positive/negative regression scenarios.
- [verification.md](verification.md) — anchors checked, sources read, limits.

## Report index

- [stages.md](stages.md)
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-climate.md](stage-04-weather-climate.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable-output.md](stage-12-unsellable-output.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)
