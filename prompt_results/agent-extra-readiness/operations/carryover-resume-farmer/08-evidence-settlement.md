# Stage 8 — Evidence and settlement: is a fixed-seed year observably enforcing the rules?

**Verdict: partial.** The engine emits durable, agent-visible evidence (notices, telemetry,
state stamps) for the gated paths, and committed tests pin the numeric boundaries. Two settlement
claims are cosmetic: the resume-cancel sunk cost is always zero, and the "single comparator"
evidence is not stamped by the Night path. No runtime probe was re-run, so this is static
evidence only.

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/finance.md#Ledger` require settlement through
balanced ledger postings; `lat.md/tools.md#Observations` requires observable state; the prompt
asks whether the rules are live/observable rather than cosmetic over a 365-day season.

## What works (source-verified)

- **State evidence:** `resumeWorkOrder` (work-orders.ts:837–862) clears `pausedDay`,
  `pausedYearIndex`, `pausedReason` and stamps `status: 'active'` / `lastProgressTick`;
  `cancelWorkOrder` (865–874) releases bindings and stamps `pausedReason` with the cancel reason.
  `setResumeConditions` persists gates on the order (stage 2).
- **Notice evidence:** `applyResumeCancel` (carry-over.ts:750–796) emits a unique
  `RESUME-CANCEL-<year>-<day>-<order>` notice; the Night pass emits `STALE_PAUSED_ORDER` and
  `OVERDUE_ORDER` notices (scheduler/index.ts:2361–2368, 2409–2436); repair completion emits
  `REPAIR_COMPLETED` (machinery-system.ts:1103–1115). `get_notices` (registry/observe.ts:475–489)
  and the observation notices slice expose these to the agent.
- **Telemetry evidence:** `ResumeTelemetry` (carry-over.ts:809–816) with `resumeCount`,
  `idleWhilePausedHours`, `priorityOverrides`, `plannedResumes`; the Night pass accumulates it at
  scheduler/index.ts:2496–2522; `get_action_capacity` publishes it at
  registry/scheduler.ts:329–330; `resume_work_order` and `reorder_work_order` update it
  (1459–1470, 592–603).
- **Boundaries pinned by committed tests (not run):** machine hold day 5/6
  (`tests/unit/engine/paused-order-carryover.test.ts:75–76`), pause cap 20/21
  (`tests/unit/w3-power.test.ts:96–116`), overdue 21/22 and bump cap 7
  (`tests/unit/engine/queue-discipline.test.ts:330–381`).
- **Determinism:** `lat.md/simulation.md#Determinism` and `#Absolute day and horizons` give
  seed-addressed draws and absolute-day arithmetic, so a fixed `--seed 1` year is replayable;
  the Night pass anchors `dueYearIndex` (scheduler/index.ts:2382–2390) and
  `pausedDays` uses absolute run days (carry-over.ts:380–384), keeping bounds meaningful across
  the day-365 rollover.

## What is broken or missing

- **F11 (low):** both `autoResumeDecision` cancel branches hardcode `sunkCostCents: 0`
  (carry-over.ts:662, 697), and `applyResumeCancel` only posts a ledger entry when `cost > 0`
  (762–774). The "Cancellations book their sunk cost" contract in
  `scheduler/index.ts#applyResumeDecisionPlan` (2207–2210) therefore never posts a debit — the
  cancel is a status + notice, not a settlement.
- **F5 (medium):** the Night stale/overdue cancellations bypass `applyResumeCancel`, so their
  evidence has a different notice code and no parity-kind stamp.
- **F2 (high):** an ungated repair resume appears in state as an ordinary `active` order with no
  decision record; the agent cannot tell it bypassed its gates.
- **F6 / F4 (medium):** the observation countdown and the manual/auto eligibility read can each
  mislead an agent about whether a bound will fire.
- **Not re-probed:** no fixed-seed dispatcher run was executed, so there is no fresh runtime
  transcript proving the end-to-end 365-day sequence; conclusions rely on source and committed
  test inventory only.

## How to fix

- Derive the sunk cost from persisted order state (e.g., seed expense net of transplant
  restoration) or remove the settlement claim from `applyResumeDecisionPlan`'s doc comment.
- Stamp every cancel with the shared comparator result and parity kind (F5/F7).
- Record a decision id/code on orders resumed by repair (F2) so evidence distinguishes gated from
  ungated resumption.

## Evidence labels

source-verified for state/notice/telemetry paths; committed-artifact for boundary tests (read,
not executed); no runtime probe.
