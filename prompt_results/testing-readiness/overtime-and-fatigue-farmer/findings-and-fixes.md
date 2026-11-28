# Findings and fixes — overtime-and-fatigue farmer

Severity-ranked from **current** source plus provider-free helper probes (re-audit 2026-11-28). Every fix is prose only. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| OT-1 | **Medium / spec** | open (re-confirmed) | source-verified | `schedulableCrewSlots` (`capacity.ts:483-496`) takes no hours argument and applies a legacy `max(1, crew−1)` floor; live dispatch uses `availableCrewHours`/`crewSlotsAfterReserves` instead |
| OT-2 | **Low / doc** | open (re-confirmed) | source-verified + runtime-probed | `fatigueGainForHours` uses a fixed 8-hour threshold rather than `shiftHours`; docs state this, but an auditor comparing to `workerAvailable`'s `shiftHours × 1.5` may misread it |

No Critical/High findings: fatigue, pay withholding, onboarding drag and the live capacity path all hold.

**Now-resolved / corrected items:** none. This pass re-confirmed the repository-wide call-site check for `schedulableCrewSlots` (re-export-only) and runtime-probed the fatigue constant (`fatigueGainForHours(12) = 20`, recovery `12`); both prior findings remain accurate.

---

## Medium / spec

### OT-1 — Wrong symbol cited for the capacity ceiling (source-verified)

**Where:** `src/farmbench/engine/scheduler/capacity.ts:483-496` versus `:420-476` and live callers `scheduler/index.ts:94,693`, `tools/registry/scheduler.ts:192`, `tools/registry-work-order-activation.ts:988`.

**Observed:** `schedulableCrewSlots` returns `max(1, effectiveCrew−1)` for any positive reserve — a one-hand farm keeps a slot even if no productive hours remain. Its comment says new callers should use `crewSlotsAfterReserves`, which returns zero when `crewHours <= 0`. The legacy symbol survives only via public re-exports. An audit probing only the cited helper would wrongly report a cap bypass; the live path is hours-aware.

**Fix:** (1) update `lat.md/scheduler.md#Capacity` and the prompt to cite `availableCrewHours`/`crewSlotsAfterReserves`, labelling `schedulableCrewSlots` legacy; (2) optionally extend the legacy helper with `requestedHours` returning 0 beyond budget; (3) add a `get_action_capacity` regression for zero slots at exhausted budget.

## Low / documentation

### OT-2 — Fatigue threshold basis (source-verified + runtime-probed)
`labor.ts:104-109` uses 8 hours regardless of `shiftHours`, while `:270-276` uses `shiftHours × 1.5` as the assignment cap (probe: 12 hours → 20 fatigue). Fix: make the distinction explicit in `lat.md/machinery-labor.md#Labor` so an auditor does not flag a false inconsistency.

## Verified as guarded

- **Fatigue:** `fatigueGainForHours` 5×(h−8), recovery 12, availability cutoff 90 — probed constants.
- **Pay withholding:** unreviewed critical work fails at Night (`delegation.ts:412`), `failedReviewWithholdingCents` (`labor.ts:249-266`), `settleWorkerPay` applies it.
- **Onboarding:** 14/16-day ramp with 1.25× hours factor applied in `task-assignments.ts:905-921` and `capacity.ts:203-211`.
- **No free skilled work:** dispatch-time qualification/fatigue gates in `scheduler/index.ts` and `operatorQualifiedForOperation`; skill floor at `task-assignments.ts:784-793`.

## Suggested verification after any future fix

Seed-1 probe: assign 12-hour days until fatigue exceeds 90 and assert the next assignment is refused; skip `verifyTask` on critical work and assert withheld pay plus a review-failed notice; exhaust the phase hours reserve and assert `get_action_capacity` reports zero slots.
