# Stage 5 — Breakdown avoidance — maintenance-shop farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class |
|---|---|---|---|---|---|---|
| wear / hazard / breakdown roll | engine | `engine/machinery.ts#applyMachineWear:232`, `#breakdownHazard:266`, `#rollBreakdown:340`, `#machineGrounded:578` | condition/hours + fuel/terrain/calibration uplifts | active-order caller in `createMachinerySystem` | grounded notices, ready-tick return | source-verified |
| realism odometer / lay-up | engine | `engine/machinery-system.ts#applyMachineOdometer`, `#applyMachineLayUp`, `MACHINE_LAY_UP_NOTICE`, `#machineryNeglectUpliftWithLedger` | `realism_v1`-only odometer/deferred-upkeep | Night caller at `machinery-system.ts:525-526` | lay-up notice | source-verified |

## Complete trace

The prior claim that these helpers were absent is **RESOLVED**: all four breakdown helpers have live callers, breakdowns pause orders, the ready tick returns machines to service, and no hidden auto-resume exists. Cold-start risk and fuel units are state-derived (`engine/fuel-pricing.ts#fuelDeliveryCostCents`, `tools/registry/machinery-logistics.ts#refuelToolEntry`). No stage-5 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
