# Stage 1 — Machine authority

Date 2026-12-29. Evidence class for this stage: **source-verified** (no runtime probe).

## Scope

`servicePivot` restores the documented gain and `pivotUniformityFactor` publishes uniformity;
a broken pivot cannot act as a functioning applicator.

## Evidence matrix

| Item | Trace | Evidence |
|---|---|---|
| Public tool / action | `manage_water_ops` `action: 'pivot'`; `inspect_pivot` (with `service: true`); `get_field_status` / `get_observation` readback | `tools/registry/water-operations.ts:88` (action enum `~36-45`, `pivot` branch `~214`), `tools/registry/field-work.ts:483` |
| Registration | exactly one `TOOL_REGISTRY` entry each; `agentSafe`/`placeholder` unset; no alias | static registry introspection (`TOOL_REGISTRY.filter`) |
| Domain / phase | `water` / `M/A/E` (`manage_water_ops`); `field_work` / `*` (`inspect_pivot`) | `tools/registry/water-operations.ts:88`; `field-work.ts:483` |
| Availability predicate | none (`available` undefined, `prerequisite` undefined); `manage_water_ops` action enum admits `pivot` | static registry introspection; `water-operations.ts` schema closure |
| Handler | `servicePivot(state, fieldId, clock)` | `engine/water-operations.ts:683` |
| Engine mutation | `hasIrrigationSystem(...) || parcelSupportsIrrigation(field.parcelFeatures)` gate; `pay(..., 'repairs')` 6,000 c; `pivotUniformityPct` = 95 when undefined, else `min(100, current + 8)` | `water-operations.ts:683-746`; `PIVOT_SERVICE_COST_CENTS = 6_000` (line 62), `PIVOT_SERVICE_GAIN = 8` (line 73) |
| Scheduler / Night caller | none (direct synchronous tool write); `advanceWaterOpsNight` runs frost/trough only | `water-operations.ts:479`; agronomy.ts:1294 / labor-system.ts:578 |
| Persisted state & invariants | `field.pivotUniformityPct` (no dedicated invariant beyond field state) | `engine/state/field-state.ts` |
| Observation / alert | `waterService.pivotUniformityPct`, `pivotUniformityFactor`, `pivotClogged`; `get_field_status` / observation field row `pivotUniformityPct` + factor; `manage_water_ops action:status` lists `pivots[]` | `observe-alerts.ts:4326-4328`, `observe-views.ts:5700-5706`, `water-operations.ts:375-380` |
| Ledger / NAV | `repairs` debit + `cash` credit 6,000 c via `pay`; pivot contributes **no** NAV | `water-operations.ts:340-365`; `scoring.ts:417` (water rights only) |
| Exact source symbols | `water-operations.ts#servicePivot`, `#PIVOT_SERVICE_GAIN`, `#PIVOT_SERVICE_COST_CENTS`; `water-rights.ts#pivotUniformityFactor`, `#walkPivotInspection` | — |

## Trace

1. **Exposed.** `manage_water_ops` is one registry entry with a closed schema whose `action`
   enum includes `pivot`; `inspect_pivot` is one entry with a `uniformityPct`/`service` schema.
   Neither carries an `available` predicate or a domain prerequisites.
2. **Reachable.** `servicePivot` requires either an existing right/pivot marker
   (`hasIrrigationSystem`) or a parcel with `irrigation_pivot`/`home_yard`
   (`parcelSupportsIrrigation`), plus `cashCents >= 6,000`. The standard opening parcel
   `home_place_40` has `home_yard`, so the action is reachable in the opening state.
3. **Executed.** The paid path goes through `pay(..., 'repairs')`, debits cash and writes
   `field.pivotUniformityPct`. The `service: true` path of `inspect_pivot` delegates to the same
   `servicePivot` (field-work.ts ~529).
   **Defect (SEAM-05):** the non-service branch of `inspect_pivot` also persists any supplied
   `uniformityPct` as the field's tracked state (field-work.ts ~558-573), with no fee, no
   `hasIrrigationSystem` check and no `service` flag. The caller can therefore set
   `pivotUniformityPct: 100` for 0 c, which moves `pivotUniformityFactor` from 0.5 to 1.0.
4. **Effective.** `pivotUniformityFactor` (`water-rights.ts:987`) feeds
   `deliveryFactor = stageWeight * uniformityFactor * setback.efficacyFactor` in
   `applyIrrigateCompletion` (`water-rights.ts:1885-1905`) and `walkPivotInspection` emits
   `PIVOT_UNIFORMITY`. **Defect (SEAM-04):** on any field with `zones` (the standard opening
   field), settlement is routed through `applyZoneDECommit` and the uniformity factor is never
   read.
5. **Observable.** The factor and clogged flag are published in the observation `waterService`
   block and the field row, so the agent can discover a clogged pivot.
6. **Settled and durable.** The service posts exactly 1 ledger entry; `pay` recomputes
   `cashCents` from the ledger. `servicePivot` is idempotent at 100 % (refuses re-charge), but
   reuses code `ALREADY_CONTAINED` (SEAM-11). No asset/NAV exists for a pivot (SEAM-03).
7. **Repeatable and economical.** Repeating the service at 8 points/call costs 6,000 c per call
   to a 100 cap; the same benefit is free through `inspect_pivot` (SEAM-05).

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Partial — paid path is correct; free `inspect_pivot` write bypasses it |
| Effective | Partial — factor is only consumed on the non-zoned route |
| Observable | Pass |
| Settled & durable | Partial — fee posts once; pivot has no NAV |
| Repeatable & economical | Fail — uniformity restorable for free |

**Stage verdict: partially functional** (blocking issues: SEAM-05, SEAM-04).

