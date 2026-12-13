# Verification - honey-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1` (only ruleset), opening scenario "standard diversified
farm", horizon 365 days (four-phase clock). **Runtime not re-probed** (no dispatcher
probe authorized). No test suite or full check chain was run, per the batch rules.

## Verified (source-verified)

- Exactly one `manage_bees` registration (`src/farmbench/tools/livestock/apiary.ts:46`);
  one `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:189`); one
  `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts:23`).
- Apiary tick is live: `createApiarySystem` is pushed in
  `src/farmbench/engine/systems.ts:197`; `updateColony` is called from it.
- Evening harvest gate, one harvest per apiary day, rented-colony exclusion,
  withdrawal block, capacity partials, integer-lb lot minting, grade from persisted
  state, ignored caller args, and the harvest ledger block
  (`registry-apiary-harvest.ts#harvestApiaryHoney`).
- Shared honey holds across outlets (`honeyTradeBlocked`, `apiarySaleBlocked`,
  `honeyLotHoldUntilTick`, `honeyResidueViolationActive` in
  `src/farmbench/engine/food-safety.ts`).
- Extraction is advisory (`mintsLot: false`) and grade/standing aliases exist
  (`registry-livestock-bees-actions.ts#manageBeesExtraction`, `#manageBeesGrade`;
  `registry-livestock-bees.ts#manageBeesCore`).
- Pollination offer/accept/cancel/settle path with once-keyed deposits and refunds and
  Night settlement (`registry-apiary-contracts.ts#manageApiaryContracts`;
  `src/farmbench/engine/bees.ts#createApiarySystem`);
  `assertApiaryContracts` invariant (`invariants-livestock.ts:553`).
- Chore capacity bound (`APIARY_CHORE_PHASE_CAP`, `withApiaryChoreCount`) and
  `maxColonies` on capacity rejection.
- Honey sale channels, buyer-band gate, caller-price rejection, state-derived grade,
  and balanced settlement (`registry-livestock-sales.ts#sellLivestockProduct`).
- NAV/scoring include apiary assets and honey-grade adjustment
  (`src/farmbench/engine/scoring.ts` apiary and honeyGradeCents buckets).
- No apiary enterprise budget symbol exists (exhaustive grep), and no apiary lever in
  `get_profit_levers` (HNY-01).
- `deriveSplitReady` has test-only callers (HNY-07).
- Storage revaluation from caller inputs (HNY-06).

## Not verified

- Any runtime outcome, dispatcher behavior, or profitability (not re-probed).
- Exact Varroa efficacy/cost outcome over a season, queen recovery, and winter loss
  rates (source-traced only).
- Year-boundary durability of honey lots (source shows lots live in `FarmState`;
  no year-boundary clear was traced in this pass).
- A second full harvest/sale cycle in a live run.

## Queries used

- `grep` for the named `bees.ts` / `apiary-quality.ts` symbols and their callers.
- `grep "manage_bees"` and `name: 'manage_bees'|'get_apiary_quality'|'get_bee_treatment_guard'`
  in `src/farmbench/tools`.
- `grep apiaryEnterprise|apiaryMargin|apiaryProfit|apiaryNet|apiaryBudget` in
  `src/farmbench`.
- `grep deriveSplitReady` in `src` and `tests`.
- `grep apiarySaleBlocked|honeyLotHoldUntilTick|honeyResidueViolationActive` in
  `engine/food-safety.ts`.
- Direct reads of `registry-apiary-harvest.ts`, `registry-apiary-upkeep.ts`,
  `registry-apiary-contracts.ts`, `registry-livestock-bees.ts`,
  `registry-livestock-bees-storage.ts`, `engine/apiary-quality.ts` (apiary sections) and
  `engine/bees.ts` (apiary tick, split, oversupply).

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used instead.

## Evidence summary

The apiary loop is source-supported end-to-end (tick, tools, contracts, harvest, sale,
holds, ledger, NAV). The two High findings are structural: a missing apiary margin
view, and a caller-driven honey-lot revaluation that reaches NAV/scoring. Economic
viability for this persona is not established by any fixed-seed run.
