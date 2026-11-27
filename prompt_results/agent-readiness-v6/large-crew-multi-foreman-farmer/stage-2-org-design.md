# Stage 2 — Org design

**Question:** Do `assign_report`, `get_org_chart`, `get_delegation_status` and `get_task_queue` enforce span limits, cycles, unknown managers and non-foreman supervisors with consistent hierarchy reads?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `orgChart`, `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5` exported | `src/farmbench/engine/delegation.ts` lines 33,36,103 | source-verified | Pass |
| `assertOrgHierarchy` validates cycles/managers | `engine/delegation.ts#assertOrgHierarchy` | source-verified | Pass |
| `assignReport` exported and tool-backed | `engine/delegation.ts#assignReport`; `tools/registry/delegation.ts#delegationToolEntries` | source-verified | Pass |
| Both status tools derive the same hierarchy | `delegationView`/`orgChart` used by `get_delegation_status` and `get_org_chart` (`tools/registry/delegation.ts:129`) | source-verified | Pass |
| `FOREMAN_TASK_ALLOWLIST` exported | `engine/delegation.ts:428` | source-verified | Pass |
| Observation publishes org/gates | `engine/observe-views.ts:2427,2604,2715` (`spanLimit`, `foremanAllowlist`) | source-verified | Pass |

## Trace

- **Public tools:** `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`, `promote_worker`.
- **Schema:** delegation entries are in one registry group; schemas admit `workerId`, `managerId`/`supervisorId` aliases.
- **Handler:** `assignReport` validates manager role (owner or foreman), span (`spanLimitFor` at `delegation.ts:84–85`), cycles and existence before mutation.
- **Engine mutation:** worker `reportsTo` field; hierarchy recomputed on every read.
- **Night caller:** `advanceDelegationNight` from `labor-system.ts:686` (and `:775,:791`).
- **Observation:** org nodes with direct reports and span limits; allowlist published in `observe-views.ts:2715`.
- **Ledger/NAV:** no direct posting at org design; payroll cost follows hourly work.

## What works

The hierarchy has one engine authority (`orgChart`) used by both status tools, so an agent sees a consistent tree. Spans are asymmetric (owner 10, foreman 5), cycles and unknown managers are rejected by `assertOrgHierarchy`, and the foreman allowlist is published in observation. Multiple foremen are reachable up to the owner span.

## What is broken or missing

The span constants and allowlist are engine constants; an agent that does not read `get_observation`/`get_delegation_status` may attempt over-span assignments and receive a rejection without the limit in `data`. `get_task_queue` and `get_delegation_status` are separate reads with no merged "org readiness" view. No runtime probe verified that a two-foreman tree with 10 hands is stable across a Night pass.

## Fix

Include `spanLimit`, `currentReports` and `foremanAllowlist` in `assign_report` rejection data and add a merged `crewOrg` block to `buildObservation`.

## Regression scenarios

- **Positive:** assign five reports to each of two foremen under the owner → `get_org_chart` shows two branches with `spanLimit: 5`.
- **Negative:** a sixth report to a foreman, a self-report, or a non-foreman manager returns a specific code with hierarchy unchanged.
