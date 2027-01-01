# 01 — Orientation

## Persona intent checked here

An injury-prevention manager first needs to read the current safety posture without hidden state: required certifications, worker coverage, incidents, PPE stock, fatigue/heat/strain exposure, filing deadlines and confined-space entry hazards.

## Tools and exact registration

| Public tool | Domain / phase | Provider schema keys (generated) | Availability predicate | Handler symbol |
|---|---|---|---|---|
| `get_safety_status` | `observe` / `*` | read-tool filter keys only (`cursor`, `days`, `limit`, `from_day`, `to_day`, `worker_id`, `year_index`, `zone_id`, …); no required args | always admitted (phase `*`) | `observeToolEntries` (`tools/registry/observe.ts:1548`) |
| `get_labour_compliance_status` | `compliance` / `*` | `action`, `days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id` | always admitted | `complianceToolEntries` (`tools/registry/compliance.ts:1002`) |
| `get_wellbeing_status` | `observe` / `*` | read-tool filter keys | always admitted | `observeToolEntries` (`tools/registry/observe.ts:1607`) |
| `get_bin_safety_status` | `storage` / `*` | `lot_id`/`lotId` family, `structure_id` | always admitted (no `prerequisite`/`available`) | `infrastructureToolEntries` (`tools/registry/infrastructure.ts:539`) |
| `get_worker_exposure` | `labor` / `*` | `worker_id`/`workerId` family | always admitted | `laborToolEntries` (`tools/registry/labor.ts:2158`) |

`get_safety_status` (`observe.ts:1548`) is the intended primary read: it returns `hazards` (the `state.safety.incidents` count), `ppeStock`, `ppe` (eligible workers, factor, per-line allocation), `heatFactor`, `strainExposure` (one row per worker from `workerStrainExposure`), `enablingTool: 'buy_ppe'`, `requiredCertifications` (`SAFETY_CERTIFICATIONS`), worker certification coverage, and `recentNotices` filtered to `SAFETY_INCIDENT | ROAD_RESTRICTED | LABEL_VIOLATION | REGULATORY_BLOCK`.

## End-to-end trace

- **Registration → dispatch**: `TOOL_REGISTRY` (built once, `tools/registry.ts`) → `availableToolsForState` (phase + `available` + `prerequisite` filters) → `validateToolArgs` closed schema → `invokeTool`. All four orientation tools are admitted; none is a placeholder.
- **Engine reads**: `get_safety_status` calls `ppeStatus`/`ppeHazardFactor` (`engine/labour-compliance.ts:185`) and `workerStrainExposure`/`heatInjuryFactor` (`engine/safety-system.ts:42,69`), deriving daily temperature with `weatherForRunDay` (`engine/weather.ts:2109`) for the run seed, climate and year.
- **Observation / alert**: `buildObservation` (`engine/observe.ts`) publishes the crew readiness view (`engine/observe-views.ts:7045`) including each employed hand's `injury`/`illness` (`observe-views.ts:7230`), and the deadline sweep (`engine/observe-alerts.ts:1125-1170`) publishes labour-filing and safety-inspection deadlines.
- **Ledger / NAV**: none of the orientation reads mutate state or post to the ledger; they are read-only projections.

## Evidence matrix

| Claim | Exact symbol | Evidence class |
|---|---|---|
| `get_safety_status` reports incidents, PPE, heat, strain and cert coverage | `tools/registry/observe.ts#observeToolEntries` (1548) | source-verified |
| `get_safety_status` omits worker injury and workers-comp claim state | `tools/registry/observe.ts#observeToolEntries` (1548) | source-verified |
| `recentNotices` filter excludes `WORKER_INJURY`/`WORKER_COMP_CLAIM`/`BIN_ENTRY_DENIED`/`BIN_DUST_FIRE_LOSS` | `tools/registry/observe.ts#observeToolEntries` | source-verified |
| Worker injury is visible through `get_observation.readiness.crew[].injury` | `engine/observe-views.ts` (7230) | source-verified |
| `get_labour_compliance_status` publishes filing deadlines, obligations and PPE allocation | `tools/registry/compliance.ts#complianceToolEntries` (1002) | source-verified |
| `get_bin_safety_status` publishes per-lot dust/fire risk and the `binEntryAllowed` verdict | `tools/registry/infrastructure.ts` (539) | source-verified |

## Stage assessment

- **Exposed / reachable**: pass. All orientation tools are single registrations, provider-visible, phase `*`.
- **Effective / observable**: partial. Orientation covers certifications, PPE, heat and strain, but not active injuries or comp claims (F-03). Worker-level exposure in `get_worker_exposure` uses a different weather authority than settlement (F-02).
- **Runtime**: not probed.

## Post-remediation status (2026-12-31)

The Stage assessment above is the pre-remediation snapshot. F-02 and F-03 are implemented and verified: `get_worker_exposure` now reads the calibrated `weatherForStateRead`/`weatherForRunDay` authority, and `get_safety_status` publishes per-worker injury/illness, workers-comp cover, claim totals and the widened safety-notice filter (including `BIN_ENTRY_DENIED`/`BIN_DUST_FIRE_LOSS`).

