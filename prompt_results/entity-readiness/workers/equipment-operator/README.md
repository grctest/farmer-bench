# Equipment operator — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — Low — OPEN — stale wage-band numbers in prompt.

- **Technical support:** source-verified present; no open engine defect.
- **Economic result:** not established; wage/overtime/penalty paths source-traced, no fixed-seed run.
- **Evidence classes:** `source-verified` (direct reads at HEAD `b170effb`, 2026-11-28); `runtime-probed` (none); `committed-artifact` (earlier fix commits, dated only); `historical` (prior folders, not used for status).

## Persona / opening scenario (recorded, not executed)

Seed `farmbench-audit-049-operator`; ruleset `standard`; farm hires operators as default working capacity for planting/spraying/harvest support/hauling; horizon 365 days / M-A-E-N phases. No runtime probe: dispatcher success is **not** claimed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and hire | `stage-1-identity-role-and-hire.md` | Functional (OPE-01 Low) |
| 2 Assignments and conditions | `stage-2-assignments-and-conditions.md` | Functional (OPE-04 Low) |
| 3 Skills, certifications, training | `stage-3-skills-certifications-training.md` | Functional |
| 4 Scheduling, capacity, fatigue | `stage-4-scheduling-capacity-fatigue.md` | Functional (OPE-05 Low) |
| 5 Task assignment and review | `stage-5-task-assignment-review.md` | Functional |
| 6 Payroll, morale, retention | `stage-6-payroll-morale-retention.md` | Functional |
| 7 Safety, PPE, health | `stage-7-safety-ppe-health.md` | Functional |
| 8 Performance and autonomy | `stage-8-performance-autonomy.md` | Functional |
| 9 Duty engine interactions | `stage-9-duty-engine-interactions.md` | Functional |
| 10 Failure modes | `stage-10-failure-modes.md` | Functional |
| 11 Observation | `stage-11-observation.md` | Functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-repeatability.md` | Not economically verified |

## Open findings (all Low)

1. `OPE-01` — prompt states 1500–3200¢ validation; source validates the `machinery` band 1800–3200¢ via `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:139-145`). The key/role mismatch is handled; prompt numbers stale.
2. `OPE-04` — prompt attributes cold-start/calibration to `scheduler/index.ts`; live gates are in `machinery-system.ts` (`coldStartFailureRisk`, `calibrationOverdue`) and `scheduler/machine-capability.ts:235`, not `scheduler/index.ts`.
3. `OPE-05` — private `runNightDomainPasses` (`labor-system.ts:678`) and `rollInjury` (`:184`) cited as public symbols; public entry is `createLaborSystem` (`:719`).

## Now-fixed since the prior audit (still fixed)

- `OPE-02` **(was High)** — `hire_worker` description no longer advertises cert declarations at hire; it states certs must be earned via the paid exam (`tools/registry/labor.ts:317`). Handler rejects declared certs (`:481-497`), now consistent.
- `OPE-03` **(was Medium)** — `assign_task` passes `overtimeAllowed: workerHours > worker.shiftHours` and `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`tools/registry/field-work.ts:826`), matching the Night path (`labor-system.ts:894-898`) and machinery-configure. **FIXED**; verified at source level only.

See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — Low — OPEN — stale wage-band numbers in prompt.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `OPE-01` — Low — Low — Low — OPEN — stale wage-band numbers in prompt
- `OPE-04` — Low — Low — Low — OPEN — cold-start/calibration citation drift
- `OPE-05` — Low — Low — Low — OPEN — private Night/injury helpers cited as public symbols

Resolved since the prior audit:

- OPE-02/OPE-03 (cert gate / overtime flag) — **Re-verified fixed:** `hire_worker` description requires earned certs and `assign_task` passes the real overtime flag/multiplier; cold-start/trafficability are shared pre-bind gates in `scheduler/machine-capability.ts`; `COLD_WEAR_MULTIPLIER`/`COLD_START_UPSET_PCT` (`machinery.ts`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
