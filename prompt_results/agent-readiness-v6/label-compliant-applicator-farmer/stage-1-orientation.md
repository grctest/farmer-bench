# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Gate inputs visible before booking | get_crop_protection_label, get_field_status, get_observation, scout_field, get_drift_risk | All registered once: w3-read-tools.ts:223, observability.ts (order 1.5), observe.ts:0, field-work.ts, community.ts:1629; phase M/A/E or * | Read-only handlers; `buildObservation` at observe.ts:2280 with callers in engine-core/engine/grid-tick | None (reads) | Observation shape; invariants on field chemical state | `noticeEnablingTool` names enabling tools (observe-alerts.ts:2310) | n/a | w3ReadToolEntries, observabilityToolEntries, buildObservation, noticeEnablingTool | source-verified |
| Label table is readable before spray | get_crop_protection_label | Single read-only entry; `*`, no placeholder | Publishes `CROP_PROTECTION_LABELS`, `CROP_STAGE_LADDER`, `REI_OVERRIDE_MODES` | None | Engine table, no mutation | basis + enablingTool string | n/a | w3-read-tools.ts:223, application-constraints.ts:518 | source-verified |
| Legal context is derived from state | no dedicated tool; derived in create path | `sprayLegalContextWithBuffer` invoked only by `createSprayWorkOrder` | Derives harvest/REI/plant-back/neighbour distance with caller overrides | n/a | `field.rei`, `plantBackAppliedDay`, pending harvest order | Not published as a dedicated readout | n/a | work-order-planning.ts:389-484 | source-verified |

## Complete source trace

`get_crop_protection_label` is a read-only `w3ReadToolEntries` entry (w3-read-tools.ts:223) that publishes the engine label table, `CROP_STAGE_LADDER` (application-constraints.ts:616) and `REI_OVERRIDE_MODES` (foundation-seams.ts:101). `get_field_status` is the order-1.5 `observabilityToolEntries` read; `get_observation` is order 0 and its `buildObservation` producer has live callers in `engine-core.ts`, `engine.ts` and `grid-tick.ts`. `scout_field` is a paid field-work action whose resistance advice is now profile/seam-derived (`lat.md/precision-agronomy.md`). `get_drift_risk` is a single `community` entry (community.ts:1629). Nothing in the read surface publishes the derived legal context itself — the agent sees field stamps and neighbour geometry, not the computed buffer/hours check; that is the source of L-02.

## Stage findings

- L-02: derived legal context is not a dedicated observation; caller values do the binding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
