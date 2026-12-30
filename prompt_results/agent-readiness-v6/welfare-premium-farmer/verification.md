# Verification

Date: 2026-12-29. Scope: `prompts/scenario-prompts/50-welfare-premium-farmer.md`.
Source-first audit; runtime behaviour was **not** re-probed (no operator
authorization for a fixed-seed dispatcher probe).

## Method

1. Read the named design docs first: `lat.md/livestock-systems.md`,
   `lat.md/community-welfare.md`, `lat.md/livestock.md`,
   `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`,
   `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
   `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md`,
   `lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`.
   (`plans/` and `deferred/` were not read; `lat.md/tests/**` excluded.)
2. Traced the surface from `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
   through `providerVisibleTools` / `exportToolSchemas` /
   `availableToolsForState`, `validateToolArgs` / `normalizeToolArgKeys`
   (`runner/tool-validation.ts`, `tools/registry-types.ts`) and
   `invokeTool` (`runner/dispatcher.ts`) into each handler, engine mutation,
   Night/tick caller, observation, ledger/NAV and invariants.
3. Recorded the seed (intended `--seed 1`), ruleset (`realism_v1`), opening
   state (`scenario.ts#buildStartingState`: one field, layer herd `H-001` 60
   head, $100,000 cash, `layer-ration` 2,000 kg, `straw-bedding` 1,000 kg) and
   the 365-day / 1,460-tick horizon in every report section.
4. Counted live callers of each named helper rather than trusting design docs.

## Evidence classes

| Class | Count | Notes |
|---|---|---|
| source-verified | all claims | Derived from current files, cited with path + symbol/line |
| committed-artifact | 0 | None used to establish current status |
| runtime-probed | 0 | No probe was run (operator authorization absent) |
| historical | prior-report IDs only | Prior `welfare-premium-farmer` report was a shallow anchor check; it was replaced, not trusted |

## Anchor resolution

The symbol names called out in the prompt were each resolved against the
current tree (occurrence counts across `src/farmbench`, excluding tests):

| Symbol | Present | Live caller evidence |
|---|---|---|
| `welfareBand`, `welfarePremiumMultiplier`, `WELFARE_MINIMUM_STANDARD` | yes | `livestock-welfare.ts:64,74,21` |
| `herdWelfare`, `farmWelfare`, `farmMeetsWelfareStandard`, `transportWelfare` | yes | all called by tools/observation; `farmMeetsWelfareStandard` only certification + report |
| `CARE_TASK_SPECS`, `daysSinceFed`, `careStatus`, `careDutyCoverage`, `herdIsNeglected` | yes | `care.ts`; `husbandry_task` / `manage_workforce` / `get_welfare_report` |
| `herdDiscipline`, `dystociaAtCalving`, `dystociaRisk`, `shearingYield`, `shearReliefActive`, `applyRoutineProcedure` | yes | `livestock-tick.ts:857,1013,275`; `registry-livestock-husbandry.ts:596,823`; `routine-husbandry.ts:220` |
| `HOUSING_GUIDE_MATRIX`, `HOUSING_KINDS`, `HOUSING_FULL`, `checkHousingCapacity` | yes | `housing.ts`; `registry/housing.ts:480` |
| `AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `grazingDaysAvailable` | yes | `housing-grazing.ts`; `livestock-tick.ts:1326-1345` |
| `sellLivestockProduct`, `livestockSaleGate`, `processorDeliveryAcceptance`, `processorTransportSettlement`, `processorPickupFromSale`, `auctionSale` | yes | `registry-livestock-sales.ts:481`; `livestock-sale-gate.ts:494`; `livestock-processing.ts:529,718,1006,1160` |
| `buildObservation`, `herdDecisionProjection`, `noticeEnablingTool`, `namedDeadlines` | yes | `observe.ts:5509`; `observe-alerts.ts:780,4979,5927` |
| `postLedgerEntry`, `computeNav`, `assertStateInvariants` | yes | `ledger.ts:150`; `scoring.ts:1141`; `state/invariants.ts:256` |

Every audited prompt-named symbol occurs more than once in non-test source, so
none is a zero-caller or declaration-only anchor. Two caveats recorded in the
stage reports: `grazingDaysAvailable` is a read helper (not a settlement
authority) and `farmMeetsWelfareStandard` gates only certification.

## What was verified (by stage)

| Stage | Key checks | Result |
|---|---|---|
| 1 Orientation | `get_welfare_report`, `get_herd_status`, `manage_livestock inspect`; one score → band + flag + premium | pass (see WP-13 note) |
| 2 Care ledgers | task specs, staleness, neglect, feed inventory backing, vaccine cold-chain, roster round, per-tick/day guards | pass (WP-07) |
| 3 Housing/stocking | guide matrix, capacity, failed-barn headroom, fence, 21-day rest, density penalties in the tick | pass (WP-06) |
| 4 Husbandry | Night dystocia, immediate assist, state-derived skill, paid complications, shear relief, annual wool guard | pass (WP-08) |
| 5 Transport | every outlet's condition/hours source; shrink/mortality/violation | partial (WP-02, WP-14) |
| 6 Premium settlement | multiplier vs floor; cash vs receivable; head/inventory removal; gate parity | partial (WP-01, WP-03, WP-05) |
| 7 Profit | cost/premium structure, NAV, receivable settlement, year boundary | structural only; no runtime season |

## Not verified (blockers)

- **No fixed-seed 365-day dispatcher run** was performed, so this report makes
  no claim that a correct agent reaches terminal state, that the persona is
  profitable on seed 1, or that any dispatcher path succeeds at runtime.
- Live-model behaviour, dispatcher round budgeting, and persistence across a
  real day boundary were not exercised.
- The number of duplicated ids / partial-sale rollback under a live dispatcher
  was reasoned from source (gate-before-mutation ordering) rather than probed.

## Tools used

Read-only inspection (`cat`, `rg`, `sed`). No source, test, catalog, config or
`lat.md/` file was modified. No `bun test`, full check chain, or live model
provider was run.
