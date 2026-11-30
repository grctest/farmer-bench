# Stage 1 — Identity, role string and hiring

Scope: verify `logistics` role, band 1700–3000¢, distinct from CONTRACTOR hauling, no caller-forged CDL exemption. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Role string `logistics` | `WorkerRole` (`labour-management.ts:123-128`), `hire_worker` validRoles | source-verified | accepted |
| Band 1700–3000¢ | `labour.json:20-22`, `ROLE_WAGE_BAND.logistics='logistics'` (`labour-management.ts:139-145`) | source-verified | distinct from field/machinery/livestock |
| Wage validation | `tools/registry/labor.ts:431-469` | source-verified | per-role with catalog; fallback gap (LG-01) |
| Worker not CONTRACTOR | hire handler creates `WorkerState`; contractor booking is a different registry | source-verified | hired haul separate channel |
| Exemption radius | `cdlExemptMiles` from `FARM_CDL_EXEMPT_MILES` catalog constant, not caller | source-verified | cannot forge |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `hire_worker` (single entry), logistics registries |
| Registration / availability | `externalLaborAllowed`, headcount cap |
| Handler | `tools/registry/labor.ts:318-479` |
| Engine mutation | `WorkerState` appended; no `cdlExemptMiles` arg |
| Scheduler/Night caller | `capacityResourcesForState`, `createLaborSystem` |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | role/wage echoed; validation codes |
| Ledger/NAV settlement | hire cost + payable seams |
| Evidence class | source-verified (no runtime probe) |

## Findings

LG-01 (Low), LG-SEAM (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `logistics` hire at 3000¢ with catalog → OK.
- Negative: 3001¢ → `WAGE_OUT_OF_BAND`; without catalog 3200¢ currently accepted (LG-01).
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LG-01`, `LG-SEAM`. No runtime provider or full suite was run.
