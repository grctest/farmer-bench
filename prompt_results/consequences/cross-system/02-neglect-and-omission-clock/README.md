# Consequence audit — neglect and omission clock

Audit of the cross-system omission mechanisms in FarmBench at commit `412ab859d65ce51726a7d079937577f6f7ede4d6`. This report is source-derived and replaces the prior static-anchor stub. No runtime probe was authorized or executed.

## Verdict

**Overall: Partially functional**

- **Technical support: Partially functional.** Care ages and health penalties, feed/water reserve depletion and mortality debt, missed-milking yield/SCC/tank clocks, planting/harvest auto-cancel, service and calibration debt, owner fatigue capacity/slip, and the main sale gates are live. Two required waste clocks are not: missed collection is warning-only and non-progressive, and `NOTICE_TO_COMPLY` has no live writer. `heroScheduleDetected` is also dead code, and a same-day cross-phase care claim is not exactly-once for cost/reserve credit.
- **Economic result: Not verifiable in this pass.** The source proves ledger and NAV writers for several omission paths, but no fixed-seed public-dispatcher run was authorized. The economic effect of omissions and recovery was not re-probed. Source-verified economic gaps remain for missed waste collection and overdue notice fines.

Overall, the omission mechanism is not fully functional despite broad implementation: the economic consequence of an ignored waste pickup is not settled, and the announced 14-day notice-to-comply fine cannot be triggered by normal play.

## Run identity and evidence

- **Default profile recorded:** seed `1`, ruleset `standard`, opening scenario default, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon `365` days.
- **Deterministic-repeat profile:** seeds `2` and `3`; `730` days for multi-season/year-boundary clock assertions; `realism_v1` only if per-animal/zone detail is needed.
- **Actual execution:** none. No dispatcher calls, tests, lint, typecheck, `lat check`, full checks, or live providers were run.
- **Evidence classes used:** `source-verified` for all implementation claims; `committed-artifact` where a persisted document or checked-in constant is the authority; no `runtime-probed` claims.

## Clock coverage summary

| Surface | Verdict | Key evidence |
|---|---|---|
| Herd care | Partially functional | Ages, neglect flag, health penalty and sale refusal are live; care task duplicate cost is not exactly-once on a later same-day phase. |
| Feed/water reserve | Functional (source-verified) | `reserveCoverageDays`, condition drift, hunger/thirst tiers, and integer `settleMortality` debt are live in the tick. |
| Milking | Functional (source-verified) | `missedMilkings`, `missedMilkingFactor`, SCC/mastitis, and warm-tank dump gates are live; a later collect cannot recreate missed yield. |
| Harvest/window | Functional (source-verified) | Paused/overdue orders cancel through `autoResumeDecision` or the Night overdue policy; cancelled orders are terminal and do not complete. |
| Maintenance | Partially functional | Hours/odometer, wear, breakdown and calibration are live; `mulcherCalibrationLossPct` has no live caller and the deferred-maintenance notice lacks an enabling tool. |
| Waste/deadstock | Not fully functional | Spill liability and sampled duties settle, but missed collection only emits one notice, no fine or violation is posted, and notice-to-comply has no producer. |
| Owner workload | Partially functional | Fatigue/sleep-debt reduce capacity and slip work; `heroScheduleDetected` has no production caller. |
| Exactly-once clocks | Partially functional | Tick/task keys and ledger `onceKey` idempotence are live; later-phase same-day care can pay and credit reserves again. |
| Observation | Partially functional | Named deadlines and alerts generally name tools; missed collection, deadstock outside predation, and deferred maintenance expose incomplete action surfaces. |

## Findings (detail in [findings-and-fixes.md](findings-and-fixes.md))

1. **High — missed waste pickup is warning-only and non-progressive** (`waste-system.ts#advanceWasteNightTick`).
2. **High — notice-to-comply fine clock has no live writer** (`waste-system.ts#noticeFineCents` reader only).
3. **Medium — missed waste duties do not call `recordViolation`; deadstock uses fixed 0.5 severity in the Night sweep**.
4. **Medium — deadstock deadline observation is suppressed for herds without a `predation` seam**.
5. **Medium — `heroScheduleDetected` has no production caller**.
6. **Medium — same-day, cross-phase care claim is not exactly-once for cost/reserve credit**.
7. **Low — `MAINTENANCE_DEFERRED` has no enabling-tool mapping**.
8. **Low — `mulcherCalibrationLossPct` is an uncalled helper**.

## Important positive controls

- `care.ts#recordCareTask` stops same-tick repeats and suppresses repeated same-day health credit; multi-day health loss already applied remains in `healthPct`.
- `livestock-reserves.ts#conditionDrift` and `settleMortality` write persistent condition, health and fractional mortality debt that survives phase and year boundaries.
- `livestock-tick.ts` writes `missedMilkings`, `tankTempC`, SCC and mastitis; `dairy-operations.ts#milkOutletBlock` is shared by the processor path and alternate outlets.
- `scheduler/carry-over.ts#autoResumeDecision` and `scheduler/index.ts` cancel stale paused/overdue orders with no completion backfill.
- `machinery.ts#repairMachine` does not reset `engineHours` or `odometerKm`; a paid service resets the service stamp.
- `ledger.ts#postLedgerEntry` honours `onceKey`, and the spill/collection/Night markers are persisted in `programsState`.
- `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` and `#callerAttestationIgnoredArgs` keep caller grade/health/price claims non-authoritative; sale and milk gates read persisted state.

## Report map

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Coverage caveats

- The defaults were recorded but not executed. All year-boundary and repeatability statements are derived from absolute-day arithmetic, persisted stamps and phase call order, not from a run.
- A notice, deadline helper or exported symbol is not treated as an implemented clock unless a live caller writes or reads it. This matters directly for `NOTICE_TO_COMPLY`, `heroScheduleDetected`, and `mulcherCalibrationLossPct`.
- Catalog, pricing and production throughput are cited only where they are the current implementation map; they do not substitute for a live writer.
- No files under `prior/`, `probes/`, `src/`, tests, catalogs, config, or `lat.md/` were changed by this audit.

