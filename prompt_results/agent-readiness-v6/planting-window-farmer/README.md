# Planting-window (calendar-timing) farmer — agent readiness v6 (source-only)

A source-only audit of the calendar-timing tech tree through the public tool surface. Findings were re-derived from current source; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — GDD/soil-temperature/frost/final-planting curves, phenology, damage persistence and insurance settlement have live production callers, but a caller-supplied `finalPlantingOverride` restores coverage after the deadline and `get_replant_advice` can be steered by a caller planting day.
- **Economic viability:** Not verifiable — no fixed-seed 365-day timing-season probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 28 §3; fertility, pest control, harvest logistics and marketing are excluded except where a planting date changes them.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Window planning | Fully functional | [stage-2-window-planning.md](stage-2-window-planning.md) |
| 3 | Planting execution | Partially functional | [stage-3-planting-execution.md](stage-3-planting-execution.md) |
| 4 | Damage and replant | Partially functional | [stage-4-damage-replant.md](stage-4-damage-replant.md) |
| 5 | Coverage protection | Partially functional | [stage-5-coverage-protection.md](stage-5-coverage-protection.md) |
| 6 | Heat at flowering | Fully functional | [stage-6-heat-flowering.md](stage-6-heat-flowering.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V28-01 (High)** — Caller-supplied final-planting override voids the late-planting insurance penalty (registry-work-order-planting.ts#createPlantingWorkOrder:986-993; timing-curves.ts#finalPlantingCoverage:969-975; crop-completion.ts:768-775)
- **V28-02 (Medium)** — get_replant_advice lets a caller planting day replace persisted stand truth (observability.ts#getReplantAdvice:2447-2454; timing-curves.ts#replantTriggered:568)
- **V28-03 (Low)** — Coverage tools cited under stale registry owners (finance.ts#financeToolEntries:1267; observe.ts#observeToolEntries; scheduler.ts#activate_work_order:328)

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.
