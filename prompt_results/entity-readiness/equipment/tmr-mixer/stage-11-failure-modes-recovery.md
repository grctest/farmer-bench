# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Rejection codes are specific and non-destructive across the generic machinery/repair/auction/work-order paths, and dispatcher idempotency prevents double charging. The feed-mixing failures exist but their recovery does not involve the wagon, and several physical failure modes (frozen feed, muddy pad, empty tank on the mixer) have no rejection path at all (TM-05, TM-10).

## Evidence matrix

| Failure | Current rejection / recovery | Symbol (`file:line`) | Class |
|---|---|---|---|
| Missing-component ration | `manage_livestock feed` returns `INSUFFICIENT_INVENTORY` with `reason: 'declared ration component has no backed lot'`; no state written | `src/farmbench/tools/livestock/registry-livestock.ts:503-517` | source-verified |
| Mixed ration with <2 lots / bad grain share | `VALIDATION_ERROR` with reason, unchanged state | `src/farmbench/tools/registry/inputs.ts:504-510,558-568` | source-verified |
| Empty feed buffer / bad lot | `INSUFFICIENT_INVENTORY` with `lotId` | `src/farmbench/tools/registry/inputs.ts:522-535` | source-verified |
| Empty diesel | `fuelBurnAgainstReserve` flags `dry`; work order paused with reason `machine refuel — tank dry`; `refuel` is the enabling tool | `src/farmbench/engine/machinery.ts:912-932`, `src/farmbench/engine/machinery-system.ts:276-288`, `src/farmbench/engine/observe-alerts.ts:1499` | source-verified |
| Muddy/frozen/forced ground | Order pauses on non-trafficable field; `trafficOverride` permits with priced wear/fuel; no pad gate on mixing | `src/farmbench/engine/scheduler/index.ts:722-729,362-365`, `src/farmbench/tools/registry-work-orders.ts:214-235` | source-verified (defect TM-10) |
| Grounded / broken / serviced-out | `MACHINE_OUT_OF_SERVICE` from capability gate; breakdown pause names `repair_machine` + `activate_work_order` | `src/farmbench/engine/scheduler/machine-capability.ts:74-92`, `src/farmbench/engine/observe-alerts.ts:1499` | source-verified |
| Cold-start failure | Risk folded into breakdown roll; `FUEL_GELLING_RISK` notice; recovery `refuel grade:'winter'` or lay up | `src/farmbench/engine/machinery-system.ts:182-217,864-897`, `src/farmbench/tools/registry/machinery-logistics.ts:206-213` | source-verified |
| Rejected repair | Specific codes, unchanged state | `src/farmbench/tools/registry/machinery-repair.ts:45-57,72-79,99-131,197-199` | source-verified |
| Failed auction | `reserve_not_met`, `NEEDS_RELIST`, `AUCTION_CLOSED`, relist fee 7,500¢ | `src/farmbench/tools/registry/machinery-auction.ts:131-147,199-221,321-410` | source-verified |
| Retry without double charge | `invokeTool` content-addressed idempotency key combines `callId`, name, args, phase and round | `src/farmbench/runner/dispatcher.ts:774-806,838-867` | source-verified |
| No failed mix becomes milk/cash | Rejections return the incoming `state` unchanged; only OK feed writes `fedTMRUntilDay` | `src/farmbench/tools/registry/inputs.ts:504-568`, `src/farmbench/tools/livestock/registry-livestock.ts:503-517,596-602` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `mix_tmr`, `manage_livestock`, `refuel`, `repair_machine`, `settle_machine_auction`, `relist_machine_auction`, `activate_work_order`, `start_work_order`. Schemas are hand-written where safety-critical (`lay_up_machine` at `src/farmbench/tools/registry/machinery-logistics.ts:714-720`) or generated-closed otherwise (`src/farmbench/tools/registry.ts:243-255`).
- **Registration / availability predicate.** Unique names (`src/farmbench/tools/registry.ts:431-441`); `mix_tmr`/`sell_product` livestock-gated (`registry.ts:485-516`); machinery tools dry-run wrapped (`registry.ts:384-392`).
- **Handler.** Every rejection above returns `{ state, code, data }` without mutation. Enabling tools are attached in rejection data (`enablingTool: 'irrigate_field'`, `enablingTool: 'refuel'`, etc.) and normalised by `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1499-1560`).
- **Engine mutation.** None on rejection. On successful retry, `repair_machine` posts once, `activate_work_order` rebinds the same machine/operator, `mix_tmr` debits lots once (`inputs.ts:576-605`).
- **Scheduler / Night caller.** Breakdown/dry pauses happen in `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:262-290`); resume decisions run at night (`src/farmbench/engine/scheduler/carry-over.ts`, `scheduler/index.ts:1262-1316`).
- **Persisted state + invariants.** Paused orders carry reason/resume conditions (`src/farmbench/engine/scheduler/work-orders.ts`); `assertStateInvariants` runs every tick (`src/farmbench/engine/tick.ts:119-122`).
- **Observation / alert.** `buildObservation` surfaces paused orders, notices, deadlines and opportunities; breakdown pauses name both recovery tools (`src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts:1499`); `noticeEnablingTool` validates hints against provider-visible names (`src/farmbench/engine/enabling-tool-integrity.ts`).
- **Ledger / NAV settlement.** Rejections post nothing; retries post once (dispatcher idempotency at `src/farmbench/runner/dispatcher.ts:774-867`); no failed mix reaches milk or cash because `fedTMRUntilDay` is written only on the OK branch (`src/farmbench/tools/livestock/registry-livestock.ts:596-602`).
- **Exact symbols / evidence class.** All **source-verified**; a runtime rejection-code probe is **not re-probed**.
