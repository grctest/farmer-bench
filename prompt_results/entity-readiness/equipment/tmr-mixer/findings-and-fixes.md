# Findings and fixes — TMR mixer wagon (`tmr_mixer`)

Every active finding below was re-verified against current `src/farmbench/**` on 2026-11-28 and is labelled **source-verified**. No runtime probe was authorized; no success or failure claim is made about a dispatcher run. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material agent friction; Low = localized schema/document/helper drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| tmr-tank | Medium | TMR mixing invents a default tank instead of reading the catalog | source-verified |
| auction-fee | Low | The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence) | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 1 (2 active).

## Resolved since the prior audit

- **odom-drift — [NOW FIXED] Doc said the 500 km odometer was realism-only** (committed-artifact). The prior audit cited `lat.md/machinery-labor.md:15,60` as claiming `applyMachineOdometer` was `realism_v1`-only. Current `lat.md/machinery-labor.md:61` (updated 2026-11-28 00:39) states the opposite: `applyMachineOdometer` runs in `createMachinerySystem`'s unconditional Night pass in every ruleset, and the realism-only writer is `engine/machinery.ts#recordMachineDistanceKm` (`:1808-1818`). Source `machinery-system.ts:1501-1530` and `machinery.ts:1788-1801` confirm the doc. No longer an active finding: the documentation now matches the live unconditional odometer pass, so the 500 km service clock is honestly advertised in `standard` too.

## tmr-tank — Medium — TMR mixing invents a default tank instead of reading the catalog

**Evidence (source-verified).** Catalog `tmr_mixer` has `fuel_l_per_hour:5` and `fuel_capacity_l:null` (`catalog/data/equipment.json:910-935`), so acquisition stamps no tank. `tools/registry/inputs.ts:109` defines `TMR_DEFAULT_TANK_CAPACITY_L = 100`; `mix_tmr` uses it as `tankBeforeL` (`:965`) and stamps `fuelCapacityL` (`:1052-1053`), creating a phantom 100 L tank that `refuel` (`machinery-logistics.ts:487+`) would otherwise refuse with `POWER_UNIT_REQUIRED`.

**Impact.** A tractor-drawn mixer silently owns an on-board tank the catalog does not publish; fuel-out and refuel behaviour diverge from the advertised tractor-fed regime.

**Fix (exact symbols).** `src/farmbench/tools/registry/inputs.ts#mixTmr` (`:965`, `:1052-1053`): either publish a real catalog tank for self-propelled mixers and stamp it at acquisition, or route mixer burn through the bound tractor power unit and remove the `TMR_DEFAULT_TANK_CAPACITY_L` fallback.

**Positive regression.** A mixer with no catalog tank is refused `POWER_UNIT_REQUIRED` until a powered unit is bound and no phantom `fuelCapacityL` appears.

**Negative regression.** A tractor-drawn mixer consumes tractor fuel through the bound power unit and never creates an on-board tank.

## auction-fee — Low — The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence)

**Evidence (source-verified).** The eight prompts say `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369-465`) posts nothing and returns `relistFeeCents:0`. The tool descriptions at `:33`, `:119` and `:374` state this explicitly, as does current `lat.md/machinery-labor.md:61` (doc updated after the prior audit). The amount is still charged once per failed sale; only the action differs.

**Impact.** An agent following the prompt text cannot predict when the fee is debited; economics are unchanged and no money is minted. Documentation/wording drift, not a source defect.

**Fix (exact symbols).** Prefer correcting the prompt wording; if the prompt is authoritative, move the `AUCTION_RELIST_COST_CENTS` posting from `settle_machine_auction` (`machinery-auction.ts:221-270`) into `relist_machine_auction` (`:369-465`) and add a `feeAlreadyPaid` guard so the fee posts at most once.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
