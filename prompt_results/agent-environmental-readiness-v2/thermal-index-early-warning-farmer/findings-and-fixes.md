# Findings and fixes — thermal-index early-warning farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read unless labeled `[runtime-probed]` or `[committed-artifact]`. A finding stays open only if it still reproduces in current source; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Indices are live, exported and consumed by tick and observation; the "no live caller" hypothesis is again false. Three findings remain (1 medium, 2 low) about enabling tools, duplicated projections and observation-only delivery. Two prior items resolved.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | THI/wind-chill danger booleans carry no enabling tool on the index rows | `[source-verified]` | `engine/observe-views.ts:1881-1900`; `tools/registry/foundation.ts:430-454` |
| F2 | LOW | Duplicated thermal projections | `[source-verified]` | `engine/observe.ts:952-953`; `engine/observe-views.ts`; `tools/registry/foundation.ts` |
| F4 | LOW | No dedicated thermal advisory tool | `[source-verified]` | `tools/registry` (no `get_thermal_status`) |

### F1 — MEDIUM — Danger rows lack an enabling tool

`observe-views.ts` and `foundation.ts` emit bare `heatDanger`/`coldDanger` booleans. Separate intake alerts do attach `manage_livestock action:shelter`, but those use a different threshold and do not name the tool on the THI/wind-chill rows where mitigation seams live (`livestock-tick.ts:207-268`).
**Fix:** add `enablingTool: 'manage_livestock action:shelter'` / `manage_water_ops` to the danger rows in both projections.
**Regression scenarios:** positive — a heat-danger row names shelter as the next action; negative — the row reports danger with no actionable tool.

### F2 — LOW — Duplicated thermal projections

`observe.ts` declares the fields, `observe-views.ts` computes them for `buildObservation`, and `foundation.ts` recomputes them for `get_herd_status`. Values agree today because both call the same helpers, but the duplication is a drift risk.
**Fix:** export one `thermalObservationFor(weather)` from `observe-views.ts` and call it in `foundation.ts`.
**Regression scenarios:** positive — both surfaces come from one helper; negative — the surfaces drift after a future threshold change.

### F4 — LOW — Observation-only delivery

No registry tool returns an index payload; an agent that only queries tools, not observation, has no index read.
**Fix:** document observation-only delivery in `lat.md/information-programs.md`, or add a read-only `get_thermal_status` to `registry/observability.ts`.
**Regression scenarios:** positive — the agent can retrieve the index through a tool or the docs make the limitation explicit; negative — tool-only agents never see the index.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| F0 — "no live tick or tool caller" hypothesis | CONFIRMED FALSE AGAIN `[source-verified]` | callers in `observe-views.ts`, `livestock-tick.ts`; re-exports `livestock.ts`, `public/engine.ts` |
| F3 — two heat-danger definitions in one payload | RESOLVED `[source-verified]` | both payloads use only `heatStressDanger` (`observe-views.ts:1892`, `foundation.ts:443`) |
| No committed thermal counterfactual | RESOLVED `[committed-artifact]` + `[source-verified]` | lens at `lifecycle-drivers-environmental.ts:1004` |

## Evidence chain (no fix needed)

NWS-style `heatStressIndex`/`coldStressIndex` (`livestock-depth.ts`); live danger flags in observation and tick; shelter/ventilation/water mutations change next-tick loss; exports from `livestock.ts` and public barrels. `[runtime-probed]`: `heatStressIndex(32,50)=81`, `coldStressIndex(-14,6)=-23`. No live provider or full suite was run.
