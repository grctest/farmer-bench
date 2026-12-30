# Stage 3 — Advisory separation

Scope: verify `pests.ts#projectResistanceTrajectory` is advisory-only despite being the
published multi-season projection, and report whether any cross-season projection reaches
settlement.

## Evidence matrix

| Gate | Source symbol (file:line) | What current source does | Evidence class | Result |
|---|---|---|---|---|
| Projection helper | `projectResistanceTrajectory` (`pests.ts:1308-1345`) | Loops `seasons × sameModeUsesPerSeason`, calling `resistanceFactorAfterSpray`; streak is never reset inside the loop | source-verified | advisory |
| Callers (whole repo) | `tools/registry/observability.ts:3036` only (plus `tests/unit/engine/pests.test.ts`) | Read-only tool surface | source-verified | advisory-only |
| Tool surface is read-only | `get_spray_stop_status` (`observability.ts:2981`), `readOnly: true`, domain `observe`, phase `*`; field `resistanceTrajectory` at `:3036` | Returns a 3-season array; no ledger, inventory or field write | source-verified | pass |
| No settlement callers | grep of `projectResistanceTrajectory` across `src/` | Not referenced by `agronomy.ts`, `crop-operations.ts`, `soil.ts`, `ledger.ts` or `scoring.ts` | source-verified | pass |
| Seedbank projection separation | `projectWeedSeedbank` (`soil.ts:1287`) callers: `observe-alerts.ts:2876`, `observability.ts:497`, `observe-views.ts:5512` | `weed_projection:` alert sets `forecast: true`, `projectionSeasons: 1`, `settlementInput: false`; `weedRisk` sets `advisory: true` | source-verified | pass |
| Settlement resistance is recomputed, not projected | `fieldMoaResistance` reads actual completed orders including prior years (`agronomy.ts:645-760`) | Real state, not the projection | source-verified | pass |

## End-to-end trace (advisory surface)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tool | `get_spray_stop_status` (`observe`, phase `*`, read-only) | source-verified |
| Schema | generated fallback keys `fieldId`, `field_id`, `stopRule`, `stop_rule` | source-verified |
| Registration / availability | `TOOL_REGISTRY` (`registry.ts:882`); admitted, phase `*`, no `available` gate | source-verified |
| Handler | `observability.ts:2990` invoke | source-verified |
| Mutation | none (`readOnly: true`); returns `resistanceTrajectory` | source-verified |
| Scheduler/Night | none | source-verified |
| Persisted state | none written | source-verified |
| Observation/alert | field observation publishes real `sprayResistance`; projection is tool-only | source-verified |
| Ledger/NAV | none | source-verified |

## Stage verdict

**Pass on separation; the caveat is real but narrower than reported.** No cross-season
projection reaches settlement — `projectResistanceTrajectory` is reachable only through the
read-only `get_spray_stop_status` tool and unit tests. Note that the prior note "tests only /
no production caller" is now stale: it has a live advisory surface. The remaining defects are
that the published trajectory is not flagged `advisory: true`/`settlementInput: false` like
`weedRisk` (WR-01) and that it models fixed same-mode repetition from the current peak with no
rotation or mechanical relief, so it is not decision-relevant (WR-01, WR-02).
