# 87 Stage 1 — Orientation

Gate: **Partial** (source-verified).

## Evidence matrix

| Tool | Read surface | Evidence |
|---|---|---|
| `get_hire_market` | phase `*`, readOnly, closed schema (`seasonPhase,index`); returns pool size + every candidate (skill/reliability/wageAsk), `isPeak`, crewHint. Caller `seasonPhase` **overrides** clock phase for the preview (and is echoed as ignored) | `labor.ts:901-963` |
| `get_worker_performance` | `workerPerformanceReport`: moraleBand + resignationRisk per worker | `worker-performance.ts:336-360` (via grep) |
| `get_action_capacity` / observation | crew slots via `capacityResourcesForState`; ramp remaining published in observation alerts | `scheduler/capacity.ts:378`; `observe-alerts.ts:3182` |
| `get_upcoming_obligations` | existence in finance registry (not exhaustively traced); payroll due state also in Night notices/`labourManagement` snapshot (payrollOverdueDays, penalty quote, comp premium quote) | `labor-system.ts:1371-1390`; `tool-catalog.md:29` |
| Payroll facts before hiring | wagesPayable, dueDay/overdueDays persisted on `state.labour`; penalty assessed preserved | `labor-system.ts:1392-1406` |

## Trace notes
- All payroll/retention facts needed pre-hire are observable without a hidden tool (source-verified existence), but the market preview lies when caller passes `seasonPhase`: it previews the *requested* phase pool while labelling it ignored — consistent with the hire handler bug (stage 2), so preview/hire agree with each other and disagree with the clock. → H-04.
- Morale band is a pure function of stored morale (`crew-morale.ts:6-16`); housing/injury inputs enter via Night morale updates (stage 4).
All source-verified; runtime not re-probed.
