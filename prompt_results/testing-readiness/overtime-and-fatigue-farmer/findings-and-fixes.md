# Findings and fixes — overtime-and-fatigue farmer

Severity-ranked from current source plus provider-free pure-helper probes. Every fix is **prose only**; no source, rules, golden files, fixtures or `lat.md` were changed. Probe results are labelled; all other claims are **source-verified**.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| OT-1 | **Medium / spec** | source-verified | `schedulableCrewSlots` (cited by prompt §3.4 and `lat.md/scheduler.md#Capacity`) takes no hours argument and applies a legacy `max(1, crew-1)` floor; live dispatch uses `availableCrewHours`/`crewSlotsAfterReserves` instead |
| OT-2 | **Low / doc** | source-verified | `fatigueGainForHours` uses a fixed 8-hour threshold rather than the worker's `shiftHours`; docs state this, but an auditor comparing to `workerAvailable`'s `shiftHours × 1.5` may misread it as inconsistent |

No Critical/High findings: fatigue, pay withholding and onboarding drag all hold, and the live capacity path is hours-aware.

---

## Medium / spec

### OT-1 — Wrong symbol cited for the capacity ceiling (source-verified)

**Where:** `src/farmbench/engine/scheduler/capacity.ts:483-496` (`schedulableCrewSlots`), versus `:420-476` (`availableCrewHours`, `crewSlotsAfterReserves`) and live callers `scheduler/index.ts:94,693`, `tools/registry-work-order-activation.ts:988`, `tools/registry/scheduler.ts:191`.

**Observed:** `schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)` returns `max(1, effectiveCrew-1)` for any positive reserve — a one-hand farm keeps a slot even if no productive hours remain. Its own comment (`:478-482`) says new callers should use `crewSlotsAfterReserves`, which returns zero slots when `crewHours <= 0`. The symbol survives only through public re-exports (`public/engine.ts:806`, `public/engine-operations.ts:142`). An audit that probes only the cited helper would wrongly report a cap bypass.

**Proposed fix (prose):**
1. Update `lat.md/scheduler.md#Capacity` and the prompt to cite `availableCrewHours`/`crewSlotsAfterReserves` as the capacity ceiling; label `schedulableCrewSlots` as a legacy slot-count helper.
2. Optionally extend the legacy function with an optional `requestedHours` parameter that returns 0 when the request exceeds `availableCrewHours`, keeping the two-argument behavior for existing callers.
3. Add a regression through `get_action_capacity` asserting zero slots when the hours budget is exhausted.

---

## Low / documentation

### OT-2 — Fatigue threshold basis (source-verified)
`src/farmbench/engine/labor.ts:104-109` uses 8 hours regardless of `shiftHours`, while `:270-276` uses `shiftHours × 1.5` as the per-assignment cap. Runtime probe: 12 hours → 20 fatigue points. Fix: make the distinction explicit in `lat.md/machinery-labor.md#Labor` (already partly there at `:33`) so an auditor does not flag a false inconsistency.

## What was verified as guarded

- **Fatigue:** `fatigueGainForHours` 5×(h−8), recovery 12, availability cutoff 90 — all runtime-probed with synthetic worker states.
- **Pay withholding:** unreviewed critical work fails at Night (`delegation.ts:412`), `failedReviewWithholdingCents` (`labor.ts:249-266`) prices from task hours, Night settlement calls it (`labor-system.ts:1048-1056`); `settleWorkerPay` withholding runtime-probed at 1000/1000.
- **Onboarding:** 14/16-day ramp, 1.25× hours factor runtime-probed; applied in `task-assignments.ts:905-921` and `scheduler/capacity.ts:203-211`.
- **No free skilled work:** dispatch-time qualification/fatigue gates in `scheduler/index.ts` and `operatorQualifiedForOperation`; skill floor at `task-assignments.ts:784-793`.

## Suggested verification after any future fix

- Seed-1 probe: assign a single worker 12-hour days for several days, assert fatigue rises above 90 and the next assignment is refused; skip `verifyTask` on a critical task and assert `withheldPayCents > 0` plus a `CRITICAL_TASK_REVIEW_FAILED` notice.
- Capacity probe: exhaust the phase hours reserve and assert `get_action_capacity` reports zero schedulable slots.
