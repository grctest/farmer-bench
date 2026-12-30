# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Failure | Exact code / source | Non-destructive? | Recovery disclosed | Evidence class |
|---|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` — `checkMachineConfigure` (`machinery.ts:894`), reason includes both hp values | yes: returns before mutation | bind/choose a ≥150 hp tractor | source-verified |
| No-till field | `TILLAGE_SYSTEM_CONFLICT` — `planTillEffect` / `createOperationWorkOrder` | yes | `enablingTool: set_tillage_system` | source-verified |
| Wet / frozen field | work-window code at creation; `WORK_ORDER_PAUSED` (`weather`) at tick; `trafficabilityReason` in observation | yes | `advance_one_day` then `resume_work_order`; observed `trafficable` | source-verified |
| Missing / busy operator | order stays `proposed` / queued; scheduler `WORK_ORDER_PAUSED` | yes | bind an operator or wait; `get_work_order_resume` | source-verified |
| Grounded / broken plow | `MACHINE_OUT_OF_SERVICE` / grounded verdict in `machineCapabilityVerdict` | yes | `repair_machine` then `resume_work_order` | source-verified |
| Failed cold start | `COLD_START_REFUSED` (`machine-capability.ts:302`) | yes | `enablingTool: refuel` with winter diesel | source-verified |
| Rejected repair | validation code (vendor/skill/parts/cash) in `repair_machine` | yes: no ledger, no condition change | correct vendor/skill/parts/cash and retry | source-verified |
| Failed auction | failed-settle code + one-time 7,500¢ relist fee fact | yes: listing preserved, fee once | `relist_machine_auction` (relist is free; the failed-sale fee was already posted once) | source-verified |
| Repeated till after rejection | no soil change; only accepted+completed orders reach `applyFieldOperationCompletion` | yes | correct the gate and re-activate | source-verified |

## End-to-end trace

1. **Exposed** — every rejection is returned through `invokeTool` with a code
   in `tool-codes.ts`; `buildObservation` and the scheduler pause reasons
   carry `enablingTool` where a public tool exists.
2. **Reachable** — all eight failure modes can be constructed from the opening
   scenario: a 75 hp utility tractor, the no-till option on the field, wet/frozen
   soil, a busy operator, a plow at condition ≤40, a freezing day on summer
   diesel, a yard repair without parts, and an auction reserve above the hammer.
3. **Executed** — each path is a pure return in the handler or a scheduler
   pause; no state mutation occurs on the rejection branch. A paused order keeps
   its id and bindings; on retry (or automatic resume) the scheduler re-runs
   `machineCapabilityVerdict` and re-checks trafficability before advancing.
4. **Effective** — a rejected order never mutates `state.fields`,
   `state.machinery`, `state.finance` or the ledger. Retry does not double-charge
   fuel (burn is computed from the progressed hours only) and does not double-till
   (completion runs once when the order reaches `complete`).
5. **Observable** — the codes and reasons are specific (hp numbers, field id,
   machine id, temperature, required cash); the observation exposes
   `trafficabilityReason`, machine `grounded` / `outOfService` / `fuelTankL` /
   `winterDiesel`, and the work-order resume tools.
6. **Settled** — pausing/resuming preserves the order state; rejected actions
   never reach `postLedgerEntry`; failed auction fee is once-keyed.
7. **Repeatable** — the same gates fire on every tick and every year; there is
   no sticky failure latch that would block a corrected retry.

## Notes and gaps

- The auction failed-sale fee is once per listing, not per failed attempt;
  relisting itself is free per the published constants. That matches the
  documented 15,000¢ transport / 7,500¢ relist split.
- No rejection path was found that mints cash, creates a stand, or mutates
  soil. A direct engine call (outside `invokeTool`) is expected to be stricter,
  not safer; the provider paths are the audited surface.
