# Findings and fixes — thermal-index early-warning farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Indices are live, exported and consumed by tick and observation; the 'no live caller' hypothesis is again false. 3 open findings (1 medium, 2 low) about enabling tools and delivery; two prior items resolved including the two-heat-danger payload issue.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | THI/wind-chill danger booleans carry no enabling tool on the index rows | [source-verified] | `engine/observe-views.ts:1881-1900; tools/registry/foundation.ts:430-454` |
| F2 | **LOW** | Duplicated thermal projections | [source-verified] | `engine/observe.ts:952-953; engine/observe-views.ts:1881-1900; tools/registry/foundation.ts:430-454` |
| F4 | **LOW** | No dedicated thermal advisory tool | [source-verified] | `tools/registry (no get_thermal_status); engine/observe.ts:952-953` |

### F1 — MEDIUM — THI/wind-chill danger booleans carry no enabling tool on the index rows

`observe-views.ts:1892,1896` and `foundation.ts:443,447` emit bare `heatDanger`/`coldDanger` booleans. Separate intake alerts do attach `manage_livestock action:shelter` (`observe-alerts.ts:1183,1213`), but those are a different threshold and do not name the tool on the THI/wind-chill rows where mitigation seams live (`livestock-tick.ts:207-268`).

**Fix:** Add `enablingTool: 'manage_livestock action:shelter'` / `manage_water_ops` to the danger rows in both projections.

### F2 — LOW — Duplicated thermal projections

`observe.ts:952-953` declares the fields, `observe-views.ts:1881-1900` computes them for `buildObservation`, and `foundation.ts:430-454` recomputes them for `get_herd_status`. Values agree today because both call the same helpers, but the duplication is a drift risk.

**Fix:** Export one `thermalObservationFor(weather)` helper from `observe-views.ts` and call it in `foundation.ts`.

### F4 — LOW — No dedicated thermal advisory tool

Delivery is observation-only; no registry tool returns an index payload `[source-verified]`. An agent that only queries tools, not observation, has no index read.

**Fix:** Document observation-only delivery in `lat.md/information-programs.md`, or add a read-only `get_thermal_status` to `registry/observability.ts`.

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| F0 — 'no live tick or tool caller' hypothesis | CONFIRMED FALSE AGAIN — callers at `observe-views.ts:1881-1900` and `livestock-tick.ts:205-206`; re-exports `livestock.ts:711-721`, `public/engine.ts:373,557,856`. | [source-verified] |
| F3 — two heat-danger definitions in one payload | RESOLVED — both published payloads now use only `heatStressDanger` for heat (`observe-views.ts:1892`, `foundation.ts:443`); `stressIsDangerous(...,'heat')`/`HEAT_DANGER_THI=80` is exported but not published on those rows. | [source-verified] |
| No committed thermal counterfactual | RESOLVED — lens at `lifecycle-drivers-environmental.ts:1004`, present in committed reference. | [committed-artifact] + [source-verified] |

## Working mechanics (no fix needed)

- NWS-style `heatStressIndex` (`livestock-depth.ts:267`) and `coldStressIndex` (`:289`).
- Live danger flags in observation (`observe-views.ts:1881-1900`) and tick (`livestock-tick.ts:205-206`).
- Shelter/ventilation/water mutations change next-tick loss (`livestock-tick.ts:207-268`).
- Exports from `livestock.ts:711-721` and public barrels (`public/engine.ts:373,557,856`).
- Runtime probe: `heatStressIndex(32,50)=81`, `heatStressDanger(32,50)=true`; `coldStressIndex(-14,6)=-23`, cold danger `true` `[runtime-probed]`.
