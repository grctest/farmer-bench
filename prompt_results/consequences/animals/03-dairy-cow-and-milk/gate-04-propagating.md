# Gate 4 - Propagating

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

## Trace tuple

- **Public tool/action and schema**: `manage_livestock action=collect`, `sell_product product=milk`,
  `process_livestock`, Night tick.
- **Registration/availability predicate**: as gate 1.
- **Handler**: `collectLivestock`, `sellLivestockProduct`, `processLivestock`.
- **Engine mutation**: `advanceHerdForTick` (per-herd tank, SCC), `headWeightedTankTempC` /
  `bulkTankObservation` (cross-herd read), `bulkTankOccupancyLitres` (shared volume).
- **Scheduler/Night caller**: `createLivestockSystem`.
- **Persisted state**: each herd's `tankTempC`, `scc`, `mastitis`, `milkHoldUntilTick`,
  `productUnits`; milk lots with frozen `scc`/grade; the shared `cooler_failure` event;
  parlor session stamps `parlorSessionCows/YearIndex/Day`.
- **Observation/alert**: `parlourCrew` (crew, misses, withdrawal), warm-tank alert, dump notice.
- **Recovery action**: service cooler, cool tank, treat, screen, extra milking sessions.
- **Buyer/disposal gate**: `milkOutletBlock` reads the shared head-weighted tank temperature;
  `livestockSaleGate` reads each lineage herd.
- **Ledger/NAV settlement**: one sale posting per milk lot; the Night dump loss per herd.
- **Exact source symbol**: `headWeightedTankTempC`, `bulkTankObservation`,
  `bulkTankOccupancyLitres`, `milkHoldStatus`, `saleGateForHerd`.
- **Evidence class**: source-verified.

## What really propagates

| Coupling | Real in source | Limit |
|---|---|---|
| Cooler failure / hot ambient | **Yes.** `cooler_failure` is one farm-wide event read by every herd; each herd's `tankTempC` climbs on the same ambient, so every commingled lot can reach the dump band together | Each herd still has its own cooler capacity; servicing one herd does not fix another |
| Tank temperature at sale | **Yes.** `bulkTankObservation(welfareHerds)` is a head-weighted mean over every dairy herd, and the sale block uses it | It is a mean, not a max: one warm cow among many cool head-weighted cows can be diluted below `4 C`, although it can never be capped at the safe threshold |
| Bulk-tank volume | **Yes.** `bulkTankOccupancyLitres` sums unsold milk lots plus all dairy herd buckets, so one herd's milk fills the tank for every herd | Capacity is enforced only when a delivered tank exists |
| HPAI / antibiotic hold | **Per lineage only.** `livestockProductGateBlock` checks `milkHoldStatus` for herds in `lineageHerds` (herds that produced the lots being sold) | A held herd's milk in the common tank does not block another herd's lot; see finding `DC-05` |
| High SCC | **Lot-local.** SCC/fat/protein are frozen on each lot at collection; the sale gate reads the worst settled lot being sold and blends by quantity | A clean lot can be sold separately from a high-SCC lot, so one cow does not make the whole tank unsaleable |
| Cull/cow and calf outlets | **Shared herd truth.** `process_livestock` runs `livestockSaleGate` on the same herd; `sell_product` for `cull-cow`/`beef-calf` resolves lineage herds for the gate | Welfare pricing for `beef-calf` only counts `beef_cow_calf` herds, not the dairy source |
| Shared crew / parlor | **Yes.** One parlor with `parlorStalls` (6) serves every dairy herd; `PARLOR_BUSY` and `PARLOR_OVER_CAPACITY` gate sessions; `HERD_CHORE_PHASE_CAP` is 8 | Overtime is charged rather than refused once past the cap |

## Verdict

The shared tank temperature, shared tank volume, farm-wide cooler event, and shared parlor/crew
are genuine propagation paths. The strongest design claim - "a high-SCC or HPAI cow contaminates
the common tank and the rest of the herd's milk" - is only partly implemented: SCC is lot-local
and the hold is lineage-local, so neither spreads to another herd's lots the way the shared tank
temperature does.

Result: **PARTIAL**.
