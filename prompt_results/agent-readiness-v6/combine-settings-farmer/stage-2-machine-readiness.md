# Stage 2 — Machine readiness

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `machinery.ts#schedule_maintenance`; `machinery-repair.ts#repairToolEntries`; `shop.ts#shopToolEntries`; `machinery-logistics.ts#refuelToolEntry/#calibrateToolEntry` | one entry each, M/A/E | source-verified |
| Reachable | `machineId`/`orderId` admitted; cash/capacity gates | no hidden state | source-verified |
| Executed | `engine/machinery.ts#repairMachine:360` | live mutation | source-verified |
| Effective | `#repairQuoteCents:855`, `#repairPartsDelayDays`, `#repairDowntimeDays` | readiness/fuel reserve | source-verified |
| Observable | grounded/out-of-service notices; `coldStartFailureRisk:1307` | visible | source-verified |
| Settled | parts/downtime/fuel ledger once | source-verified |
| Repeatable | paused orders resume after repair | source-verified |

## Complete trace

Service intervals, parts/downtime, grounded machines, cold starts and Night service are wired through `machinery-system.ts#createMachinerySystem`; `axleLimitLb` current owner is `calibrated-livestock.ts:499`. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`. Historical stage analysis above is retained; no runtime probe was run.
