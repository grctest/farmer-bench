# Findings and fixes — solo DIY farmer

Severity per prompt §6. Every fix names exact file:symbol. Regression scenarios are **proposed only, not executed**.

## SOLO-V6-01 — High — No fixed-seed no-hire margin (economic Not verifiable)
Evidence: committed artifact seeds 1–3 all unprofitable for the *scripted mixed* driver (`docs/reference/scripted-year-baseline.json:18-44`); no solo driver/baseline exists. Historical SOLO-01, still open.
Fix: add a solo persona driver/baseline (e.g. `runner/scripted.ts#runScriptedFarmYears` variant with `allowExternalLabor:false`, owner-only orders) publishing seed 1–3 NAV/profit in `docs/reference/scripted-year-baseline.json` via sanctioned regeneration (not hand-edited).
Proposed positive: seed 1 solo description completes 365d, `profitable` flag equals recomputed profit, ledger balanced. Proposed negative: same driver with `hire_worker` enabled must not be labelled solo; a profitable flag disagreeing with recomputed profit fails `reference:check`.

## SOLO-V6-02 — Medium — `rest_until_fit` cannot cover severity-3 recovery in one call
Evidence: `runner/dispatcher.ts:1542-1545` `Math.min(30, Math.max(2, recoveryNights))` vs `wellbeing-system.ts#OWNER_RECOVERY_DAYS:523` severity 3 = 45.
Fix: in `dispatcher.ts` rest_until_fit branch, loop `advanceSleepDays` in ≤30-day chunks until `ownerRecoveryGuidance(state).owner.available` or horizon/bankrupt, accumulating `simulatedDays`; keep `clampedToDays` only for horizon clamp.
Proposed positive: severity-3 owner (45 nights) → one `rest_until_fit` returns fit owner, recoveryDaysRemaining 0. Proposed negative: horizon in 10 days → returns `LIMIT_REACHED`/clamped with owner still unavailable and no day skipped past horizon.

## SOLO-V6-03 — Medium — Solo boundary for contractors is runConfig, not persona-enforced
Evidence: `hire_contractor` available unless `externalLaborAllowed===false` (`tools/registry/machinery/hire-contractor.ts:194`, `engine/labour-management.ts:154`); default true.
Fix: scenario opening for solo sets `runConfig.allowExternalLabor:false` (state seam in `labour-management.ts:147-151`) and `crewStrategyHint:159` already branches on it; document in solo driver. Optionally hide `get_contractor_market` detail in solo openings via `availableToolsForState` (`tools/registry.ts:757` pattern).
Proposed positive: solo opening → `hire_contractor`/`hire_worker` absent from `availableToolsForState`, owner tools present. Proposed negative: standard opening unchanged (both tools present).

## SOLO-V6-04 — Low — Dead enabling hint from `hire_contractor` tillage refusal
Evidence: `hire-contractor.ts:315-316` enablingTool `rest_until_fit` for trafficability; that tool's `available` requires owner unavailable (`tools/registry/labor.ts:846-850`).
Fix: `hire-contractor.ts` tillage branch — saturated → `set_drainage_outlet`, other trafficability → `advance_one_day`.
Proposed positive: fit owner, saturated field → hint `set_drainage_outlet` (registered, callable). Proposed negative: hint never names a tool whose `available(state)` is false for that state (assert in enabling-tool integrity check).

## SOLO-V6-05 — Medium — One-off chore hours not reserved from schedulable capacity by default
Evidence: `engine/scheduler/capacity.ts:751-755` chore reserve only if `runConfig.choreReserveEnabled` or env `FARMBENCH_CHORE_RESERVE=1`; `get_action_capacity` publishes `choreHoursReserved` (`tools/registry/scheduler.ts:272`) regardless. Standing duties do reserve (`capacity.ts:573`).
Fix: `resolveOverheadReserveHours` (`capacity.ts:737`) — include `choreReserveHours(state)` unconditionally (remove env opt-in), or stamp with `choreReserveEnabled` default true in standard openings.
Proposed positive: owner books 6h chores + field order → `crewSlotsAfterReserves` slots/hours reduced by chore hours. Proposed negative: no chores → capacity readout unchanged (bit-identical standard runs).

## SOLO-V6-06 — Low — Prompt-named lat map files absent
Evidence: `lat.md/` directory has no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, or `navigation.md` (read directory listing). Prompt §1 names them as current map.
Fix: either restore those files under `lat.md/` or update prompt §1 names to existing files (`validity.md`/`validity-evidence.md`/`engine-support.md`). No source change.
Proposed positive: every §1 path resolves. Proposed negative: `lat check` (not run here) would flag broken `[[…]]` links if files were merely renamed — verify before rename.
