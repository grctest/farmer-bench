# Stage 9 — Interaction with the dairy enterprise it serves

**Gate result: Partial.** The milk loop itself is real: `dailyMilkKg` per cow → `productUnitsPerHead` → `herd.productUnits` → `collect` lot → quality grade → cash, and the cooler-failure event warms the tank and can dump the load. The defect is identity: every one of those steps reads the **herd** cooler seam, never the `bulk_tank` machine. A full tank does not block milking, and a dumped load disappears from the herd accumulator without a ledger loss.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| Per-cow `dailyMilkKg` feeds per-head product units | source-verified | `src/farmbench/engine/dairy-operations.ts:53-65`; `src/farmbench/engine/livestock-tick-helpers.ts:513-539` | Executed |
| `dairyTankTick` warms on failure +3 °C/tick with ambient weather | source-verified | `src/farmbench/engine/livestock-tick.ts:992-1005`; `dairy-operations.ts:106-147` | Executed, Effective |
| `tankDumpNotice` → real notice at night | source-verified | `dairy-operations.ts:306-325`; `livestock-tick.ts:450-468` | Observable |
| Dumped volume removed (`productUnits: 0`) but no inventory/ledger loss | source-verified | `livestock-tick.ts:1153`; `labor.ts:1287-1296` | Effective — partial |
| `collect` mints saleable lot only with parlor/robot, not bulk tank | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:723-743` | Reachable — **fails** |
| Full tank does not block milking | source-verified | `livestock-tick-helpers.ts:511`; no cap in `invariants-livestock.ts:262-273` | Effective — **fails** |
| Milk quality/price follow persisted tank temperature and components | source-verified | `registry-livestock.ts:826-844`; `registry-livestock-sales.ts:764-794`; `dairy-operations.ts:363-470,616` | Effective |
| `get_dairy_status` discloses temperature/capacity/dump share | source-verified | `src/farmbench/tools/registry/animal-care.ts:1337-1351` | Observable |

## Full trace

**Public tool / exact schema.** `manage_livestock action=collect` (provider keys `action`, `herd_id`, `product_id`, `unit`), `manage_dairy` (`action`, `herdId`, `tankTempC`), `sell_product` (livestock-only; product `milk`), `resolve_night_emergency kind=cooler_failure`. No `pickup_milk` tool.

**Registration / availability predicate.** `livestockToolEntries` and `animalCareToolEntries` are single-registered (`src/farmbench/tools/registry.ts:113-193`, uniqueness `:432-441`). `sell_product` is in `LIVESTOCK_ONLY_TOOLS` and requires `hasDomain(state,'livestock')` (`registry.ts:485-517`). `manage_dairy` has no `available` predicate.

**Handler.** `collectLivestock` resolves product bucket, verifies withdrawal/per-cow sale gate, derives `block = milkAndBlock(...)` from persisted `herd.tankTempC` and `herd.scc` (`registry-livestock.ts:826-844`), and either mints a lot or decrements the bucket as a dump (`:845-865`). `manage_dairy` cool/service/status handlers operate on `herd.tankTempC`/`herd.cooler` (`animal-care.ts:1264-1351`). `sell_product`/`registry-livestock-sales.ts` applies `tankDumpShare` and `milkSpoilageShare` to revenue (`:764-794`).

**Engine mutation.** Milk flow: `dailyMilkKg` (Wood curve, 2 or 3 milkings) × factors → `productUnitsPerHead` (with `(1 - dumpShare)`, mastitis, feed, TMR) → `updateLivestock` adds to `herd.productUnits` (`livestock-tick.ts:1050-1091`). Cooling: `nextTankTempC` each tick; night full dump zeroes product units. Components priced by `deriveMilkComponents`/`milkComponentPricing` (`dairy-operations.ts:508-539,616`).

**Scheduler / Night caller.** `createLivestockSystem` (system slot `livestock`) runs each phase; `coolerFailure` derived via `isEventActive(state.events,'cooler_failure', tick)` (`livestock.ts:361-365`); finalization and notices at night (`livestock-tick.ts:1092-1115`).

**Persisted state + invariants.** `herd.productUnits`, `tankTempC`, `cooler`, `scc`, `milkFatPct`, `milkProteinPct`, `missedMilkings` persist (`livestock-tick.ts:1144-1155`). Invariants check non-negative reserves only (`invariants-livestock.ts:262-273`).

**Observation / alert.** Herd view carries `productUnits`, `tankTempC`, cooler flags and (wrongly binary) `dumpShare` (`observe-views.ts:1583-1696`); `get_dairy_status` gives graded share; alerts at `observe-alerts.ts:998-1005,1055-1077`. Alert enabling tool for warm tank is wrong (`manage_livestock` instead of `manage_dairy`).

**Ledger / NAV settlement.** Sale of collected milk posts through `sell_product` with quality/component pricing (`registry-livestock-sales.ts`); dump is foregone revenue with no `losses` entry; paid cooling actions post utilities/repairs. The `bulk_tank` asset's NAV is independent of this loop (`scoring.ts:461`).

**Evidence class:** `source-verified`; no `runtime-probed` evidence.

## Findings

- **BT-01 (Critical)** — the central finding: the tank machine is absent from this entire loop. Fix: persist a `tankMachineId` on the dairy herd, require a delivered/serviceable tank for `collect` and for cooling in `coolerForHerd`, and apply machine condition/`outOfService` to cooler capacity.
- **BT-02 (Critical)** — no 2,000 L gate, so a "full tank" cannot block milking.
- **BT-04 (High)** — dumped milk has no ledger loss.
- **BT-07 (High)** — observation dumpShare/enabling tool wrong.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-01 | With a healthy delivered tank, milk flows and cools; sell the tank and the next `collect` is rejected `COOLER_UNAVAILABLE` naming `buy_machine`; repairing a grounded tank restores cooling. | Current: selling or grounding the tank leaves milk cooling and collection identical. |
| BT-02 | A herd at 2,000 L produces no further milk until a pickup/collect frees volume. | Current: production continues; `productUnits` grows unbounded. |
| BT-04 | A 9 °C night dump reduces held units to 0 and posts a `losses` entry equal to the foregone engine quote; cash is not credited. | Current: units to 0, notice only, no ledger line. |
