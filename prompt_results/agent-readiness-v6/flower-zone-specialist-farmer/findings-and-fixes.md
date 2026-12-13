# Findings and fixes - flower-zone specialist farmer

Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. All source-verified; none runtime-probed. Counts: High 1, Medium 1, Low 1.

## F96-01 - Medium: `zoneStandPlanterParity` has no live caller (ZO-04 reproduces)

- Evidence: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (line 594) is defined but a tree-wide search finds no caller.
- Impact: the helper that is supposed to prove planter output and zone stand agree is dead code, so the parity claim is unexercised.
- Fix: call it from the zoned planting commit (`src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` after `plantZone`) or remove it and record the parity check elsewhere.
- Regression scenarios - positive: a zoned plant that disagrees with the booked planter population is refused/flagged. Negative: a matching plant proceeds unchanged.

## F96-02 - High: zoned flower cuts bypass the flower cooler gate

- Evidence: `src/farmbench/engine/crop-zones.ts#harvestZone` mints flower lots and books cut labour without calling `flowerCoolingGate` or stamping cooler holding fields; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` queues the whole-field cut with `COOLING_REQUIRED` when no serviceable cooler exists. `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` treats an unstamped lot as unheld, not failed.
- Impact: two public harvest surfaces enforce different prerequisites; a zone-based flower farm can avoid the cooler entirely and still sell, defeating the cold-chain premise (and the shelf-life/grade model).
- Fix: in `harvestZone`'s flower branch call `flowerCoolingGate`, stamp `storageQuality` cooler fields, and charge cooler energy/handling the same way the whole-field path does.
- Regression scenarios - positive: zoned flower cut without a cooler queues `COOLING_REQUIRED` and keeps the stand; with a cooler it stamps setpoints. Negative: grain zone harvest is unchanged; a second cut of the same zone is still cut-counter bounded.

## F96-03 - Low: published zone cut count is lot-derived

- Evidence: `src/farmbench/engine/zone-observability.ts` sets `cutCount: lots.length` (line 639), while the stand's persisted `cutsThisYear` is the gating authority (`src/farmbench/engine/crop-zones.ts#harvestZone`).
- Impact: if lots leave inventory the displayed count can fall below the true cut count; the gate itself is unaffected.
- Fix: read the stand's `flowerCutting.cutsThisYear` for display.
- Regression scenarios - positive: after selling a lot the displayed cut count still shows the true count. Negative: a fresh zone shows zero.

## F96-04 - Low: zoned flower lots share the `L-` prefix with grain lots

- Evidence: `harvestZone` line 1406 mints `L-<field>-<zone>-<crop>-Y<year>-cutN`; whole-field flower lots are `FL-<orderId>` (`crop-completion.ts`), and grain haul receipts are `L-<orderId>-ELEV` (`crop-haul.ts#haulReceiptLotId`).
- Impact: prefix-based lot classification cannot identify zoned flower lots.
- Fix: use `FL-` for flower lots in `harvestZone`.
- Regression scenarios - positive: zoned flower lots carry `FL-` and stay unique. Negative: grain zone lots keep `L-`.
