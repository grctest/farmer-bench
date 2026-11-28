# Audit index — qualification-daylight-gate-farmer

**Prompt:** `prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md`  
**Lens:** Only qualified, non-fatigued operators bind within daylight; gates must be live, observable and correct.  
**Verdict:** PARTIAL — gates live and correct; reason visibility and settlement evidence missing

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — operator readiness before binding | Partial: booleans present, reasons absent |
| 02-qualification-gate.md | Qualification gate | Works (logic), gap in reasons |
| 03-fatigue-gate.md | Fatigue gate | Works |
| 04-daylight-gate.md | Daylight gate | Works structurally; not quantified |
| 05-queue-selection.md | Queue selection | Works |
| 06-system-wiring.md | System wiring | Works |
| 07-negative-probe.md | Negative probe — unqualified/fatigued binding | Works (order stays queued) |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — no gate telemetry in the settled year |

## What works

- `operatorQualifiedForOperation` (`scheduler/index.ts:270-394`) is live and enforces owner injury/fatigue≥90/CDL and hired employed + specialty + skill floor + spray certs + 1.5× shift cap + spend authority (source-verified). Live callers include activation (`registry-work-order-activation.ts:456`), delegation (`registry/delegation.ts:297`), `workOrderGateView` (`observe-views.ts:1343`) and dispatch (`scheduler/index.ts:1106,1119,1160,1170,1428,1510,1520,1820`).
- Fatigue gate: `workerAvailable` (`labor.ts:270-277`) plus owner `wellbeing.fatigue >= 90` (`scheduler/index.ts:288`) and the whole-day `workerWithinDailyShiftCap` (`:318-322`) are enforced on every re-check, not only at booking (source-verified).
- Daylight gate: `phaseCapacity(...).fieldHours > 0` (`scheduler/index.ts:1031` via `capacity.ts#phaseCapacity` and `overlapWithDaylight`) admits work only in a daylight-overlapping phase; Night is non-interactive unless `nightLights` (source-verified).
- `selectNextQueuedOrder` (`work-orders.ts:1401-1416`) picks the highest-priority, longest-waiting queued order; it does not skip an eligible order in the top priority class (source-verified).
- `createSchedulerSystem` (`scheduler/index.ts:1844`) wires the qualification gate into the live Night/dispatch pass; an unqualified/fatigued candidate leaves the order queued (source-verified at `:1127-1204`).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | High | Gate flags are booleans with no machine-readable failure reason |
| F2 | Medium | Daylight enforced at phase level but not quantified to the agent |
| F3 | Medium | Seeded 365-day run has no gate-compliance telemetry |
| F4 | Low | Dispatch reports unqualified operator as generic capacity shortfall |
| F5 | Low | Owner and hired gate sources are split across two seams |

## Now-fixed / resolved

- **Gate logic itself is live and correct (prior suspicion resolved)** — Earlier "advisory-only gate" suspicion is resolved: `operatorQualifiedForOperation` has production callers in activation, delegation, observation and dispatch, and an unqualified hand leaves the order queued. (source-verified)
- **selectNextQueuedOrder skip suspicion resolved** — `work-orders.ts:1401-1416` advances to the highest-priority, longest-waiting queued order without skipping an eligible top-priority order. (source-verified)

The gate logic, fatigue gate, daylight gate, queue selection and scheduler wiring all work. Blockers are agent-facing reason codes (F1/F4) and settlement telemetry (F3).

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
