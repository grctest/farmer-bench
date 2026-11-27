# Stage 12 — Failure modes and recovery

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud / frost / forced pass refusal or pricing | `engine/soil.ts#isTrafficable:630-632`, `#soilTrafficabilityReason:462-470`; `engine/scheduler/index.ts:552,725`; `tools/registry-work-orders.ts:189,208-221` | `source-verified` | Recoverable | Pass — pause with actionable reason, or explicit `trafficOverride` priced via `weatherWearMultiplier` (`engine/machinery-system.ts:168-197`) |
| Misaligned rows / closed canopy / non-row field | `tools/registry-work-order-activation.ts:525-560` (`HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`); `engine/application-constraints.ts#isRowCrop:696-698` | `source-verified` | Recoverable | Partial — non-row and large-weed refusals are specific; row alignment and canopy closure are not represented (`RH-012`) |
| Unqualified operator / missing tractor | `engine/scheduler/index.ts#operatorQualifiedForOperation:238-308` (`FIELD_WORK_MIN_SKILL:206`); `tools/registry-work-order-activation.ts:571-609` and `capabilityResourcesForState` | `source-verified` | Reachable | Pass — specific rejection and capacity slots; bare hoe cannot power itself once an attachment is named (`RH-008`)
| Dry tank / grounded machine / overdue service | `engine/machinery-system.ts:253-258,276-288` (`machine refuel — tank dry`); `engine/scheduler/machine-capability.ts:74-92`; `engine/machinery.ts#machineServiceOverdue:406-408` (advisory-only) | `source-verified` | Recoverable | Partial — dry and grounded are real; overdue service raises hazard but does not refuse work (same tractor seam `UT75-005`, `historical`) |
| Cold start / rejected quote / rejected sale | `engine/machinery.ts#coldStartFailureRisk:998-1004`; `tools/registry/machinery-repair.ts:45-71,197-199`; `tools/registry/machinery.ts:321-341,359-362,418-424`; `tools/registry/machinery-auction.ts:76-92,131-147` | `source-verified` | Recoverable | Pass — refuel(winter) is the cold remedy; validation failures return unchanged `state` |
| No mint, duplicate asset, half-applied pass or stranded order | `engine/state/invariants.ts:790-844` (unique ids + unique bound machine), `engine/effects.ts#applyEffects:104-115`, `engine/tick.ts:103`; `tools/registry-work-orders.ts:591-609` queues when capacity unavailable | `source-verified` | Settled / Durable | **Fail** — free calibration condition mint (`RH-001`) and caller-forged area rate (`RH-003`) violate the "no mint / no half-applied pass" intent; order queueing itself is sound |

## Full end-to-end trace

- **Public tool / exact schema:** `activate_work_order` (aliases normalized at `runner/dispatcher.ts:1384-1389`), `start_work_order`, `repair_machine`, `refuel`, `lay_up_machine`, `buy_machine`, `sell_machine`, `calibrate_equipment`; schemas from `tools/input-schema-fallbacks.json` plus the hand-written lay-up schema.
- **Registration / availability:** all single-registered; `availableToolsForState` (`tools/registry.ts:498-517`) adds no machinery predicate; dispatch enforces phase via `tools/registry-types.ts#isToolAvailableInPhase:118-126` and prerequisite/domain checks at `runner/dispatcher.ts:1069-1090`.
- **Handler:** validation/normalization order `runner/dispatcher.ts:1169-1184` (validate raw args) → `:1384-1389` (normalize for handler); idempotency `:775-786`; failure lock after 3 identical failures `:937-958`.
- **Engine mutation:** rejection branches return the original `state` object; successful mutations go through `applyEffects` which re-asserts invariants.
- **Scheduler / Night caller:** paused orders resume through `autoResumeDecision` paths and the Night scheduler (`engine/scheduler/carry-over.ts`, `machinery-system.ts:262-290`); repair completion at `machinery-system.ts:493-533`.
- **Persisted state + invariants:** `assertStateInvariants` on every tick, on effect application and on persisted reads (`engine/tick.ts:103`, `engine/effects.ts:114`, `engine/facade.ts:187,247,309`); `assertLedgerBalanced` in `engine/ledger.ts:214`.
- **Observation / alert:** `enablingTool` fields on work-order and breakdown alerts (`lat.md/tools.md:24`, `engine/observe-alerts.ts:1495-1550`); missing codes listed in `RH-015`.
- **Ledger / NAV settlement:** no posting on rejected paths; successful costs post once through `applyEffects`.
- **Callers / rollback / duplicates / units:** rejection codes are specific and non-destructive; guard paths are source-verified, not runtime-probed.
- **Evidence class:** `source-verified` except where noted `historical`.

## Finding references

- `RH-001` — free condition mint, the clearest non-destructive-guard violation (Critical).
- `RH-003`, `RH-008`, `RH-012`, `RH-013` — capacity/binding/geometry gaps (High/Medium).
- `RH-015` — missing enabling tools on machinery notices (Low).
