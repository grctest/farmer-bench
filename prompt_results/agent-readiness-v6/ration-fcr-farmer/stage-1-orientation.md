# Stage 1 — Orientation (ration and FCR farmer)

**Stage verdict: Fully functional (technical).** Herd status, livestock inspect/reserves/growth and winter-ration reads are registered, state-derived and livestock-gated where applicable. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_herd_status` | read, paged | `foundationToolEntries` | `src/farmbench/tools/registry/foundation.ts` | Night herd tick | care-due reasons | source-verified |
| `manage_livestock action=inspect\|reserves\|growth_curve` | action aliases | `livestockToolEntries` + depth layer `registry-livestock-depth.ts#manageLivestockDepth` | `reserveQualityReport`, `reserveCoverageDays`, `weightAtAgeKg` | — | next feeding/water hint | source-verified |
| `get_winter_ration` | read | `fieldWorkToolEntries` `src/farmbench/tools/registry/field-work.ts` | thermal/feed/water cover from `thermalBandsForDay` `livestock-ration.ts` | — | enabling tool | source-verified |

## Findings raised in this stage

- None.
