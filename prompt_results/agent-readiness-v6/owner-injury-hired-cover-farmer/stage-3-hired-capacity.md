# Stage 3 — Hired capacity

**Verdict:** Fully functional. Hired workers arrive at bounded cost/skill and bind queued work orders through the shared scheduler; hiring raises the same crew slots the owner would have used.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Hiring tools | `src/farmbench/tools/registry/labor.ts`, `labor-payroll.ts` (`hire_contractor` in `machinery.ts`) | source-verified | pass |
| Crew derived from payroll | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:198-210,227` | source-verified | pass |
| Onboarding ramp factor | `capacity.ts#effectiveCrewHoursFactor:209-210` (`labour-ramp.ts`) | source-verified | pass |
| Operator binding | `scheduler/index.ts:717-729` (known operator check, fatigue re-check) | source-verified | pass |

## Complete trace

- **Exposed:** hiring tools registered once; `hire_contractor` gated by `externalLaborAllowed` (`registry.ts:727`).
- **Reachable:** bounded by cash, catalog wage/skill bands and owner binding authority.
- **Executed:** hired workers enter `state.labour.workers`, raising `crew: 1 + employed`; scheduler binds qualified hands.
- **Effective:** extra hired hours genuinely advance queued work; onboarding factor ramps slower new hands.
- **Observable/recoverable:** workforce status discloses employed hands and skill; enabling tool for external-labour gate.
- **Settled/durable:** payroll state persists; wages accrue at Night.
- **Repeatable/economical:** a second hiring cycle works; payback not re-probed.
- No open finding in this stage (but see F107-01: no obligation triggers the hire).

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `advanceOwnerWellbeingTick`, `rollOwnerInjury`, `requiredHiredCoverageShare` (0 callers), `ownerWorkOutcome`. Historical stage analysis above is retained.
