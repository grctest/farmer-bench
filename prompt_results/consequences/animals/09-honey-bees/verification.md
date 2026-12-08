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

## Enhancement pass

Re-verified the five findings against current source. No runtime re-probe; fixed setup unchanged
(seed 42, standard, standard diversified farm, 365/730-day horizon, full observability, herd
detail, baseline perturbation, standard difficulty, pragmatist stance).

- **Re-verified (source-verified):** B1 `sellHiveColony` raw book-value exit (bees.ts:1952-2011,
  1448-1454; apiary-quality.ts:717-743); B2 two drift authorities (bees.ts:194-253;
  apiary-quality.ts:814-821; observe-views.ts:2730); B3 starvation grace gate
  (bees-winter-storage.ts:77-88; bees.ts:71); B4 siting never rejects (apiary-quality.ts:750-802);
  B5 `effectiveHives` ignores queen status (bees.ts:783-797).
- **Corrected:** B1 scope (buyer standing/withdrawal also skipped; honey lot not transferred);
  B4 herd-health leg is consumed (bees.ts:1273-1274) and applied (bees.ts:1819-1831), so that
  sub-claim is invalidated.
- **Could not verify:** winter-loss fractions and 365/730-day outcomes remain runtime-only (not
  re-probed); exhaustive coverage of every `manage_bees` action branch still not attempted.
- **Grep/read queries used:** `sellHiveColony|colonyDisposalGrade|honeyGradeFromHiveState|
  beeDriftExposureFactor|driftExposureForPlacement|WINTER_STARVATION_GRACE_TICKS|
  settleApiaryWinterAndStorage|assessHiveSiting|effectiveHives`; `herdHealthPerDay|
  colonyHealthPerDay`; `herdHazardPerTick`; reads of bees.ts:185-253, 596-839, 1200-1339,
  1420-1499, 1800-1859, 1890-2011; apiary-quality.ts:680-839; bees-winter-storage.ts:1-144;
  observe-views.ts:52, 2730; lat.md/livestock.md. Note: the grep tool ignored the path filter for
  long alternation patterns, so location claims were re-checked with single-term greps and direct
  reads.
- **Evidence-class summary:** source-verified for all enhancement claims; committed-artifact
  none; runtime-probed none; historical none relied on.
