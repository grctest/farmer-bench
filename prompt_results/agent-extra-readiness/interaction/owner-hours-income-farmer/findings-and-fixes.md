# Findings and fixes

Audit of `prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md`, 2026-12-29. Runtime probes used seed 1; ruleset `realism_v1`; difficulty `standard`. All findings below are source-verified and runtime-probed unless noted.

## Confirmed working behavior

1. **Owner status observation** — `get_owner_status` returns workload and hours (`score`, `band`, `slipRate`, `restDayRecommended`, `hoursWorked`, `fatigue`, `stress`, `sleepDebt`) through `ownerStatusPayload`; read-only, phase `*`.
2. **Wage settlement** — `offFarmWageCents` prices hours × rate, `ancillaryIncomeCents`/`cappedAncillaryIncomeCents` cap it, and the ledger posts `cash`/`custom_work` once per recorded amount.
3. **Oversized wage request rejection** — `record_ancillary_income { offFarmHours: 13 }` returns `CAPACITY_EXCEEDED` with zero cash movement; 12 is accepted.
4. **Completed-work evidence** — custom work without a completed machine-bound harvest order returns `NO_WORK_EVIDENCE` and posts nothing.
5. **Cumulative phase/season caps** — caps truncate recorded income, remain visible in `data`, and share the same ledger seam with `accept_custom_job`.

## F1 — Custom-work owner-hour check is conditional and unit-based (medium)

**Symbols:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (`ownerHours` derivation and guard), `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours`, `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`.

**Finding:** the handler computes `ownerHours = numberArg(input, 'ownerHours', units + offFarmHours)` and only runs `ownerHourConflict` when `input.ownerHours !== undefined || offFarmHours > 0`. A custom-work-only call (posted offer, no off-farm hours, no explicit `ownerHours`) therefore skips the 12-hour bound entirely, and when it does run it compares job **units** (not derived hours) against 12. `accept_custom_job` meanwhile derives `round(units * hoursPerUnit + offFarmHours)` unconditionally. Probe: a 20-unit `custom_offer` (≈40 harvest hours) settled `OK` with `recordedCents: 6000` via `record_ancillary_income`, while the same request with explicit `ownerHours: 20` was rejected `CAPACITY_EXCEEDED`.

**Fix direction:** derive custom-work hours from the offer's service (`CUSTOM_JOB_HOURS_PER_UNIT`) unconditionally, and run the conflict check regardless of whether `offFarmHours` is zero or `ownerHours` is omitted.

**Positive regression:** assert `record_ancillary_income({ offerId: 20-unit offer, workOrderId })` returns `CAPACITY_EXCEEDED` and leaves cash unchanged.
**Negative regression:** assert a 4-unit harvest offer (8 derived hours) with valid completed work evidence still settles `OK` under the cap.

## F2 — Shared owner-day budget is not enforced or charged on `record_ancillary_income` (medium)

**Symbols:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (`OWNER_ANCILLARY_HOURS_AVAILABLE`), `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`, `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`, `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`.

**Finding:** the handler checks a per-request constant of 12 and never reads `ownerHoursForState` or writes `wellbeing.workedHoursToday`, unlike `accept_custom_job` and `hostAgritourism`, which project the request onto the shared day budget. Probe: with `wellbeing.workedHoursToday = 10`, `record_ancillary_income { offFarmHours: 6 }` returned `OK` with `recordedCents: 6000` and `workedHoursToday` still 10.

**Fix direction:** before settlement, reject when `ownerHoursUsed + derivedHours > ownerHoursCap` (or `ownerHoursBudget`, matching the shared daily allowance), and add settled hours to `wellbeing.workedHoursToday`.

**Positive regression:** at `workedHoursToday = 10`, a 6-hour request returns `CAPACITY_EXCEEDED` and posts nothing.
**Negative regression:** at `workedHoursToday = 0`, a 6-hour request settles `OK` and sets `workedHoursToday = 6`.

## F4 — Same-day repeat settlement is cap-bounded, not idempotent (observation)

**Symbols:** `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (completion marker and `settlementMarker`), `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`.

**Observation:** the custom-work completion marker records the day it settled; a replay on a later day returns `ALREADY_SETTLED`, but a same-day replay in a different phase posts again, bounded only by the shared phase/season caps (probe: morning 6000, afternoon 8000 for the same work order). The code comment documents this as intentional. Flagged so the "settle once" claim is read as once-per-day/cap-bounded rather than idempotent.

**Fix direction (optional):** key the completion marker on `(orderId, machineId)` without the day roll-over, if strict per-job idempotency is intended.

**Positive regression:** replaying the same `(offerId, workOrderId)` in a later phase should return `ALREADY_SETTLED`.
**Negative regression:** a distinct work order/machine pair on the same day still settles.

## Scope guardrail confirmed

No owner personal-life lifecycle was found: `wellbeing-system.ts` exposes operational fatigue/stress/sleep-debt and rest recommendation only. Worker injury/illness stay on the staffing path via `workerAvailable` and are not read by `record_ancillary_income`.

## Notes

- No source, test, catalog, config or `lat.md/` files were modified; `prior/` and `probes/` were left untouched.
- Probes were run through the public dispatcher `createRun`/`createSession`/`invokeTool` with `seed: '1'`; no live model provider was invoked.

