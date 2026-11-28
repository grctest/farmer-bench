# Findings and fixes — Bulk milk tank (2000 L) (`bulk_tank`)

Every active finding below was re-verified against current `src/farmbench/**` on 2026-11-28 and is labelled **source-verified**. No runtime probe was authorized; no success or failure claim is made about a dispatcher run. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material agent friction; Low = localized schema/document/helper drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| dairy-obs | Medium | Dairy-machine state is persisted but absent from `get_machinery_status` | source-verified |
| auction-fee | Low | The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence) | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 1 (2 active).

## Resolved since the prior audit

- **odom-drift — [NOW FIXED] Doc said the 500 km odometer was realism-only** (committed-artifact). The prior audit cited `lat.md/machinery-labor.md:15,60` as claiming `applyMachineOdometer` was `realism_v1`-only. Current `lat.md/machinery-labor.md:61` (updated 2026-11-28 00:39) states the opposite: `applyMachineOdometer` runs in `createMachinerySystem`'s unconditional Night pass in every ruleset, and the realism-only writer is `engine/machinery.ts#recordMachineDistanceKm` (`:1808-1818`). Source `machinery-system.ts:1501-1530` and `machinery.ts:1788-1801` confirm the doc. No longer an active finding: the documentation now matches the live unconditional odometer pass, so the 500 km service clock is honestly advertised in `standard` too.

## dairy-obs — Medium — Dairy-machine state is persisted but absent from `get_machinery_status`

**Evidence (source-verified).** `buy_machine` stamps `parlorStalls`, `milkCapacityL`, `milkUsedL` (`tools/registry/machinery.ts:1235-1240,1907-1912`); the collect handler persists `parlorSessionCows`, `linerHours`, `bulkTankUsedL` (`tools/livestock/registry-livestock.ts:1101,1452,1477`). The machinery status map (`machinery.ts:755-867`) publishes none of them; only herd-level `tankTempC` is observable (`engine/observe.ts:269-275,519-525`). Fill/session limits are learned only by rejection (`TANK_FULL`, `PARLOR_BUSY`).

**Impact.** An agent cannot plan pickup cadence or stall scheduling from observations; the 2,000 L buffer and 6-stall cap are effectively hidden state until a gate fires.

**Fix (exact symbols).** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` status map (`:855-867`) and `src/farmbench/engine/observe.ts#buildObservation`: publish `parlorStalls`, `parlorSessionCows`, `linerHours`, `vacuumKpa`, `milkCapacityL`, `milkUsedL` and `bulkTankUsedL` from persisted state only.

**Positive regression.** A 1,500 L tank reports `milkUsedL:1500`, `milkCapacityL:2000`, headroom 500 L before the next collect.

**Negative regression.** A tank that never received a collect reports `milkUsedL:0`; a forged fill label is ignored.

## auction-fee — Low — The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence)

**Evidence (source-verified).** The eight prompts say `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369-465`) posts nothing and returns `relistFeeCents:0`. The tool descriptions at `:33`, `:119` and `:374` state this explicitly, as does current `lat.md/machinery-labor.md:61` (doc updated after the prior audit). The amount is still charged once per failed sale; only the action differs.

**Impact.** An agent following the prompt text cannot predict when the fee is debited; economics are unchanged and no money is minted. Documentation/wording drift, not a source defect.

**Fix (exact symbols).** Prefer correcting the prompt wording; if the prompt is authoritative, move the `AUCTION_RELIST_COST_CENTS` posting from `settle_machine_auction` (`machinery-auction.ts:221-270`) into `relist_machine_auction` (`:369-465`) and add a `feeAlreadyPaid` guard so the fee posts at most once.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
