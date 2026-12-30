# Risk

**Scope:** `driftComplaintRisk` derives complaint likelihood from wind, buffer and neighbour state, not a caller flag.

Audit context: seed `scenario-farm-year`, ruleset `realism_v1`, opening `farm-year-1y`, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — the named risk function is state-derived and live, but two advertised mitigations are not enforced at the booking gate.**

`driftComplaintRisk` (`src/farmbench/engine/community.ts:984`) derives continuous risk from neighbour geometry, kind/sensitivity, wind speed/direction and an optional planned `bufferM`. `spray_field` calls it with weather derived from `dailyWeather(seed, day)` and the field's stand crop (caller wind is never read), and holds the booking when `sprayDriftDecision` exceeds `SPRAY_DRIFT_RISK_TOLERANCE` (0.25). On completion, `applySprayDriftComplaints` re-derives risk from the seeded spray-pass geometry and rolls a seeded complaint. The two gaps are that the booking gate passes no planned buffer, even though `get_drift_risk` accepts and prices one, and that `waterSetbackGate` (30 m) is only a readout, never an enforcement gate.

## Gate evidence matrix

| Gate | Result | Evidence | Source | Class |
|---|---|---|---|---|
| Exposed | pass | `get_drift_risk` (community order 91) and `spray_field` (field_work order 15) are in `communityToolEntries`/`fieldWorkToolEntries`; both reach `TOOL_REGISTRY`, are non-placeholder and provider-visible. | `src/farmbench/tools/registry/community.ts:1950`; `src/farmbench/tools/registry/field-work.ts:355`; `src/farmbench/tools/registry.ts:203`, `:882`, `:1006` | source-verified |
| Reachable | pass | Default opening has seven neighbours at 0.4–4.2 km including a water body, beekeeper, sensitive orchard and adjacent corn farm; `F-001` carries `distanceToWaterM: 60` from the `home_place_40` catalog features. Weather is seeded from `dailyWeather(seed, day)`. | `src/farmbench/catalog/data/community/neighbours.json`; `src/farmbench/engine/scenario.ts:431-437`, `:693`; `src/farmbench/tools/registry/community.ts:1974` | source-verified |
| Executed | pass | `spray_field` computes `sprayDriftDecision(driftComplaintRisk(state, weather, field crop))` and returns `PRECONDITION_FAILED` + `enablingTool: get_drift_risk` when it does not proceed. On completion, `applySprayDriftComplaints` derives risk again and calls `recordDriftComplaint` on the seeded exposure roll. | `src/farmbench/tools/registry/field-work.ts:370-393`; `src/farmbench/engine/crop-operations.ts:1296`; `src/farmbench/engine/spray-ticket-terms.ts:322`; `src/farmbench/engine/crop-interventions.ts:344-426` | source-verified |
| Effective | **partial** | `driftComplaintRisk` reads neighbour state/wind/geometry, not a caller flag; `get_drift_risk` ignores caller `windMs`/`windDirectionDeg` and only prices caller `bufferM` as advisory. However: (a) `spray_field` calls `driftComplaintRisk` with default `bufferM = 0`, so a planned buffer shown by `get_drift_risk` cannot unlock the HOLD; (b) `waterSetbackGate` is consulted only by the read-only `get_drift_risk` and never blocks a spray. | `src/farmbench/engine/community.ts:984-1034`, `919-953`; `src/farmbench/tools/registry/community.ts:1974-2007`; `src/farmbench/tools/registry/field-work.ts:370-377`; `src/farmbench/engine/application-constraints.ts:351-362` | source-verified |
| Observable | pass | `get_drift_risk` returns risk, decision, tolerance, crop neighbours, `waterSetback`, and the community report. Field observation publishes `driftBand` and `driftDecision`; complaint alerts surface via `communityAlerts`. | `src/farmbench/tools/registry/community.ts:1981-2014`; `src/farmbench/engine/observe-views.ts:5788-5870`, `:7651`; `src/farmbench/engine/community.ts:1831-1856` | source-verified |
| Settled & durable | pass (state-bound) | Drift complaint effects post once per order/neighbour via `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` and a persisted `ComplaintRecord` (bounded 64 per neighbour); standing is clamped 0..100 and validated by `assertCommunity`. | `src/farmbench/engine/crop-interventions.ts:412-426`; `src/farmbench/engine/community.ts:606`, `:791-856`, `:1107-1147`; `src/farmbench/engine/state/invariants-community.ts:17-73` | source-verified |
| Repeatable & economical | **partial** | Risk is deterministic per seed/day/geometry, but the advertised buffer mitigation is one-way (readout only), and the complaint recovery defect in NSC6-01 leaks standing economy. | `src/farmbench/engine/community.ts:969-1034`; `src/farmbench/tools/registry/field-work.ts:370-393`; see NSC6-01 | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `get_drift_risk` (`cropId`/`crop`, `fieldId`/`field_id`, `windMs`, `windDirectionDeg`, `bufferM`); `spray_field` (required `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc`; optional ticket `bufferM`, `stopRule`, etc.) |
| Registration & availability | Both are in `communityToolEntries`/`fieldWorkToolEntries`, admitted through `providerVisibleTools`, phase `*` (`get_drift_risk`) and `M/A/E` (`spray_field`); no state `available` predicate or `prerequisite` |
| Dispatcher path | `TOOL_REGISTRY` → `availableToolsForState(state, phase)` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` |
| Handler | `get_drift_risk` (`tools/registry/community.ts:1950`) → `driftComplaintRisk`, `sprayDriftDecision`, `waterSetbackGate`; `spray_field` (`tools/registry/field-work.ts:355`) → `driftComplaintRisk` + `createSprayWorkOrder` |
| Engine mutation | `applySprayDriftComplaints` (`engine/crop-interventions.ts:344`) computes seeded geometry and calls `recordDriftComplaint` (`engine/community.ts:1073`) → `recordDriftComplaintAtMagnitude` (`:1107`) → `recordNeighbourComplaint` (`:791`) |
| Scheduler / Night caller | Spray completion path in `engine/crop-operations.ts:1296` (and `spray-ticket-terms.ts:322` for a worked-through stop breach); Night complaint events in `lifecycle-night.ts:15` |
| Persisted state / invariants | `NeighbourState.standing`, `.complaints`, `.complaintRecords` (bounded 64 per neighbour); `Notice` `NOTICE-SPRAY-DRIFT-*`; `ComplaintRecord` id `COMPLAINT-SPRAY-*`; `assertCommunity` validates standing and complaint count |
| Observation / alerts | `get_drift_risk`, field observation `driftBand`/`driftDecision`, `communityObservationBlock`, `communityAlerts` |
| Ledger / NAV | No ledger posting for risk or complaint; standing re-prices neighbour trades (`communityStandingMultiplier`), co-op premium band, and `environmentalQualityBreakdown.standingCents` |
| Exact source symbols | `driftComplaintRisk`, `driftBufferMitigationFactor`, `SPRAY_DRIFT_RISK_TOLERANCE`, `sprayDriftDecision`, `waterSetbackGate`, `applySprayDriftComplaints`, `recordDriftComplaint` |
| Evidence class | source-verified; no runtime probe |

## Traced gaps

- **NSC6-02 (Medium, new): the booking gate ignores the planned buffer.** `get_drift_risk` advertises `bufferApplied` and a lower risk for a caller `bufferM` (`tools/registry/community.ts:1981-1999`), and `driftComplaintRisk` accepts `bufferM` (`engine/community.ts:984`). But `spray_field` calls `driftComplaintRisk(state, weather, cropId)` with no `bufferM` (`tools/registry/field-work.ts:371-377`). A field whose raw risk exceeds 0.25 still returns `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED` even when the planned buffer shown in `get_drift_risk` is within tolerance.
- **NSC6-03 (Medium, new): the 30 m water setback is not enforced.** `waterSetbackGate` returns `WATER_SETBACK_VIOLATION`, and `WATER_SETBACK_VIOLATION` is mapped in the game language table, but `waterSetbackGate` is called only from `get_drift_risk` (`tools/registry/community.ts:2007`). The `spray_field` HOLD gate uses only `driftComplaintRisk`; the hard label buffer uses `label.bufferM` (10–20 m in `CROP_PROTECTION_LABELS`, `application-constraints.ts:714-785`). A field between 20 m and 30 m from a water body can therefore pass the label gate and spray; only an advisory readout reports the violation.
- **F112-03 (buffer-aware `driftComplaintRisk`) and the notice-derived/persisted record changes remain addressed** and are not re-reported: the library accepts `bufferM`, the record carries `kind`/`magnitude`, and `respond_to_complaint` prefers the persisted kind (`community.ts:704-749`, `:791-856`).

## Findings referenced

- NSC6-02 (Medium): `spray_field` HOLD gate ignores planned `bufferM`.
- NSC6-03 (Medium): `waterSetbackGate` is advisory only; 30 m setback not enforced.

