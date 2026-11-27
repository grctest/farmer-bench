# Planting-window (calendar-timing) farmer — agent readiness v6 (source-only)

A current-source audit of the calendar-timing tech tree through the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — GDD/soil-temperature/final-planting curves, frost gates, phenology, damage persistence and insurance settlement have live callers, but a free caller override voids the late-planting penalty and replant advice can be steered by a caller-supplied planting day.
- **Economic viability:** Not verifiable — no fixed-seed 365-day timing season was run; on-time yield advantage is not measured.

## Scope

The seven stages of prompts/28-planting-window-farmer.md §3: orientation, window planning, planting execution, damage/replant, coverage protection, heat at flowering and profit. Fertility, pest control, harvest logistics and marketing are excluded except where a planting date changes them.

## Method and evidence

- Read the assigned prompt in full, the non-test `lat.md/` implementation map, root `README.md` and `CHANGELOG.md`, then traced current `src/` source only. Prior `agent-readiness*/` reports were consulted, where available, only after current-source analysis and only as leads; no v1–v5 verdict was copied as authority.
- No `bun test`, full check chain, CLI command, script, runtime probe, or live provider was run. Dispatcher/schema success is **not** claimed; a source-only audit can establish a defect or impossibility but cannot prove runtime success.
- Evidence labels: source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.
- Audit frame recorded in every document: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.
- Concurrent-remediation caveat: a parallel session was editing source under consolidated plan A1–A16. Planned fixes were treated as pending unless already visible in this snapshot; a finding mapped to an action ID may be closed later. Re-check live source before claiming any item remains open.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Window planning | Partially functional | [stage-2-window-planning.md](stage-2-window-planning.md) |
| 3 | Planting execution | Partially functional | [stage-3-planting-execution.md](stage-3-planting-execution.md) |
| 4 | Damage and replant | Partially functional | [stage-4-damage-replant.md](stage-4-damage-replant.md) |
| 5 | Coverage protection | Partially functional | [stage-5-coverage-protection.md](stage-5-coverage-protection.md) |
| 6 | Heat at flowering | Partially functional | [stage-6-heat-flowering.md](stage-6-heat-flowering.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V28-01 (High)** — src/farmbench/engine/timing-curves.ts#finalPlantingCoverage; src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion; src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR
- **V28-02 (Low)** — src/farmbench/tools/registry/observability.ts#get_replant_advice; src/farmbench/engine/timing-curves.ts#replantTriggered

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
