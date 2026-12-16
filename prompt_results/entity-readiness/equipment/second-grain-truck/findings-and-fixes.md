# Findings and fixes - The second grain truck (grain_truck_second)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| TR2-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| TR2-SHARED-BOTTLENECK | Medium | Open | Second truck adds haul capacity but not receiving capacity |

## TR2-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 2362500c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 4500000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 978750c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 2362500c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## TR2-SHARED-BOTTLENECK - Second truck adds haul capacity but not receiving capacity

**Severity:** Medium  
**Status:** Open

**Claim.** Per-destination receiving capacity is a single band (`receivingCapacityBu`/`remainingReceivingBu` per canonical destination). A second truck can therefore arrive at the same elevator only as fast as that band drains, so its marginal value is capped by the shared receiver, bin space and dryer throughput rather than by truck count.

**Evidence.** Source-verified in `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (per-buyer capacity) and `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (truck slots scale with fleet count).

**Fix.** `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu`

**Regression scenarios.**

- Positive: A second truck routed to a different receiver with free capacity delivers its load in the same window, and the matrix shows both receivers' free capacity.
- Negative: With one receiver at its daily cap, two trucks must not deliver more bushels than one truck could.

Back to the [pack index](README.md).
