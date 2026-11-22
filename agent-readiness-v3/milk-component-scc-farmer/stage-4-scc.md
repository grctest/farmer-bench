# Stage 4 — SCC: discounts, premiums, rejection and diagnostic testing

## Intended behavior (lat.md)

`lat.md/livestock.md#Dairy and processing`: SCC is discounted by `milkSccDiscountFactor`, with calibrated premium/penalty/rejection in `CALIBRATED_DAIRY` and `sccPriceAdjustmentCentsPerCwt`. `lat.md/livestock-systems.md#Preventive herd health`: "somatic-cell tests" are paid, skill-gated diagnostic decisions; `runHealthDiagnostic` "charges the veterinary account, draws a noisy result on the `health.treatment` stream, records it, and routes vaccination through `vaccinateHerd`". `lat.md/compliance-trade.md#Food safety`: withdrawal gates on treated milkers. The persona tests SCC and holds counts inside premium gates.

## What works now

- SCC is live state. `livestock-tick.ts:408-445` decays SCC by 25%/Night toward 80 when mastitis is clear, resets to 80 at calving, and adds +300 on a seeded mastitis case (draw < 0.004, or < 0.008 at 3x milking).
- Pricing is live and calibrated (`src/farmbench/engine/calibrated-livestock.ts:191-226`): premium +40 c/cwt at <=100k cells/mL, penalty -75 c/cwt in 350-500k, rejection at >=750k or a positive antibiotic screen. `milkSettlementMultiplier` converts the herd's k-cells/mL to cells/mL by x1000 (`dairy-operations.ts:436-446`). Probe: `scc=80` produced `sccDiscount 1.022` on both collect and sell.
- Dump gate is live: `milkAndBlock` (`dairy-operations.ts:257-311`) blocks at `sccLimit = 400` (k cells/mL), returning `SCC_DUMPED` with the dumped units in collect (`registry-livestock.ts:720-757`) and in sell (`registry-livestock-sales.ts:413-433`).
- Withdrawal on treated milkers is live: `checkLivestockSaleAllowed` and `saleGateForHerd` run before collect (`registry-livestock.ts:663-695`), and `matchingWithdrawalActive` runs before processing (`value-added-processing.ts:364`). Probe: treating a herd with a 40-tick withdrawal appended a treatment record; the gate path is exercised before any collect.

## What is broken or missing now

**M2 — SCC diagnostic testing is cosmetic and misleading.** `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:130-224`) computes `result = Math.round(draw * 100) / 100` for every diagnostic task, including `scc` (`:161-166`). It never reads `herd.scc`, never sets it, never identifies mastitis cases, and records no treatment recommendation. The `scc` task is scheduled by `scheduleHealthProgramme` (`registry/herd-health.ts:22-48`) and billed to the veterinary account, but the seed-1 probe showed `scc before 80 -> after 80` with `result 0.74`. The advertised "somatic-cell test" gives the agent a random number unrelated to the price it will receive, and there is no enabling tool that converts a high reading into a treatment that lowers SCC.

**M5 — Calibrated penalty/rejection bands are unreachable on the live sale path.** `milkAndBlock` dumps milk above 400k cells/mL in both collect and sell (the `sccLimit: 400` at `registry-livestock.ts:717` and `registry-livestock-sales.ts:410`). The calibrated -75 c/cwt penalty (350-500k) and the 750k rejection (`CALIBRATED_DAIRY.sccPenaltyMinCellsPerMl`, `sccRejectCellsPerMl`) can therefore only fire in a narrow 350-400k window or never at all for rejection. The separate `milkSccDiscountFactor` (`dairy-operations.ts:364-370`, with 200/400/1000 bands) has exactly one caller, the advisory `milkSccEffectiveFactor` in `livestock-depth.ts:296`; it does not price any sale. Three inconsistent SCC vocabularies coexist.

**No SCC alert in observation.** `buildObservation`'s dairy block (`observe.ts:1786-1824`) emits tank, dry-off, calving and attrition alerts but nothing for `herd.scc > 200`, `> 400` (dump) or mastitis cases. The agent must poll `get_herd_status` or `milk_test` to know it is about to lose a load.

**M2 residual — Mastitis treatment is not a quality lever.** `treatLivestock` (`registry-livestock-husbandry.ts:874-1040`) clears clinical mastitis only for a correctly dosed mastitis product, but it does not reduce `herd.scc` directly; SCC falls only through the generic 0.75/night decay once mastitis is zero. A probe with `antibiotic` + `route:'IM'` returned `ROUTE_MISMATCH` yet still appended a treatment record — the tool mutates state on a rejected action, which can silently trigger a withdrawal for a course that did not cure anything.

## Exact fixes

1. Make `runHealthDiagnostic` for `kind === 'scc'` read the real `herd.scc` (or a bounded noisy draw around it on the `health.treatment` stream) and store it as the result; return the SCC band and an `enablingTool` of `manage_livestock` with `action:'treat'` when above 200k.
2. Unify the SCC thresholds: have `milkAndBlock` use `CALIBRATED_DAIRY.sccRejectCellsPerMl / 1000` as its dump limit (750k), and let the 350-500k penalty band price normally; wire `milkSccDiscountFactor` out of the advisory path or make it delegate to `sccPriceAdjustmentCentsPerCwt` so only one discount exists.
3. Add `dairySccAlerts(state)` in `observe.ts` for farms with a dairy herd whose `scc` exceeds 200/400/750k or whose `mastitis > 0`, each naming the enabling tool.
4. In `treatLivestock`, make a rejected `ROUTE_MISMATCH` / `UNDER_DOSE` return state unchanged (no treatment record, no withdrawal) unless the operator explicitly accepts the risk; let a successful mastitis cure apply a one-step SCC reduction so treatment is a visible quality lever.
