# Stage 1 - Orientation

Persona reads hazards, certifications, PPE, incidents, fatigue and bin-entry safety before acting. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Tool | Source entry | Domain | Phase |
| --- | --- | --- | --- |
| `get_safety_status` | `src/farmbench/tools/registry/observe.ts:1440-1496` | `observe` | `*` |
| `get_labour_compliance_status` | `src/farmbench/tools/registry/compliance.ts:982-1032` | `compliance` | `*` |
| `get_wellbeing_status` | `src/farmbench/tools/registry/observe.ts:1498-1515` | `observe` | `*` |
| `get_bin_safety_status` | `src/farmbench/tools/registry/infrastructure.ts:479-570` | `storage` | `*` |

All four are non-placeholder, provider-visible entries in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:787,986`) with no `available`/`prerequisite` predicate (`availableToolsForState`, `955-979`).

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one registration each, correct phase `*` | pass | registry entries above | source-verified |
| Reachable | available in every phase and every opening state | pass | `availableToolsForState` | source-verified |
| Executed | handlers are pure reads over persisted state/weather | pass | entries above | source-verified |
| Effective | PPE allocation + hazard factor, heat factor, strain exposure, certs by worker | pass | `get_safety_status` (`1452-1483`); `ppeStatus` (`labour-compliance.ts:231-250`); `heatInjuryFactor` (`safety-system.ts:73-76`) | source-verified |
| Effective | injuries and incidents visible | **partial** - reports `state.safety.incidents` only; worker injuries/claims are not in the payload (WS-04) | `observe.ts:1449-1468` | source-verified |
| Effective | filing deadlines and liabilities visible | pass | `get_labour_compliance_status` (`992-1028`) | source-verified |
| Effective | bin-entry gates + dust/fire risk | pass, but temperature basis differs from the entry handler (WS-05) | `get_bin_safety_status` (`528-552`), `binSafetyStatus` (`bin-entry.ts:303-349`) | source-verified |
| Observable | enabling tool disclosed | partial - one hardcoded `buy_ppe` (WS-01) | `observe.ts:1475` | source-verified |
| Durable | reads only | pass | - | source-verified |

## Trace

1. **`get_safety_status`** reads `state.safety.incidents`, `ppeStatus(state)` (eligible workers, factor, per-line allocated units), today's `tMaxC` from `weatherForRunDay`, `heatInjuryFactor(tMaxC)`, per-worker `workerStrainExposure`, `SAFETY_CERTIFICATIONS`, and the last five notices whose code is `SAFETY_INCIDENT`/`ROAD_RESTRICTED`/`LABEL_VIOLATION`/`REGULATORY_BLOCK`.
2. **`get_labour_compliance_status`** publishes `LABOUR_FILING_REQUIREMENTS`, filed records, PPE lines, `ppeStatus`, the hazard factor, unfiled markers from `programsState.applications`, Night-charged obligations, and per-filing late-day/liability previews.
3. **`get_wellbeing_status`** projects `ownerStatusPayload(state.extendedSystems.wellbeing)` (`wellbeing-system.ts:389-...`): fatigue, stress, sleep debt, consecutive work days, recommendation, guardian-dog disposition/liability.
4. **`get_bin_safety_status`** derives `air = storageAirForDay({}, daily)` (mean of tMin/tMax and RH), resolves the persisted confined-space gates via `resolveBinEntrySafety`, and for each lot returns `binSafetyStatus` plus `binEntryAllowed`.
5. **Observation.** `buildObservation` (`engine/observe.ts`) separately publishes worker rows including `injury`/`illness` (`observe-views.ts:4122`), so injuries are visible in the general observation even though the dedicated safety status omits them.

## Notes

- `get_safety_status` calls `weatherForRunDay` without a try/catch (unlike `get_bin_safety_status`), so a weather failure would surface as a harness error rather than a degraded read.
- The safety status's `enablingTool` is always `buy_ppe`; missing certification, heat and strain hazards point at the same lever (WS-01).
- `WORKER_INJURY` notices map to `hire_worker` in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:3903`), while the real recovery tools are `rest_worker`/`set_worker_schedule` (WS-16).
