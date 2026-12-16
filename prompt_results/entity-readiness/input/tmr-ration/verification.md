# Verification - tmr-ration

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-10-tmr-ration.md` in full.
- Source anchors: `catalog/data/products/feed.json`,
  `engine/livestock-ration.ts` (`SPECIES_RATIONS`, `TMR_COMPONENTS`,
  `evaluateRation`, `rationSwitchPenalty`), `engine/livestock-growth.ts#dailyGainCeilingKg`,
  `engine/dairy-operations.ts#deriveMilkComponents`, `engine/scoring.ts#computeNav`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; ration evaluation is source-live; the switch
penalty and completeness scoring are open.
