# Stage 5 — Operation, capacity, buffers and energy

**Gate result: Partial.** Milk genuinely accumulates in `herd.productUnits`, is drawn down by `collect`, and is destroyed by a graded dump; `service_cooler`/`cool_tank` charge real cash. The advertised 2,000 L buffer is not a shared persisted volume: `storageCapacityAvailable` is grain-only, no milk pickup tool exists, and the cooler failure's `tankDumpNotice` is real but the dumped volume is not posted as a ledger loss.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| Milk buffer is `herd.productUnits`, grown each tick and drawn by `collect` | source-verified | `src/farmbench/engine/livestock-tick.ts:1032-1049,1065`; `src/farmbench/tools/livestock/registry-livestock.ts:744-752,849-854` | Executed, Settled |
| Buffer empties only via collect, dump or spoilage — no 2,000 L cap | source-verified | `src/farmbench/engine/state/invariants-livestock.ts:262-273`; `src/farmbench/tools/registry/storage.ts:711,717,1128,1156` (grain-only `storageCapacityAvailable`) | Effective — **fails** |
| `dairyTankTick` and `storageCapacityAvailable` do not share a volume | source-verified | `dairyTankTick` reads `herd.tankTempC` (`livestock-tick.ts:995-1005`); `storageCapacityAvailable` takes grain structure args (`storage-logistics.ts:229-234`) | Effective — **fails** |
| Cooler failure event → real warming + `tankDumpNotice` | source-verified | `src/farmbench/engine/livestock.ts:361-365`; `dairy-operations.ts:90,306-325`; `livestock-tick.ts:450-468` | Executed |
| Dumped volume removed, but no `losses` ledger entry | source-verified | `livestock-tick.ts:1153`; `src/farmbench/tools/registry/labor.ts:1287-1296`; `registry-livestock-sales.ts:790-794` | Settled — **fails** |
| Power/service cost posted through ledger for paid actions only | source-verified | `src/farmbench/tools/registry/animal-care.ts:1272-1308` | Effective |
| No public milk pickup/buyer schedule tool | source-verified | exhaustive tool-name search; `settleDueCollections` is crop forward contracts (`marketing-channels.md`) | Reachable — **fails** |

## Full trace

**Public tool / exact schema.** `manage_livestock action=collect` (`src/farmbench/tools/livestock/registry-livestock.ts:665`, domain `livestock`, phase M/A/E; provider keys include `action`, `herd_id`/`herdId`, `product_id`/`productId`, `unit`, `animal ids` is not in fallback keys). `manage_dairy action=cool_tank|service_cooler|get_dairy_status` (`animal-care.ts:1233`) with keys `action`,`herdId`,`herd_id`,`tankTempC`. `resolve_night_emergency kind=cooler_failure` (`src/farmbench/tools/registry/labor.ts:1124`). No `pickup_milk`/`schedule_milk_pickup` tool.

**Registration / availability predicate.** All are single entries; `collect` flows through `livestockToolEntries`, `manage_dairy` through `animalCareToolEntries`, `resolve_night_emergency` through `laborToolEntries`; registry uniqueness asserted at `registry.ts:432-441`. `collect` requires a dairy herd with a `milking_parlor` or serviced robot (`registry-livestock.ts:723-743`); it does **not** require the `bulk_tank`.

**Handler.** `collectLivestock` resolves the daily product bucket, gates withdrawal/SCC/temperature through `milkAndBlock` using persisted `herd.tankTempC` (`registry-livestock.ts:826-844`), then mints an inventory lot or dumps blocked units via `decrementProductUnits` (`:845-865`). `run_night_emergency` (`labor.ts:1125-1337`) covers emergencies from the labour reserve or, uncovered, zeroes dairy `productUnits` (`:1287-1296`).

**Engine mutation.** Each tick `productUnitsPerHead` computes milk per head from `dailyMilkKg`, `missedMilkingFactor`, feed factor, and `(1 - tankDumpShareValue)` (`livestock-tick-helpers.ts:511-539`); `updateLivestock` adds it to `herd.productUnits` (`livestock-tick.ts:1050-1091`). At night with full dump, `productUnits: 0` is stamped (`livestock-tick.ts:1153`). The persisted volume is a herd accumulator, not a machine field.

**Scheduler / Night caller.** `createLivestockSystem` runs in the `livestock` slot each phase (before `machinery`), with night as the settlement phase (`tick.ts:26-43`); `tankDumpNotice` is emitted in `finalizeHerdTick` at night (`livestock-tick.ts:450-468`).

**Persisted state + invariants.** `herd.productUnits` is checked only for finite non-negative values (`invariants-livestock.ts:265-273`). Inventory lots are bounded integer quantities elsewhere; no milk-specific cap ties to the tank catalog.

**Observation / alert.** `buildObservation` herd view carries `productUnits`, `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, and a (wrongly binary) `dumpShare` (`observe-views.ts:1583-1585,1682-1716`). `get_dairy_status` gives the correct graded share and required capacity. Warm-tank and dump alerts at `observe-alerts.ts:998-1005,1055-1077`.

**Ledger / NAV settlement.** `collect` posts the sale lot value when sold (`registry-livestock-sales.ts`); dumping only removes the herd accumulator — no balanced `losses` posting for the destroyed volume (`labor.ts:1287-1296`, `livestock-tick.ts:1153`). Paid cooling actions post `utilities`/`repairs` debits vs `cash` credit (`animal-care.ts:1272-1308`).

**Evidence class:** `source-verified`; no `runtime-probed` evidence.

## Findings

- **BT-02 (Critical)** — no 2,000 L capacity enforcement and no pickup gate; fix as stage 2.
- **BT-04 (High)** — dumped milk never posts a ledger loss. Fix: in `finalizeHerdTick` (`livestock-tick.ts:450-468`/`:1153`) and the uncovered cooler branch (`labor.ts:1287-1296`), compute the foregone engine quote for the dumped units and post a balanced `losses` debit / sales-revenue credit entry via `applyEffects`, without crediting cash.
- **BT-01 (Critical, cross-stage)** — a full or broken tank does not block `collect`; fix requires the machine-bound seam.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-04 | Cooler fails at night with 1,200 L held: the herd's `productUnits` goes to 0, a `losses` ledger line records the foregone quote, and NAV/cash are not inflated. | Current: `productUnits` goes to 0 with no ledger entry; only a notice marks the loss. |
| BT-02 | A 2,050 L delivery is rejected/queued at 2,000 L; held volume equals tank capacity and `collect` can draw it down. | Current: volume grows unbounded; no capacity predicate to reject against. |
