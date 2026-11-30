# Stage 1 — Identity, role string and hiring

Scope: verify `livestock` role, band 1600–2800¢, and that milker/stockperson are specialties, not role strings. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Role string `livestock` | `WorkerRole` (`labour-management.ts:123-128`), `hire_worker` validRoles | source-verified | accepted |
| Band 1600–2800¢ | `labour.json:14-17`, `ROLE_WAGE_BAND.livestock='livestock'` (`labour-management.ts:139-145`) | source-verified | distinct from field/machinery/logistics |
| Wage validation | `tools/registry/labor.ts:431-469` | source-verified | per-role with catalog; fallback gap (LW-01) |
| Specialties not roles | `WORKER_SPECIALTIES.milker/stockperson` (`workforce.ts:29-34`) | source-verified | minSkill 0.5, attached via seam (LW-02) |
| Live worker | `workerAvailable` (`labor.ts:418-425`) | source-verified | new hand schedulable |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `hire_worker` (single entry), five worker registries each once |
| Registration / availability | `externalLaborAllowed`, headcount cap |
| Handler | role/skill/wage validation (`tools/registry/labor.ts:318-479`) |
| Engine mutation | `WorkerState` appended; no specialty field on raw worker |
| Scheduler/Night caller | `capacityResourcesForState`, `createLaborSystem` |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | role/wage echoed; specific validation codes |
| Ledger/NAV settlement | hire cost + payable seams |
| Evidence class | source-verified (no runtime probe) |

## Findings

LW-01 (Low), LW-02 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `livestock` hire at 2800¢ with catalog → OK.
- Negative: 2801¢ → `WAGE_OUT_OF_BAND`; without catalog 3200¢ currently accepted (LW-01).
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-01`, `LW-02`. No runtime provider or full suite was run.
