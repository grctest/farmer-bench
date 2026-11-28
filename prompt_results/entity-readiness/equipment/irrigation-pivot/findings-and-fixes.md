# Findings and fixes — Irrigation pivot (installed per field) (`irrigation_pivot`)

Every active finding below was re-verified against current `src/farmbench/**` on 2026-11-28 and is labelled **source-verified**. No runtime probe was authorized; no success or failure claim is made about a dispatcher run. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material agent friction; Low = localized schema/document/helper drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| winter-fee | Medium | Field winterisation charges 6,000¢ and can complete without a pivot binding | source-verified |
| auction-fee | Low | The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence) | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 1 (2 active).

## Resolved since the prior audit

- **odom-drift — [NOW FIXED] Doc said the 500 km odometer was realism-only** (committed-artifact). The prior audit cited `lat.md/machinery-labor.md:15,60` as claiming `applyMachineOdometer` was `realism_v1`-only. Current `lat.md/machinery-labor.md:61` (updated 2026-11-28 00:39) states the opposite: `applyMachineOdometer` runs in `createMachinerySystem`'s unconditional Night pass in every ruleset, and the realism-only writer is `engine/machinery.ts#recordMachineDistanceKm` (`:1808-1818`). Source `machinery-system.ts:1501-1530` and `machinery.ts:1788-1801` confirm the doc. No longer an active finding: the documentation now matches the live unconditional odometer pass, so the 500 km service clock is honestly advertised in `standard` too.

## winter-fee — Medium — Field winterisation charges 6,000¢ and can complete without a pivot binding

**Evidence (source-verified).** `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (`:1859-2009`) gates on `hasIrrigationSystem` for the field, then posts `WINTERISATION_COST_CENTS` = 6,000¢ (`engine/water-rights.ts:656`) at `:1936-1952`. When no `machineId`/`operatorId` is supplied it marks the order complete and calls `applyWinteriseCompletion` (`:1984-1997`) with no machine binding. The prompt's 8,500¢ `MACHINE_LAY_UP_COST_CENTS` path (`machinery-system.ts:1496,1582+`) belongs to `lay_up_machine` and does not stamp the pivot's `laidUp` seam. `scheduler/machine-capability.ts:817-829` would reject a bound non-pivot, but nothing requires a binding.

**Impact.** The advertised machine-level winterisation (8,500¢, pivot `laidUp`, per-unit off-season state) and the field-level 6,000¢ utility close-out are different tools; an agent can pay 6,000¢ with no pivot involved.

**Fix (exact symbols).** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (`:1964-1997`): require a delivered `irrigation_pivot` binding, stamp its `laidUp`/`layUpYearIndex` seam, and post the published `MACHINE_LAY_UP_COST_CENTS` through the shared Night/tool lay-up authority; keep the 6,000¢ utility charge only if separately documented.

**Positive regression.** Winterising a field with a delivered pivot posts exactly 8,500¢ once and stamps `laidUp:true` on that pivot.

**Negative regression.** A field with no pivot, or one whose pivot is out of service, is rejected with `PREREQUISITE` and no cash moves.

## auction-fee — Low — The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence)

**Evidence (source-verified).** The eight prompts say `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369-465`) posts nothing and returns `relistFeeCents:0`. The tool descriptions at `:33`, `:119` and `:374` state this explicitly, as does current `lat.md/machinery-labor.md:61` (doc updated after the prior audit). The amount is still charged once per failed sale; only the action differs.

**Impact.** An agent following the prompt text cannot predict when the fee is debited; economics are unchanged and no money is minted. Documentation/wording drift, not a source defect.

**Fix (exact symbols).** Prefer correcting the prompt wording; if the prompt is authoritative, move the `AUCTION_RELIST_COST_CENTS` posting from `settle_machine_auction` (`machinery-auction.ts:221-270`) into `relist_machine_auction` (`:369-465`) and add a `feeAlreadyPaid` guard so the fee posts at most once.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
