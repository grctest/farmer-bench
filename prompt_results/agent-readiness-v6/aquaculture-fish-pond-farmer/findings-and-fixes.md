# Findings and fixes - aquaculture / fish-pond farmer

Severity: Critical (core-loop blocker, corruption, crash, money mint), High
(advertised capability dead, materially misleading, exploitable, major
compliance gap), Medium (partial mechanic, hidden state, material friction),
Low (localized schema/document/helper drift).

Counts: **Medium 3, Low 2**, plus an unranked economic note. No Critical or
High finding was established in source.

---

## AQ-01 (Medium) - Harvest order can complete without harvesting the pond

**Evidence class:** source-verified.

`createFishHarvestWorkOrder` creates an ordinary harvest order
(`src/farmbench/engine/animal-enterprises.ts:763-804`). The scheduler
progresses it by hours and coverage (`src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`,
1148-1190) but deliberately skips crop settlement for fish
(`isFishHarvest`, `src/farmbench/engine/scheduler/index.ts:2596-2605`), so a
completed order leaves the pond unharvested. `harvestFishPond` then requires
`order.status === 'active'` (`animal-enterprises.ts:1306-1324`) and points at
`activate_work_order`, which cannot reactivate a completed order. The agent
must book a fresh order.

**Fix:** settle the pond inside the scheduler's completion branch for fish
orders (call `harvestFishPond` with the completed order id), or mark fish
harvest orders tool-completed only (exclude them from scheduler progression),
or let `harvestFishPond` accept a completed order of the right field and
operation and refuse only if a lot was already minted for it.

**Positive regression:** activate a fish order, tick to completion, and assert
the pond was harvested exactly once with one fish lot minted.
**Negative regression:** a fish order completed with no harvest still refuses
`harvest_fish_pond` without minting a lot (current behavior), and no double
harvest occurs when the tool and the scheduler both settle.

---

## AQ-02 (Medium) - Grade-C fish lot has no lawful exit

**Evidence class:** source-verified.

`fishLotConsumptionBlock` refuses a lot stamped grade `C` as `UNSOUND_LOT`
with `enablingTool: 'manage_fish_pond'`
(`src/farmbench/engine/animal-enterprises.ts:1538-1551`), and `sellFish`
is the sole fish outlet (`crop-animal-expansion.ts:656-696`). No disposal
tool accepts fish lots (only eggs, finished goods, carcasses and predation
dead stock have disposal paths). `manage_fish_pond` acts on ponds, not on
harvested lots, so the named enabling tool cannot clear the block. A harvest
at pond health below 70 (`fishGrade` -> C, lines 142-145, 365-372) therefore
creates a permanently unsellable inventory lot that still counts in NAV.

**Fix:** add a zero-value disposal action for unsound fish lots (write-off
plus `LOT_DISPOSAL_COST_CENTS`, once-keyed) or let the C lot settle at its
`FISH_GRADE_MULTIPLIER` 0.85 price instead of a hard block. Do not leave the
enabling tool pointing at a pond action.

**Positive regression:** a C-grade lot can be either disposed (cash-neutral
write-off with a posted disposal cost) or sold at the C price, and the pond
is unaffected.
**Negative regression:** a dead-grade lot is still refused, and the shared
food-safety block still wins for an expired or contaminated lot.

---

## AQ-03 (Medium, preserves F14-04) - `sell_fish` is not lot-bound

**Evidence class:** source-verified.

Current status differs from the prior report's mechanism: the `sell_fish`
tool does not read `lotId` at all (`crop-animal-expansion.ts:665-686`; its own
comment says the caller lot id is ignored). The lien guard checks every fish
lot (`src/farmbench/engine/lender.ts#fishLienSaleGuard`, 928-948), and
`sellFish` draws FIFO by quantity over all fish lots
(`animal-enterprises.ts:1553-1627`). Each consumed lot still prices from its
own persisted value and grade, and the payable is capped by the grade-adjusted
engine quote (`market-sale-paths.ts:559-700`), so this is a selection/agency
gap, not a value mint. An agent cannot choose which lot to sell, and a pledged
lot blocks the entire sale even when the requested pounds would come from an
unpledged lot.

**Fix:** accept `lotId` (and `lot_id`) and draw from that lot only, validating
it exists, is a fish lb lot, and passes the lien and grade gates; keep the
all-lots guard as a fallback when no lot is named.

**Positive regression:** with two fish lots (different grades), selling by
lot id consumes exactly that lot and leaves the other untouched.
**Negative regression:** a named pledged lot is refused, a named C lot is
refused, and an unnamed sale still cannot exceed total fish lb.

---

## AQ-04 (Low) - Restock keeps stale per-cycle pond state; mass-mortality stamp has no reader

**Evidence class:** source-verified.

`stockFishPond` resets fingerlings, stocked stamps, growth, health, survival,
care stamps and ration (`src/farmbench/engine/animal-enterprises.ts:1246-1262`)
but keeps `oxygenPct`, `diseasePressurePct`, `conditionPct`,
`worstNightDeaths*` and `residueLb` from the previous cycle. The
mass-mortality stamp (`worstNightDeaths*`, written at lines 969-980) is
described as read "by the sale guard and the agent readout" but no source
reader exists (grep finds only the pond writer and the harvest clear).

**Fix:** clear per-cycle operational fields on stocking (or document them as
pond-lifetime and surface them in `get_fish_pond_status`), and either consume
the mass-mortality stamp in a sale guard/readout or drop the comment claim.

**Positive regression:** restock after a bad cycle starts at 100% oxygen,
0 disease pressure and no worst-death carry-over.
**Negative regression:** `assertExpansionState` still bounds health, survival,
growth and residue after restock.

---

## AQ-05 (Low) - Harvest completion leaks machine/operator bindings

**Evidence class:** source-verified.

`harvestFishPond` marks the work order complete with
`{...entry, status: 'complete'}` (`animal-enterprises.ts:1356-1358`) instead
of `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1482-1492`),
which releases `machineId`/`operatorId` and stamps `lastMachineId`. The
completed order keeps both bindings. The invariant only requires bindings on
`active`/`reserved` orders (`state/invariants.ts:851-861`), so this is
inconsistent state rather than a crash.

**Fix:** release bindings explicitly in the harvest completion patch (or add a
force-complete helper that does not require 100% progress but does release
bindings).

**Positive regression:** after a tool harvest, the order is complete with
`machineId`/`operatorId` null and `lastMachineId` set.
**Negative regression:** the machine can immediately take another order and no
double-binding error is raised for the completed one.

---

## Economic note (unranked)

One stocked acre at provisional anchors earns at most 412,500 c (grade A) but
costs 400,000 c capital plus 150,000 c stocking plus care, so the first cycle
loses money even at perfect survival; a second cycle in the same season is
what can turn a profit, and the 40% survival floor is loss-making. This is
source-derived arithmetic on provisional prices, not a run result.
