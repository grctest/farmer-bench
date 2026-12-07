# Stage 7 — Profit and repeatability

Legal and rejected spray cycles, recovery/rebooking, a second mode rotation within 365 days, and whether label discipline changes yield, cost, standing or penalties.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | same tools as stages 3–6 |
| Reachable | Pass | refusals are non-destructive; state is returned unchanged on `LABEL_VIOLATION` |
| Executed | Partial | rebooking path exists via duplicate-window guard and queued orders |
| Effective | Not verifiable | no fixed-seed run |
| Observable | Partial | warnings, notices, blocks |
| Settled | Not verifiable | no runtime NAV/ledger evidence |
| Repeatable / economical | Not verifiable | no 365-day run |

## Per-stage trace

- **Tool / schema:** `spray_field`, `activate_work_order`, `get_spray_stop_status`, `scout_field`.
- **Registration / availability:** as prior stages.
- **Handler:** `createSprayWorkOrder`, `maybeActivateCropWorkOrder`, `applySprayWorkOrder`.
- **Engine mutation:** priced cuts, violations, complaints, resistance, inventory, ledger.
- **Scheduler / Night caller:** `runScheduler`, `postWorkOrderCosts`, Night complaint/inspection passes.
- **Persisted state / invariants:** compliance, resistance, standing, inventory, ledger, NAV.
- **Observation / alert:** enforcement alert map; `get_drift_risk`.
- **Ledger / NAV:** chemical cost, stop-breach rebook, fines, standing-priced multiplier.
- **Source symbols:** `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]`, `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]`, `[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]`.
- **Evidence class:** source-verified wiring only; economics **not re-probed**.

## Result

Technical support for a second cycle exists in the code paths (duplicate window expires after 7 days; queued orders activate later; resistance rotates per mode). Economic viability is **not established**: no runtime probe was authorized, and neither seed-1 profitability nor generic reference profitability would prove this persona.

**Stage verdict: Not verifiable** (technical wiring partial; economics unproven).
