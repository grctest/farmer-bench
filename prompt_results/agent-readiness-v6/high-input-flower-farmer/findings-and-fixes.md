# 94 Findings and fixes (ranked)

Resolved/stale — do **not** re-report: prompt §4 "no flower crop/grade/cooler/pollination/contract"
(stale; all exist — `catalog/schemas.ts:59-68`, `flower-contract.ts`, `markets.json:101-132`,
`specialty-contracts.ts:967-1000`); HI-05 (pollination rows `bees.ts:642-643`); HI-06/AUD-03
(assumed present per prompt notes, not contradicted); **AUD-02 flowering heat is resolved in
current source** (`timing-curves.ts:682-695`, `crop-zones.ts:1490-1492`, `agronomy.ts:1741-1760`,
`flower-quality.ts:59-66`) despite the prompt "still open" note — source wins.

## HI-A — Medium — Cooling gate names the wrong enabling tool
`flowerCoolingGate`/`flowerCoolerCapacityGate` return `enablingTool:'hold_flowers'`
(`infrastructure-assets.ts:424,442,505`); harvest queue notice repeats it
(`crop-completion.ts:1428`). `hold_flowers` holds an existing lot in an existing cooler;
the tool that removes `COOLING_REQUIRED` is `build_structure structureKind=flower_cooler`
(`structures.ts:330-346`). An agent without a cooler is sent in a circle.
**Fix:** in `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (and
`#flowerCoolerCapacityGate` COOLER_FULL branch keep `sell_direct`/`sell_product` as-is) and
`crop-completion.ts:1428`, set enablingTool to `build_structure` when no cooler exists
(keep `manage_storage action=hold_flowers` only when a serviceable cooler exists but the lot is unheld).
**Regression +:** no-cooler queued harvest notice enablingTool resolves to `build_structure`;
building it unblocks the queued order next scheduler pass.
**Regression −:** with a serviceable cooler, hold-attempt failure still names `hold_flowers`.

## HI-B — Medium — Unpaid Night energy silently skipped, benefit continues
`advanceProtectedNight` returns state unchanged if cash < cost (`protected-cultivation.ts:301`);
`chargeGreenhouseEnergy` same (`greenhouse-climate.ts:313-314`). `protectedYieldFactor`/frost
buffer/disease effects keep applying free; nothing observable changes.
**Fix:** in `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight` and
`greenhouse-climate.ts#chargeGreenhouseEnergy`, when skipped for funds append a notice
(`ENERGY_UNPAID_<field>`, enablingTool `get_balance`/`manage_greenhouse action=status`) and
record `energyUnpaidNights` on the structure/climate seam; optionally zero `protectedYieldFactor`
while unpaid. Minimum viable fix: notice + counter.
**Regression +:** cash < 900¢, one Night → notice present, counter 1, ledger unchanged.
**Regression −:** funded Night → single utilities debit, no notice (existing behavior preserved).

## HI-C — Medium — Enterprise "margin" excludes the high-input cost stack
`flowerEnterpriseBudget` margin = revenue − (cut labour + cooler build/operating only)
(`flower-enterprise.ts:621-632`); `get_flower_enterprise_budget` presents it as the enterprise
margin (`diversification.ts:568-569`). Transplant seed, structure capital/energy,
irrigation/fertigation and pollination costs for this persona are invisible in the readout.
**Fix:** in `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` add
`excludedCostCents`/`marginBasis:'revenue − cut labour − cooler only'` (always present), or fold
ledger seed/utilities postings by field/crop memo where derivable; rename label in
`diversification.ts` description to `cut-and-cooling margin`.
**Regression +:** fixture with structure+transplant debits → budget reports excluded basis and
does not present margin as profit.
**Regression −:** existing budget consumers still read `revenueCents/labourCents/coolerCents`.

## HI-D — Low — Final-cut history yield fabricated as last-cut × cuts
Whole-field final cut writes `harvestedYieldPerAcre * cutsThisYear`
(`crop-completion.ts:1524`), using only the final cut's per-acre yield; unequal cuts distort
rotation/yield memory (`withFieldHistoryOncePerCropYear`, `field-history.ts:82-89`).
**Fix:** accumulate per-cut bunch/acre in `FlowerCuttingState`
(`flower-contract.ts:150-157`, add `cumulativeBunchesPerAcre`) at `crop-completion.ts:1461-1472`
and write the accumulated value at final cut.
**Regression +:** cuts of 100/200/300 bunch/ac → history row 600, not 900.
**Regression −:** equal cuts unchanged (600 = 200×3).
