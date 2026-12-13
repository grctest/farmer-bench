# Consequence audit - farm structures, fuel and energy

Scope: opening `scenario.ts#STRUCTURES` (`barn`, `machine_shed`,
`grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence`),
`PROTECTED_STRUCTURES` kinds (`greenhouse`, `high_tunnel`, `nursery`,
`cold_frame`) and energy/power seams (solar/wind/digester, generator).
Crops, livestock, finance and weather are coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard (`realism_v1` where extra seams matter) |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days; 730 for year-boundary claims |
| Runtime | **not re-probed** |

## Overall verdict: Partially functional

Technical support: **Partially functional**. Storm/flood write-down, repair,
storage spoilage, fuel quality/leak, power outage/generator and protected
cultivation all have live paths. But protected yield and frost buffer ignore
the condition of their own structure (F1), protected energy is silently
skipped when cash is short (F2), and the protected-structure cap is only an
invariant (F3).

Economic result: **Partially functional**. Repairs, fuel, energy and NAV
write-downs settle from persisted state; damaged structures can still deliver
full protected benefit, overstating economics. No run was executed.

## Evidence classes

source-verified (findings), committed-artifact (structures/catalog),
historical (prior 12 run as a lead), runtime-probed (none).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`,
`verification.md`.

## Caveats

No tests, lint, typecheck, `lat check`, full checks or providers. The named
implementation-map docs `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent from this tree.
