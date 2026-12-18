# Stage 10 — Observation and alerts

Verdict: **Partially functional**. Evidence class: **source-verified**; runtime not re-probed.

Window advice, status, budget view, winterisation/burst alerts, expiry and next enabling tools are published; the per-field drought capacity advisory uses the wrong source curve (IEW-01), and the budget view itself omits expiry.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| `get_water_status` publishes rights, remaining litres, per-source availability/cost, capacity, tariff, drought severity, recommended source | `tools/registry/water.ts:123–311` | source-verified | Pass |
| `irrigationWindowAdvice` on `get_water_status` and `get_field_status` | `water.ts:279–283`; `water-rights.ts#fieldWaterBudgetView:2241–2244` → `observability.ts:635` | source-verified | Pass |
| `fieldDecisionProjection` publishes source, flow, tariff, reliability, curtailment, pivot uniformity, next rejection code and expiry | `observe-alerts.ts:3777–3883` | source-verified | Pass |
| All eight rejection codes have sentences and enabling tools | `#WATER_REJECTION_SENTENCES`/`#waterRejectionEnablingTool` (observe-alerts.ts:3313–3345) | source-verified | Pass |
| Expiry observable before it bites (prior WATER-D resolved) | `expiresYearIndex` at `observe-alerts.ts:3878`; `NO_WATER_RIGHT` refined to `WATER_RIGHT_EXPIRED` at 3833–3840 | source-verified | Pass |
| Winterisation/burst alerts name the next tool | `observe-alerts.ts:1275–1291`; `infrastructure.ts#get_winterisation_status:593–648`; notices name `repair_burst_pipe` | source-verified | Pass |
| Per-field capacity advisory uses the right's drought curve | `water.ts:238` and `observe-alerts.ts:3812` call `wellCapacityMm` without `sourceType` | source-verified | **IEW-01** |
| `fieldWaterBudgetView` publishes remaining litres with curtailment but not expiry | `water-rights.ts:2224–2256`; `get_water_status.remainingLitres` ignores curtailment (226–231) | source-verified | **IEW-01** (minor) |

## Complete trace

- **Exposed:** `get_water_status` (phase `*`), `get_field_status` (phase `*`, observability domain), `get_winterisation_status` (phase `*`), `get_drainage_status`, `get_observation`. All provider-visible and registered once.
- **Reachable:** no prerequisites; an agent can ground itself before any purchase. `plannedMm`/`plannedAcres` are optional preview inputs with `projectedEnergyAdvisory: true`.
- **Executed:** `fieldDecisionProjection` resolves the field's right/well via `#ensureFieldWater`, repeats `selectWaterSource` for source ordering, probes the real gate with a 1 mm pass, and refines expiry. The `buildObservation`/`waterService` block is derived from persisted state and marked `basis: 'advisory-projection'`, `settlementInput: false`.
- **Effective:** the advisory changes the agent's decision inputs (source choice, pass size, repair timing) but never gates an action itself; the real gates are `assertIrrigationOrderGates` and `applyIrrigateCompletion`.
- **Observable and recoverable:** `nextRejectionCode` + `nextRejectionReason` + `enablingTool` give a concrete next step for every gate; `winterisation.overdue/dueDay`, `burst`, `burstUntilDay`, `repairDeadline`, `PIVOT_UNIFORMITY`/`WATER_CALLER_INPUT_IGNORED`/`IRRIGATION_CAPACITY_CLAMPED` notices disclose hidden state.
- **Settled and durable:** readers mutate no scored state (except the lazy `#ensureFieldWater` seam, which is an idempotent right/well creation by id). `buildObservation` and the status tools are pure projections of persisted fields; no cash or inventory is touched.
- **Repeatable and economical:** the 1 mm probe is safe (a `RangeError`-free positive depth) and non-destructive; repeated reads are stable. The material friction is the wrong drought curve on `wellCapacityMmAtAcres`/`flowPerHour` for surface rights (IEW-01) — the agent may size a pass to a capacity settlement will not deliver.

Finding raised at this stage: **IEW-01 (Medium)** — advisory capacity/flow omits `sourceType`; `get_water_status.remainingLitres` also ignores curtailment while `fieldWaterBudgetView` does not. Prior WATER-D is resolved.
