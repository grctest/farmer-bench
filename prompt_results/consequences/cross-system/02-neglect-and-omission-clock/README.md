# Consequence audit 02 — neglect and omission clock

Audits what happens when a required chore, delayed pass, skipped harvest or missed milking is simply not done, and how neglect compounds across ticks, phases and years. A clock counts as implemented only if the missed action advances a persisted counter, changes settlement, and is observable before loss is irreversible.

## Scope

The omission clock is audited as a cross-system mechanism: care ages, reserve cover, milking debt, order windows, machine service, waste/deadstock deadlines, owner workload and the exactly-once guards around them. Individual animals, crops and machines are coupling paths only.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for multi-season neglect; `realism_v1` only where per-animal detail matters |

## Evidence classes

- **source-verified** — read in current `src/farmbench` source for this audit.
- **committed-artifact** — non-test `lat.md/` documentation or the repo tree.
- **historical** — prior `prompt_results/` text; used only to suggest probes.
- **runtime-probed** — none. Runtime was **not re-probed** (no fixed-seed dispatcher probe was authorized), so no clock was observed live.

## Overall verdict

**Partially functional.**

Most omission clocks are real: they persist an age/counter, feed a settlement path, and are observable with an enabling tool. Three Medium gaps remain: the care penalty for vet neglect is suppressed whenever the herd has tick feed/water reserves (`livestock-tick.ts`), the bounded care-task ring can forget a same-day claim (`care.ts`), and a missed waste collection posts a notice but no persisted liability or standing mutation while nothing in `src/` writes the `NOTICE_TO_COMPLY` notice that the fine reader consumes. Three Low gaps: ledger-scoped neglect, a future/partial care stamp, and a bedding-only care ledger that leaves feed/water ages unknown.

## Technical-support result

- Care ages: [[src/farmbench/engine/care.ts#careStatus]] computes per-task ages with per-day penalties (`feed` ≤2, `water` ≤3, bedding 0.25, vet 0.5), consumed by [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]].
- Reserves: [[src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays]], [[src/farmbench/engine/livestock-reserves.ts#hungerTierForShare]], [[src/farmbench/engine/livestock-reserves.ts#thirstTierForShare]], mortality through [[src/farmbench/engine/livestock-tick-helpers.ts#settleMortality]].
- Milking: `HerdState.missedMilkings` (capped at 3), [[src/farmbench/engine/dairy-operations.ts#missedMilkingFactor]] (15% per missed session), SCC/mastitis and tank temperature.
- Windows: [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]] with `AUTO_CANCEL_PAUSED_DAYS = 21` (`carry-over.ts:96`), persisted cancellation in `applyResumeDecisionPlan` (`scheduler/index.ts:2149-2159`) and the stale-pause path (`:2287`).
- Maintenance: `MACHINE_SERVICE_INTERVAL_HOURS = 100`, [[src/farmbench/engine/machinery.ts#machineHoursUntilService]], [[src/farmbench/engine/machinery.ts#machineServiceOverdue]], [[src/farmbench/engine/calibration.ts#calibrationOverdue]].
- Waste: [[src/farmbench/engine/waste-system.ts#wasteCollectionDue]], [[src/farmbench/engine/waste-system.ts#deadStockDeadlineHours]], [[src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents]].
- Owner: [[src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing]] called from `labor-system.ts:394-420`, capacity effects via [[src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier]] and [[src/farmbench/engine/scheduler/capacity.ts#capacitySlipRisk]].
- Exactly-once: [[src/farmbench/engine/care.ts#careTaskClaimedThisTick]], [[src/farmbench/engine/care.ts#careTaskClaimedThisDay]] (caveat F2), [[src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder]], [[src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents]].

## Economic result

- Omission costs settle once: waste spill liability posts through [[src/farmbench/engine/ledger.ts#postLedgerEntry]] with a per-year stamp and a per-tick cap; overdue notice-to-comply fines use a per-day once key (`waste-system.ts:594-645`); work-order cancellation books sunk cost.
- NAV consumes the same state via [[src/farmbench/engine/scoring.ts#computeNav]]; a neglected herd's health and a worn machine's condition mark down both holding and forced bases.
- The missed-collection clock has no economic mutation (F5), so that one omission is economically invisible.

## Coverage caveats

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout (committed-artifact); claims routed through them are historical.
- Seeds 2/3 and the 730-day multi-season row were reasoned from absolute ordinals and deterministic ordering; no replay was executed.
- No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.
- An older run in this folder was read as historical evidence for probe ids only and replaced by this audit; its findings were re-verified in current source.
