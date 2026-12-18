# Stage 5 — Condition, maintenance and decay — tile drainage system

**Verdict: Partially functional.** `decayTileCondition` (0.015/yr, floor 0.35) and the two annual maintenance helpers (250¢/acre tile, 1,200¢/acre waterway) are live at Night through `drainageNightEffects` ← `advanceDrainageNight` ← `runNightAutomations`. Two gaps: `lastTileInspectionDay/Year` have a writer but no reader or standalone inspection action (TD-03), and the annual maintenance posting has no cash guard and its notice names no enabling tool (TD-04). Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** No dedicated inspection/maintenance action. `repair_tile` (`infrastructure.ts#infrastructureToolEntries`, order 60.02, `M/A/E`) is the only action that stamps inspection state indirectly via work-order completion; `manage_water_ops` (stage 3) sets outlet state.
- **Registration & availability predicate:** `repair_tile` one entry, no `available`/`prerequisite`; `NOT_FOUND` when no drainage, `NO_BLOWOUT` when no blowout, `INSUFFICIENT_CASH` when cash-short.
- **Handler:** `infrastructure.ts#repair_tile` charges `tileBlowoutRepairCostCents` and calls `repairTileBlowout`; completion-side `crop-interventions.ts#applyTileRepairCompletion:210-218` writes `lastTileInspectionDay`/`lastTileInspectionYear` from `completedClock`.
- **Engine mutation:** `decayTileCondition` returns `tileCondition: max(0.35, current − 0.015 × years)`; `drainageNightEffects` composes that with the persisted `trafficabilityGain`. `advanceDrainageNight` calls it with `years: clock.day === 1 ? 1 : 0`, so decay fires once per crop year.
- **Scheduler/Night caller:** `automation.ts#advanceDrainageNight:328-424` posts annual maintenance on day 1 via `postLedgerEntry` (debit `utilities`, credit `cash`), recomputes `cashCents = accountBalanceCents(ledger,'cash')`, and emits a `DRAINAGE_MAINTENANCE` notice. Reached from `runNightAutomations` ← `scheduler/index.ts#runScheduler` ← tick `scheduler` system.
- **Persisted state & invariants:** `tileCondition`, `waterwayCondition`, `lastTileInspectionDay/Year`, ledger, cash; `invariants-extra.ts:2284-2300` bounds the condition fields.
- **Observation/alert:** `get_drainage_status` publishes `tileConditionPct`, `waterwayConditionPct`, `effectiveDrainageMmPerDay`; `DRAINAGE_MAINTENANCE` notice reports the charge but no `enablingTool`.
- **Ledger/NAV settlement:** one `utilities`/`cash` pair per year for maintenance; **no cash guard** — a cash-poor farm can go negative (TD-04).
- **Exact source symbols:** `tile-drainage.ts#decayTileCondition#tileAnnualMaintenanceCents#waterwayAnnualMaintenanceCents#drainageNightEffects`, `automation.ts#advanceDrainageNight#runNightAutomations`, `crop-interventions.ts#applyTileRepairCompletion`, `infrastructure.ts#repair_tile`, `ledger.ts#postLedgerEntry`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | Decay/maintenance helpers exported; repair tool exposed once | source-verified |
| Reachable | Pass | Night path is a live tick system; repair reachable in `M/A/E` | source-verified |
| Executed | Pass | `advanceDrainageNight` is called from `runNightAutomations` (verified caller) | source-verified |
| Effective | Pass | Condition decay lowers `effectiveDrainageCoefficientMmPerDay`, `drainedWaterloggingFactor` and `drainageTrafficabilityGain` visibly; maintenance debits cash | source-verified |
| Observable and recoverable | **Partial** | Condition visible, but inspection stamps have no reader/action (TD-03); maintenance notice has no enabling tool (TD-04) | source-verified |
| Settled and durable | **Partial** | Ledger balanced and cash invariant preserved, but negative cash is permitted with no payable accrual or borrow hint (TD-04) | source-verified |
| Repeatable and economical | Pass | Decay floor 0.35 prevents runaway; once-per-year `clock.day === 1` guard prevents repeated decay | source-verified |

## Findings at this stage

- TD-03 (Low) — inspection state has a writer on repair completion but no reader or standalone inspection action.
- TD-04 (Medium) — annual maintenance posts with no cash guard and a notice with no enabling tool.

## Resolved since prior audit

- Decay, maintenance and trafficability are now written at Night by `drainageNightEffects`/`advanceDrainageNight` (was previously a documented seam without a live caller); source-verified, do not re-report as open.
