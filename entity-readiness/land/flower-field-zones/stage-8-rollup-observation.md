# Stage 8 — Heterogeneous-field rollup and observation

Verdict: **Not functional** for flowers. Rollup/description helpers are live and preserve heterogeneity for known crops, but no per-zone flower stage, cut counter, bunch yield or grade reaches an agent view.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower zone view |
| Reachable | Fail | No flower zone state |
| Executed | Fail | No flower rollup call |
| Effective | Fail | No heterogeneity preserved for flowers |
| Observable and recoverable | Fail | `buildObservation:2280` has no flower block |
| Settled and durable | Fail | No observed flower state |
| Repeatable and economical | Fail | No lagging-zone view to retry |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Field rollup is live | `src/farmbench/engine/field-zones.ts#rollupZoneScalars:249` | Aggregates zone scalars | source-verified |
| Heterogeneity detection is live | `src/farmbench/engine/crop-zones.ts#fieldRollupCropId:998`, `#isHeterogeneousField:1014` | Reports mixed zones for known crops | source-verified |
| Zone description is live | `src/farmbench/engine/field-zones.ts#describeFieldZones:517` | Human-readable zone view | source-verified |
| Zone yield factor is live | `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor:170` | Zone heterogeneity in yield | source-verified |
| Observation is live | `src/farmbench/engine/observe.ts#buildObservation:2280` | No flower zone block | source-verified |
| Design intent requires heterogeneity | `lat.md/spatial-realism.md:9-11` | Zones and rollup documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower zone view tool.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `describeFieldZones:517` describes known zones.
4. **Engine mutation.** No flower zone state.
5. **Scheduler / Night caller.** Zone advance runs generically.
6. **Persisted state + invariants.** No flower cut/grade state.
7. **Observation / alert.** `buildObservation:2280` cannot show per-zone flower status.
8. **Ledger / NAV settlement.** No flower zone cash.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FZONE-08 (High). Fix: add per-zone flower fields (stage, cut counter, bunch yield, grade, next tool) to `describeFieldZones:517` and `buildObservation:2280`, preserving heterogeneity instead of averaging it away. See `findings-and-fixes.md`.
