# Verification - honey bees

## Fixed evidence setup
seed `42`, ruleset `standard`, opening scenario "standard diversified farm", horizon `365` days
(730 for winter carry-over), observability `full`, livestock detail `herd`, perturbation `baseline`,
difficulty `standard`, stance `pragmatist`.

## What was verified (source-verified)
- Colony physics, mite threshold and health clamps: bees.ts:418-447; bees-mite-constants.ts:4.
- Seasonal varroa curve: apiary-quality.ts:93-104.
- Starvation/deficit, smoke taint and storage settlement: bees-winter-storage.ts:14-144.
- Honey grading and multipliers: apiary-quality.ts:128-180, 339-392.
- Grade derived from persisted hive state (not caller label): apiary-quality.ts:691-709;
  registry-livestock-sales.ts:194-206.
- Buyer standing and channel gate: apiary-quality.ts:451-549, 963-993;
  registry-livestock-sales.ts:1004.
- Pollination factor, effective hives, required hives: bees.ts:650-715, 783-797.
- Split gate and colony id high-water: apiary-gates.ts:42-124.
- Hive sale and dead-colony disposal: bees.ts:1897-2011.
- Booking fee share: registry-apiary-contracts.ts:439.

## What could not be verified
- Every `manage_bees` action branch (not exhaustively enumerated).
- 365/730-day winter-loss and parity outcomes (would need a dispatcher probe; **not re-probed**).
- Colony-to-colony mite spread: absent by inspection, not runtime-confirmed.

## Queries / commands used
- grep in `src/farmbench` for the apiary symbol list (`MITE_HEALTH_DEBIT...honeyGrade...
  sellHiveColony|disposeColony...`).
- grep for `^export function` in `apiary-quality.ts` and `bees.ts` to map symbols to lines.
- read of the cited files.
- **No bash, tests, lint/typecheck, `lat check`, provider or dispatcher probe** were run.

## Evidence-class summary
source-verified: all findings and gate claims. committed-artifact: none. runtime-probed: none.
historical: none relied on.

## Replay / year-boundary assertions
- `allocateColonyId` never reuses an id after loss (apiary-gates.ts:42-59).
- Winter deficit assessed at day 365 and nectar-season start, once (bees-winter-storage.ts:56-70).
- `winterLossAppliedYearIndex` prevents a double winter-loss charge (bees.ts:281-282).
