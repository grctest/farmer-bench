# Findings and fixes - flower enterprise budget

Re-ranked from current source. FBE-03 and FBE-05 are resolved; the "no flower enterprise"
premise is stale and not re-reported.

Counts: Critical 0, High 3, Medium 2, Low 0.

---

## FBE-07 - High - The enterprise cost stack omits seed/plug, fertility and cutter hire

**Where:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` - `costStack`
contains only `labour`, `cooler`, `packing`, `cullLoss`.

**Why it matters:** the authority for seed cost (`catalog/economics.ts#seedCostCentsPerAcre`),
fertility (`#nitrogenCostCentsPerAcre`, `fertilizerNutrientApplication`,
`applyCropNutrientUptake`), and machine hire (`equipment-acquisition.ts#leaseMachineCostCents`)
is live and ledger-backed, but none of it reaches this enterprise. `marginCents = revenue -
(labour+cooler+packing+cullLoss)` is therefore overstated by every seed/plug, fertilizer and
hired-cutter cent, and the agent is told a margin it cannot act on. This is exactly the
prompt's "cost stack incomplete" caveat, now proven at the file/symbol level.

**Fix:** extend `FlowerCostProvenance.line` with `seed`, `fertility`, `hire`; populate from
(a) input-delivery ledger postings attributable to flower fields/cuts, (b) nutrient
application postings for flower stands, (c) machinery lease/upkeep postings tied to flower
work orders; fall back to `seedCostCentsPerAcre`/`nitrogenCostCentsPerAcre` x planted flower
acres with an explicit `catalog-estimate` provenance. Keep the sum integer cents and expose
each line in `get_flower_enterprise_budget`.

**Positive regression:** a flower year with a seed purchase and a nitrogen application reports
both lines with posting ids and a margin reduced by exactly those cents.
**Negative regression:** a year with none of those postings reports zero for the lines (not a
missing line), and the existing labour/cooler/packing/cull totals are unchanged.

---

## FBE-08 - High - The demand cap can be bypassed at other flower sale outlets

**Where:** `flower-enterprise.ts#floristDemandCapBunches`/`#flowerDemandHeadroom` are consumed
only by `registry/diversification.ts` (`get_flower_enterprise_budget`,
`settle_florist_demand`). `sell_direct` (`registry/market-channels.ts#sellDirect`) and
`sell_product` for finished flower goods consume flower lots without touching
`extendedSystems.flowerDemand`.

**Why it matters:** the annual florist demand is meant to limit how many bunches actually
sell. An agent can sell any quantity through `sell_direct` (the same outlet the refusal
points at) and never debit the demand ledger, so the cap is advisory, not a gate. FBE-06 is
only partially fixed.

**Fix:** make the demand ledger a shared sale gate: either route every flower bunch sale
through `settleFloristDemand` (or a shared `consumeFloristDemand` helper) before cash posting,
or key a per-year sold-bunch counter into `sell_direct`/`sell_product` and refuse above the
cap with `CAPACITY_EXCEEDED` and `hold_flowers`. Keep the demand cap as the one authority.

**Positive regression:** selling the full demand cap through any flower outlet then blocks
the next bunch with `CAPACITY_EXCEEDED`.
**Negative regression:** a sale below the cap succeeds and increases settled bunches; cull
sales/disposal are not counted as sold demand.

---

## FBE-09 - High - Florist settlement consumes pledged lots without the lien guard

**Where:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (inventory map and
cash posting) does not call `lienSaleGuard`/`lienSaleStatusForLot`.

**Why it matters:** a flower lot can be pledged as collateral (it is a real inventory lot with a value) and then sold through the florist outlet with no payoff or release, defeating the lender's co-payee protection. `sell_direct` is guarded; the florist outlet is not. This is the same class as the collateral audit's LIEN-05 and is a major compliance gap.

**Fix:** before consuming any lot, call `lienSaleStatusForLot(state, lot.id)`; if blocked,
return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` and change nothing. Prefer centralizing the check in the shared bunch-sale helper.

**Positive regression:** a pledged flower lot with no release is refused at
`settle_florist_demand` with inventory and cash unchanged.
**Negative regression:** an unpledged or released lot settles normally.

---

## FBE-10 - Medium - Partial settlement culls asymmetrically and books no cull loss

**Where:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` inventory map:
for a lot that was partially taken, every leftover bunch is re-graded to `cull`; a lot with
zero taken is untouched. `culledBunches` counts only those leftovers, and no ledger
write-down or disposal cost is posted.

**Why it matters:** the same unsold bunch is culled or kept depending only on which lot the
take happened to fill first. Book value stays on a now-cull lot (NAV stale), and the budget's
`cullLoss` (which reads disposal postings) cannot see it, so the margin misses the loss.

**Fix:** cull deterministically (oldest/nearest-expiry first) across all unsold bunches or
only the explicitly culled ones; post the cull write-down/disposal through `disposeFlowerLot`
(or a documented zero-cost write-down) so inventory value and the ledger move together; count
culled bunches from the actual records.

**Positive regression:** a 10-bunch sale from a 100-bunch lot leaves 90 bunches booked at
their value (or all 90 culled with a posted loss), and the budget's cull loss equals the
posted amount.
**Negative regression:** a full settlement culls nothing; a second lot that was not touched is unchanged.

---

## FBE-11 - Medium - Revenue is memo-matched and cooler capital is not year-scoped

**Where:** `flower-enterprise.ts#salePostings` filters postings whose memo ends with
`: <cropId>` and credits `crop_sales`; `#coolerPostings` has no year filter while
`#flowerCoolerAllocation` allocates the entire pool to a requested year.

**Why it matters:** revenue attribution depends on memo wording, so any flower sale with a different memo (neighbour, co-op, forward delivery, or a future rename) silently disappears from the enterprise result. The cooler line charges the full historical build plus operating pool to every year, so a year after the build shows a large negative margin that is a capital artifact, not operating loss.

**Fix:** tag sale postings with a structured crop/enterprise id (or filter on the lot's `productId` at posting time) instead of memo text; scope cooler operating cost to the posting year and depreciate the capital asset separately (or amortize the build pool over its service life and disclose the basis).

**Positive regression:** a flower sale through a non-florist outlet appears in the enterprise revenue, and the cooler line for year N excludes the year-0 build.
**Negative regression:** the florist sale total is unchanged, and the cooler asset is still counted once in NAV.
