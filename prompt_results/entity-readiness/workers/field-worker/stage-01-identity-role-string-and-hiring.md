# Stage 1 — Identity, role string and hiring

Scope: verify `field` role, band 1500–2600¢, distinct bands, and wage validation. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Role string `field` | `WorkerRole` (`labour-management.ts:123-128`), `hire_worker` validRoles (`tools/registry/labor.ts:340-353`) | source-verified | accepted |
| Band 1500–2600¢ | `labour.json:10-13`, `ROLE_WAGE_BAND.field='field'` (`labour-management.ts:139-145`) | source-verified | distinct from machinery/livestock/logistics |
| Wage validation | `tools/registry/labor.ts:431-469` | source-verified | per-role when catalog present (FW-01 fallback when absent) |
| Live worker | `workerAvailable` (`labor.ts:418-425`) | source-verified | new hand schedulable |
| No role upgrade | hire handler validates role list; no silent promotion to operator | source-verified | role persists as hired |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `hire_worker` (single entry, `laborToolEntries`) |
| Registration / availability | `externalLaborAllowed`, headcount cap (`tools/registry/labor.ts:315,329-338`) |
| Handler | `:318-479` validates role/skill/wage/shift |
| Engine mutation | `WorkerState` appended with ramp stamps |
| Scheduler/Night caller | `capacityResourcesForState`, `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | `get_hire_market`, specific validation codes |
| Ledger/NAV settlement | hire cost + payable seams |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-01 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `field` hire at 2600¢ with catalog → OK.
- Negative: 2601¢ → `WAGE_OUT_OF_BAND`; without catalog 3200¢ currently accepted (FW-01).
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-01`. No runtime provider or full suite was run.
