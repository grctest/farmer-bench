# Stage 1 — Orientation (before booking)

Evidence basis: seed not drawn (source-only audit; fixed-seed public-dispatcher probe skipped — runtime behavior not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

Persona question: can a label lawyer read crop/stage, product inventory, rate units, wind, buffer distance, bloom/pollinators, PHI/REI/plant-back clocks and resistance **before** any pass is booked, using only public tools?

## Evidence matrix

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Whole-farm readout | `get_observation` (`observe`, phase `*`, read-only); optional paging/detail keys | registered in `observeToolEntries`, no domain prerequisite, available every phase | `buildObservation` | none | none | reads state only; no write | fields, notices, alerts, deadlines, `labelGateInputs` | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Field status | `get_field_status` (`observe`, order 1.5, phase `*`, read-only); `fieldId`/`field_id`, `cursor`, `limit`, `detail` | `observabilityToolEntries`, phase `*`, no domain gate | `derivedForField` + field rows | none | none | reads field stand, soil, REI, plant-back, zones | `sprayLabelPolicy: sprayLabelPolicy()` published at top level | none | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (line 1214); `src/farmbench/engine/application-constraints.ts#sprayLabelPolicy` | source-verified |
| Label table | `get_crop_protection_label` (`observe`, order 1.97, phase `*`, read-only); optional `productId`/`product_id` | `w3ReadToolEntries` spread into observability, phase `*` | publishes `CROP_PROTECTION_LABELS`, `protectionProductLabel`, `CROP_STAGE_LADDER`, `REI_OVERRIDE_MODES` | none | none | none | `basis: 'provisional engine label magnitudes ...'`, `enablingTool: spray_field` | none | `src/farmbench/tools/registry/w3-read-tools.ts#cropProtectionLabelTool` / `#w3ReadToolEntries` | source-verified |
| Drift advisory | `get_drift_risk` (`community`, order 91, phase `*`); `cropId`/`crop`, `fieldId`/`field_id`, `windMs`, `windDirectionDeg`, `distanceToSensitiveM`, `bufferM` | `communityToolEntries`, phase `*` | `driftComplaintRisk` + `sprayDriftDecision` | none | none | none | `driftComplaintRisk`, `sprayDriftDecision`, `bufferCompliance` string, `neighbours` | none | `src/farmbench/tools/registry/community.ts` (lines 1904–1967); `src/farmbench/engine/community.ts#driftComplaintRisk` | source-verified |
| Scouting | `scout_field` (`field_work`, order ~15, phase M/A/E); `fieldId`, `focus`, paid visit variants | `fieldWorkToolEntries`, phase M/A/E; fresh read gates booking | `sprayThresholdBlock` consumer | charges fee + owner hours, appends bounded `scoutingHistory` | none | `field.scoutingHistory` (12-visit cap) | publishes `sprayLabelPolicy: sprayLabelPolicy()` at line 995 | cash/owner-hour posting in handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (line 418, 995); `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Inventory / work orders | `get_inventory`, `get_work_orders` (paged, phase `*`, read-only) | `observeToolEntries` | engine projections | none | none | none | reserved litres visible through order effects | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |

## Trace and current findings

- **Exposed:** `get_observation`, `get_field_status`, `get_crop_protection_label`, `get_drift_risk`, `scout_field` are each registered exactly once (`TOOL_BY_NAME` throws on duplicate), provider-visible, and phase-appropriate. **Pass** (source-verified).
- **Reachable:** all five are phase `*` or M/A/E and need no hidden enterprise; the opening fleet/fields exist. **Pass** (source-verified).
- **Executed / Effective:** label, stage ladder, REI modes and neighbour geometry are read from engine authorities; no caller value can change a read. **Pass** (source-verified).
- **Observable and recoverable — defect LAB-02 (High):** the same observation surface publishes two contradictory policy signals. `src/farmbench/engine/observe.ts#buildObservation` sets `labelGateInputs.strict: true` (line 452), while `get_field_status` and `scout_field` publish `sprayLabelPolicy: sprayLabelPolicy()` whose default is `mode: 'standard'` (`src/farmbench/engine/application-constraints.ts#sprayLabelPolicy`, default parameter `mode = 'standard'`). The `spray_field` description also promises standard as the default ("Label mode: standard prices ... pass strict ... to hard-block"). A text-only agent following the published policy will mispredict the gate. See [03-gate-checks.md](03-gate-checks.md) and [findings-and-fixes.md](findings-and-fixes.md).
- **Observable and recoverable — defect LAB-04 (High):** `get_drift_risk` computes `sprayDriftDecision(risk)` with a caller `bufferM` mitigation applied (`driftBufferMitigationFactor`), but the hard-blocking `spray_field` gate calls `driftComplaintRisk` without any buffer (default 0). The advisory can say PROCEED while the booking gate refuses with `PRECONDITION_FAILED`/`DRIFT_RISK_EXCEEDED`. See [05-rejection-taxonomy.md](05-rejection-taxonomy.md).
- **Settled / durable:** none of these reads mutate cash or state; no settlement concern at this stage. **Pass** (source-verified).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | one registry entry each, provider-visible, correct phase/domain |
| Reachable | Pass | phase `*`/M/A/E, no hidden prerequisite |
| Executed | Pass | real engine readers |
| Effective | Pass | publishes engine truth |
| Observable and recoverable | **Partial** | LAB-02, LAB-04 |
| Settled and durable | Pass | read-only |
| Repeatable and economical | Not verified | no authorized persona run |

No runtime success is claimed; all rows are **source-verified**.
