# 6 — Sale (prompt 71)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

Collect (`manage_livestock action=collect product=milk`,
`registry-livestock.ts:1195-1996`): parlor/robot prerequisite (l.1246,
`PREREQUISITE`/`buy_machine`), lease/session capacity, milker binding with
wage posting; withdrawal gate (herd + per-animal `saleGateForHerd` l.1596);
`milkAndBlock` with **persisted** tank temp (l.1611-1629, caller temp echoed
ignored l.1989); components+skill pricing (stage 3); lot id
`LIV-{herd}-{year}-{day}-{phase}-{postings+1}` (l.1722); ledger-neutral lot at
catalog value (debit inventory / credit livestock_sales, l.1723).

Sale (`sell_product product=milk`, `sellLivestockProduct`): lots filtered by
`productId` **and catalog unit** (l.542-544); unified gate — `milkOutletBlock`
(l.859, shared by all six alternate outlets, `MILK_ALTERNATE_OUTLETS` l.654)
then `milkAndBlock` (l.898) at SCC limit 400; pricing from settled lot record
(stage 3) with spoilage share by days-uncollected (l.1141-1161).

Defects: (MC-04) `unit=kg` collect mints `unit:'kg'` lots (quantity
lb→kg rounded, l.1845-1850) that the sale unit filter excludes —
`availableQuantity` ignores them and the failure
`INSUFFICIENT_INVENTORY` (l.597) names no enabling tool; such lots are
processing inputs only. (MC-06) `milkOutletBlock`'s `payableMultiplier`
(processor ceiling 1.25 vs alternate 1.0, l.778) and
`MILK_OUTLET_DISPOSAL_COST_CENTS` (2500¢, l.666) are computed but never
consumed: alternate outlets settle at the settled/herd multiplier, and a
refusal returns `preAuditState` with no disposal posting despite the
docstring promise (l.712). (MC-07) authority mixing: SCC/components/grade are
lot-settled (l.850-863 comment) while withdrawal (l.840) and tank temperature
(l.828) are re-derived from the **current** herd — a lot collected clean can
be blocked by a later treatment, and a cold-collected lot by a later warm tank.
