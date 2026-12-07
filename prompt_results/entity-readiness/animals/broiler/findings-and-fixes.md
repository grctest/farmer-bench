# Findings and fixes - broiler

No runtime probe was run; all findings are source-verified.

| ID | Severity | One line |
|---|---|---|
| BR-F02 | Medium | Natural HPAI does not itself order a standstill/control zone/depopulation |
| BR-F04 | Medium | Finished batches keep consuming feed/water with no sale-ready flag or holding-cost notice |
| BR-F05 | Medium | Batch `birdCount` not reconciled with herd `head` after mortality |
| BR-F01 | Low | Planning-prose ration phase drift (0-14/14-28/28-63 vs authoritative 21/42) |
| BR-F03 | Low | Withdrawal parity across live-auction vs processing outlets not runtime-probed |
| BR-F06 | Low | Prompt's B-F2 caveat is partially stale: natural broiler HPAI draw now exists |
| BR-F07 | Low | No poultry batch invariant prunes empty/`finish` batches |

## BR-F02 - HPAI not auto-reported (Medium)

- Where: `src/farmbench/engine/livestock-disease.ts` (draw) vs `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (requires an order).
- Fix: order the standstill when HPAI is drawn, or emit a high-severity notice with the enabling tool.
- Positive regression: HPAI drawn -> control zone, blocked sale, indemnity > 0 on depopulation.
- Negative regression: no HPAI -> no order.

## BR-F04 - Finished batch keeps costs (Medium)

- Where: `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (finish transition), `#poultryNextActions`.
- Fix: persist a `readyToSell` flag on the batch and include a sell/process hint; add a holding-cost notice.
- Positive regression: day 64 next-actions includes the sale hint.
- Negative regression: rearing batch shows none.

## BR-F05 - Batch counts stale (Medium)

- Where: `src/farmbench/engine/livestock-tick.ts` mortality vs `src/farmbench/engine/poultry.ts#layerProductionFactor`; no rule in `src/farmbench/engine/state/invariants-livestock.ts`.
- Fix: decrement on losses; add `sum(batch.birdCount) <= herd.head`.
- Positive regression: 5% loss -> batch count follows.
- Negative regression: placement increments once.

## BR-F01 - Phase prose drift (Low)

- Where: planning prose in `lat.md/` vs `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` (21/42 authoritative).
- Fix: correct the prose; keep the engine boundary.
- Positive regression: `broilerPhaseForAge(22) === 'grower'`.
- Negative regression: finisher-only feed at day 10 is incomplete.

## BR-F03 - Outlet parity (Low)

- Where: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` vs processing pickup path.
- Fix: none found at source; add a parity test if a divergence appears.
- Positive regression: withdrawal blocks both outlets.
- Negative regression: clean lot sells at both.

## BR-F06 - Stale B-F2 caveat (Low)

- Where: prompt closing note vs `src/farmbench/engine/livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK`.
- Fix: update the prompt/comment.

## BR-F07 - Empty batch rows (Low)

- Where: `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`.
- Fix: prune batches with `birdCount === 0` and phase `finish` after a retention window, or add an invariant.
- Positive regression: depopulated flock leaves no saleable batch row.
- Negative regression: incubating rows are kept.
