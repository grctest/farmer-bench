# Stages 7-9: repair, lay-up/cold start, crop interaction

Entity `lime_capable_spreader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 7 - Repair and parts

`repair_machine` exposes dealer, express and yard paths with an exact schema
(`src/farmbench/tools/registry/machinery-repair.ts:43-405`). `repairDowntimeDays` is
2/4 days + parts delay (0/5/2) - 1 express - 1 yard, floored at 1
(`src/farmbench/engine/machinery.ts:994-1022`); express is 1.5x (`:977,1025-1037`); yard is
half cash, needs a stocked spare-parts lot, 4 crew-hours and skill >= 0.5
(`machinery-repair.ts:136-142,205-243,276-301`). A second claim while pending is refused
(`:86-98`).

| Claim | Evidence | Class |
|---|---|---|
| Downtime arithmetic | machinery.ts:994-1022 | source-verified |
| Express 1.5x, yard 0.5x + parts + crew | machinery.ts:977,1025-1037; machinery-repair.ts:276-301 | source-verified |
| Pending-repair refusal | machinery-repair.ts:86-98 | source-verified |

Stage result: **fully functional**.

## Stage 8 - Winter lay-up and cold start

`lay_up_machine` posts 8,500c and stamps the protective seam with explicit non-destructive
codes (`src/farmbench/tools/registry/machinery-logistics.ts:1390-1559`;
`MACHINE_LAY_UP_COST_CENTS` `src/farmbench/engine/machinery-system.ts:2318`). Cold-start
risk is 0.25 for summer diesel in a freeze (`machinery.ts:1491-1500`); per-night exposure
is capped at 8% (`:1525-1542`) and applied at Night (`machinery-system.ts:2534-2611`).

| Claim | Evidence | Class |
|---|---|---|
| Lay-up posts 8,500c once, protection stamped | machinery-logistics.ts:1513-1551 | source-verified |
| Cold-start 0.25 | machinery.ts:1491-1500 | source-verified |
| 8% per-night cap | machinery.ts:1537-1541 | source-verified |
| Night lay-up pass | machinery-system.ts:2404-2611 | source-verified |

**Gap (LS-03b).** No six-exposure annual cap exists (`machinery-system.ts:2574-2582`);
also `automatic = true` (`:2405`) bypasses the tool request. Stage result:
**mostly functional**.

## Stage 9 - Interaction with the crop and enterprise served

The lime work order (`createLimeWorkOrder`) gates on delivered lime inventory, an owned
kitted spreader and pH < 7 (`src/farmbench/tools/registry-work-order-lime.ts:100-172`),
requires a soil-amendment product priced per ton (`:40-56`) and creates a `fertilize`
order with `lime_soil` data (`:177-188`). At completion `applyLimeWorkOrder` consumes lime
lots, posts the fertilizer/inventory ledger, and calls `applyLime` on the field soil
(`src/farmbench/engine/crop-operations.ts:639-735`); `applyLime` moves pH toward 6.8
(`src/farmbench/engine/soil.ts:719-731`), and `phQualityFactor` feeds yield/nutrient
decisions (`soil.ts:737-744`; `nutrient-demand.ts:760`). Surface passes book 30% credit
and wait for incorporation (`crop-operations.ts:694-709`).

| Claim | Evidence | Class |
|---|---|---|
| Spreader + kit + inventory + pH ceiling gates | registry-work-order-lime.ts:100-172 | source-verified |
| pH moves and lime is consumed | crop-operations.ts:657-709; soil.ts:719-731 | source-verified |
| pH affects quality decision | soil.ts:737-744; nutrient-demand.ts:760 | source-verified |
| Pre-consumption pH delta disclosed | registry-work-order-lime.ts:194-225 | source-verified |

**Gap (LS-02).** The only agronomic gate is `pH >= 7` (`registry-work-order-lime.ts:166-172`).
A field already in the 6.0-7.0 sufficiency band (target 6.8, `:23`) can still be booked at a
positive rate, and stale lime is not consulted at booking. Stage result:
**partially functional**.
