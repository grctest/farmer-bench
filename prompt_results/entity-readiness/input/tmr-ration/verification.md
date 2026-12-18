# Verification — tmr-ration

## What was read

- Prompt in full: `prompts/plan-prompt/input-10-tmr-ration.md`.
- Design docs first: all non-test Markdown directly under `lat.md/` (excluded
  `lat.md/tests/**` and `lat.md/.cache/**`), with focus on
  `lat.md/livestock-systems.md#Nutrition and growth`,
  `lat.md/livestock.md#Dairy and processing`,
  `lat.md/catalog-domains.md#Products, markets, and finance`,
  `lat.md/finance.md#Ledger`, and the implementation map
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`;
  plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not
  consulted for current status.
- Prior report in this folder (README, stages, findings-and-fixes, verification)
  read **only as a historical lead** to preserve finding IDs and probe ideas.

## Current source anchors verified

- `src/farmbench/catalog/data/products/feed.json#tmr-ration` (one row; 45 c/kg;
  `supplier_id:null`; no components/species-scope fields).
- `src/farmbench/catalog/products.ts#InputProductSchema` (closed schema).
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` assemblage (`inputs.ts`,
  `livestock/livestock.ts`, `registry-livestock.ts`).
- `src/farmbench/tools/registry/inputs.ts#order_input`, `#mix_tmr`,
  `#TMR_HAY_SPEC…#TMR_MINERAL_SPEC`, `#rationLot`.
- `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`.
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` feed
  handler (l.520–1110): `evaluateRation` call, component gate, `transitionDays`,
  feed-lot stamp, ledger-linked result.
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#TMR_COMPONENTS`,
  `#evaluateRation`, `#rationSwitchPenalty`, `#RATION_TRANSITION_DAYS`,
  `#assessFeedHazard`, `#herdRationStatus`.
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (l.278–370).
- `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (l.461–703),
  `#advanceHerdForTick` (discipline call l.855, milk components l.1726).
- `src/farmbench/engine/livestock-tick-helpers.ts#dailyProductForHerd` (l.536–564).
- `src/farmbench/engine/livestock-growth.ts#dailyGainCeilingKg` (l.206),
  `#cohortGrowthPotentialKg` (l.390).
- `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` (l.1158),
  `#milkSettlementMultiplier` (l.1200).
- `src/farmbench/engine/scoring.ts#computeNav` (l.1032), herd feed reserve in the
  livestock bucket (l.777), `FORCED_LIQUIDATION_HAIRCUTS`.
- `src/farmbench/engine/observe-alerts.ts#herdRationProjection` (l.4074–4144).
- `src/farmbench/engine/state/{herd-state,foundation-seams,invariants-livestock,
  invariants-foundation}.ts` for the feed-lot/top-dress seams and invariants.
- `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`
  (l.173) and its species map (l.151–164).

## Configuration recorded

Seed `3` (fixed), ruleset `realism_v1`, canonical `standard` opening, 365-day
horizon. Declared for source reading only; **no run was executed**.

## Not done (explicit)

- No `bun test`, `npm test`, check chain, CI, or test harness of any kind.
- No fixed-seed dispatcher probe (operator authorization absent). **Runtime
  behavior was not re-probed**; all claims are source-verified or
  committed-artifact, none runtime-probed.
- No live model provider / LLM API call.
- No edits to source, tests, catalogs, config, or `lat.md/` docs; only report
  markdown files in `prompt_results/entity-readiness/input/tmr-ration/` were written.

## Result

Overall **Partially functional**. Technical support is source-live: one catalog
row, state-derived price, unique lots, a non-destructive component gate, live
gain/milk-volume response, persisted top-dress, and switch/observation seams.
Medium findings TMR-01 (caller `transitionDays` evades the switch penalty) and
TMR-06 (ration cannot change priced milk components) remain; Low findings
TMR-07/08/09/10 are evidence/authority/consistency gaps. Economic viability is
**not established** — a source-only audit proves the discount mechanics but not
runtime profitability, and committed artifacts are dated evidence only.

A source-only audit may establish a defect or an impossibility; it does **not**
claim any dispatcher path succeeds. No such success is claimed here.
