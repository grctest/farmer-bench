# Findings and fixes

## CN-D — Medium — Colostrum feeding has no cash or inventory trace
- **Owner:** `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` (line 465).
- **Evidence (source-verified):** the function only patches `herd.colostrum` (`reserveL`, `calvesFed`, `calvesMissed`, `lastFed*`). It posts no ledger entry and consumes no replacer/milk lot, while `colostrumMortalityInputs` (line 406) feeds live mortality in `src/farmbench/engine/livestock-tick.ts` (line 1290).
- **Impact:** a survival intervention is free, so the persona's cost/benefit loop is incomplete and the economics are misleading (unlimited feeding from a non-lot reserve).
- **Fix:** consume a colostrum/replacer inventory lot per litre and post the corresponding expense/cash (or milk inventory) entry inside the handler before committing; refuse when the lot is short, with `enablingTool: order_input`. If reserve is meant to be produced by the herd, add an explicit production posting rather than a free counter.
- **Positive regression:** feed 4 L with a replacer lot on hand → lot quantity falls, ledger balances, `calvesFed` rises, mortality inputs improve.
- **Negative regression:** feed with no lot → `INSUFFICIENT_INVENTORY`, state unchanged (no counter increment).

## MN-01 — Medium — Copper attribution above 100 head is capped and the group withdrawal is not persisted
- **Owner:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (line 781), `#COPPER_DOSING_PER_HEAD_CAP` (100, line 105), `#copperAttributionDisclosure`.
- **Evidence (source-verified):** only `min(head, 100)` animals are stamped; `attributionCapped`/`attributionDisclosure` publish the cap and a clamped group withdrawal but no group treatment record is written when individuals exist (`CopperPoisoningOutcome.treatment` is documented as present only without individuals). The sale gate therefore evaluates different withdrawal scope by detail tier.
- **Fix:** persist one herd-level group treatment/withdrawal record whenever `capped` is true (same 28-day horizon), and have `livestockSaleGate` treat it as a herd-wide block; keep the per-head stamps as best-effort attribution. Publish `attributionCapped` with the same code at every tier.
- **Positive regression:** 150-head sheep flock dosed with cattle mineral → 28-day herd withdrawal blocks every live/product outlet at herd, cohort and individual detail; after 28 days all clear.
- **Negative regression:** 40-head flock → per-head stamps only, no group record, no cap flag.

## Resolved / not reproduced (re-verified in current source)
- CN-A: `COLOSTRUM_WINDOW_DAYS = 2` and `resetColostrumForYear` exist.
- CN-B: `mineralStatus` derives from persisted flags and is published by `herdStatus`.
- CN-C: `assessCopperRisk` and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` are live.
- CN-E: dam-side dystocia risk is published in `get_herd_status`.
- CN-F: weaned premium feeds sale/NAV via `totalWeanedHeadPremiumCents` and lot consumption.
