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
