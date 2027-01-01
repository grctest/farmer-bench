# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe, no test suite run, and no live model provider call were
performed. The oracle is source reading; every material claim in the stage
documents is labelled `source-verified` (or inherited `historical` for prior
finding IDs).

## Method

1. Read the design docs the prompt names (livestock-systems, livestock,
   enterprise-economics, events-markets, finance, tool-domains, tool-catalog,
   tool-plumbing, state-seams, invariants, simulation, scoring) plus root
   `README.md` and `CHANGELOG.md` first.
2. Traced each stage from `TOOL_REGISTRY`
   (`src/farmbench/tools/registry.ts:882`) through `availableToolsForState`
   (`:1092`), `exportToolSchemas` (`:1208`), `normalizeToolArgKeys`
   (`registry-types.ts`), `validateToolArgs` (`runner/tool-validation.ts:252`),
   `invokeTool`/`invokeToolCore` (`runner/dispatcher.ts:961,1124`), the handler,
   the engine mutation, the Night/tick caller, the observation builder,
   ledger/NAV settlement and `assertStateInvariants`
   (`engine/state/invariants.ts:256`) / `assertLivestock`
   (`engine/state/invariants-livestock.ts:514`).
3. Grepped every named helper for callers to separate "implemented helper" from
   "live loop".
4. Recorded the opening-scenario facts from `engine/scenario.ts` (the canonical
   `standard` opening has one 60-head layer flock `H-001` and no dairy herd).
5. No seed, ruleset, opening scenario or 365-day horizon was exercised; the
   audit did not claim runtime terminal state or persona profitability.

## Evidence-class breakdown

| Class | Count / use |
|---|---|
| `source-verified` | All stage claims and findings in this pass |
| `committed-artifact` | None available for this scenario |
| `runtime-probed` | None |
| `historical` | Prior finding IDs (DC-01/DC-02 and prior Medium F2) named only |

## Resolved-item verification

| Prior item | Code check | Status |
|---|---|---|
| DC-01 first-herd lactation claim | `buyLivestock` (`registry-livestock.ts:3539`) strips `lactating`/`lactationDay` when no dairy herd exists; `dairyReplacementValuation` (`dairy-operations.ts:287`) prices from persisted state | resolved |
| DC-02 "no live caller" | `replacementTargetForHerd` called by `foundation.ts:504` and `registry-livestock-depth.ts:971` | resolved (advisory residual DC-11, Low) |
| Prior Medium F2 deadstock naming depopulate | `livestockSaleEnablingTool` (`livestock-sale-gate.ts:140`) maps `DEADSTOCK_NOT_SALEABLE` to `husbandry_task action:dispose`, a live action (`registry-livestock-followups.ts:1372`) | resolved (residual individual-scope dead-end DC-08, Low) |

## Stage evidence matrices

| Stage | Main public tools | Evidence cls | Technical status | Economic status |
|---|---|---|---|---|
| 1 Orientation | `get_herd_status`, `get_genetics`, `get_observation`, `get_processor_queue` | source-verified | pass (gaps DC-10) | n/a |
| 2 Cull signals | observation `sales.culls`, `manage_livestock action=sell`, `cull_livestock` | source-verified | partial (DC-03, DC-06) | class quote non-binding |
| 3 Replacement sourcing | `buy_livestock` | source-verified | pass (DC-09 Low) | catalog price, premium from state |
| 4 Arrival discipline | `livestockSaleGate` via all outlets | source-verified | partial (DC-05, DC-08) | gate-block returns before cash |
| 5 Cull outlets | `cull_livestock`, `manage_livestock`, `send_to_processing`, `process_livestock`, `sell_product` | source-verified | partial (DC-03, DC-04, DC-06, DC-07) | outlet price inversion |
| 6 Rate pressure | `get_herd_status.replacement`, `get_genetics` | source-verified | advice only (DC-11) | cadence left to agent |
| 7 Profit | all of the above + `postLedgerEntry`, `scoreFarmRun`, invariants | source-verified | settlement pass | source arithmetic positive, not probed |

## Gate summary

| Gate | Result |
|---|---|
| Exposed | partial — DC-04 (auction / processor_delivery unadvertised), DC-07 (cull_livestock scope schema) |
| Reachable | pass (with DC-05 standstill friction; DC-04 discoverability) |
| Executed | pass — real handlers, synchronous mutations, scheduled processing |
| Effective | partial — DC-03 outlet price inversion; class signal non-binding on cull_livestock |
| Observable | partial — DC-06 no cull quote, DC-08 scoped deadstock, DC-10 no daily milk |
| Settled / durable | pass — ledger, receivables, NAV, invariants, scoring |
| Repeatable | pass — same herd row can restock and re-cull |
| Economical | not established — no fixed-seed 365-day run executed |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 41 |
| `src/farmbench/engine/livestock-breeding.ts#cullValueCents` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` | yes | yes | yes | 16 |
| `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` | yes | yes | yes | 18 |
| `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | yes | yes | yes | 12 |
| `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` | yes | yes | yes | 11 |
| `src/farmbench/engine/dairy-operations.ts#shouldDryOff` | yes | yes | yes | 5 |
| `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | yes | yes | yes | 22 |
| `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | yes | yes | yes | 9 |
| `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-processing.ts#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | yes | yes | yes | 5 |
| `src/farmbench/engine/housing.ts#HOUSING_KINDS` | yes | yes | yes | 4 |
| `src/farmbench/engine/housing.ts#HOUSING_FULL` | yes | yes | yes | 15 |
| `src/farmbench/engine/housing.ts#checkHousingCapacity` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-genetics.ts#replacementRate` | yes | yes | yes | 28 |
| `src/farmbench/engine/livestock-genetics.ts#replacementTargetForHerd` | yes | yes | yes | 5 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/observe.ts#SalesCullObservation` | yes | yes | yes | 2 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 19 |

## Source files cited

- `src/farmbench/engine/dairy-operations.ts`
- `src/farmbench/engine/housing.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/livestock-breeding.ts`
- `src/farmbench/engine/livestock-cohorts.ts`
- `src/farmbench/engine/livestock-genetics.ts`
- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/livestock-processing.ts`
- `src/farmbench/engine/livestock-ration.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/livestock-welfare.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants-livestock.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/livestock/livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/registry/markets.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Summary

- Anchors checked: 41; missing: 0
- Runtime probes: 0; runtime success claims: 0
- Findings: 1 High, 2 Medium, 7 Low
- Overall verdict: **Partially functional** (technical support partial;
  economic result source-derived and unprobed)


---

## Post-remediation verification (2026-12-31)

Implementation changes were re-verified against the current tree with targeted
checks only (no full suite, whole-repo type check, build or golden
regeneration).

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-dairy-cull-replacement-farmer.test.ts` | PASS — 15 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-breeding-genetics.test.ts` | PASS — 16 pass, 0 fail |
| `bun test tests/unit/w2-sale-gates.test.ts` | PASS — 8 pass, 0 fail |
| `bun test tests/unit/engine/animal-care-sale-posting.test.ts` | PASS — 3 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-dairy-cow.test.ts` | 41 pass, 1 unrelated pre-existing failure (`F-10 dry-off ... negative`, dry-off gate) |
| `bun test tests/unit/tools/w1b-livestock-tool-fixes.test.ts` | 9 pass, 2 unrelated pre-existing failures (rationId schema surface / parlor capacity) |
| `bunx biome check --write <touched files>` | PASS — formatting/import organization applied, no errors |
| `bun run lat check` | ran; fails with 262 repository-wide pre-existing reference/policy errors; no errors in the edited lat sections |

### Finding verification matrix

| Finding | Status | Key regression assertion |
|---|---|---|
| DC-03 | implemented and verified | `cull_livestock.priceCentsPerHead` equals `cullQuoteForHerd × welfarePremiumMultiplier`; caller `cullClass: 'prime'` and caller price cannot raise it; prime cow keeps full listed value |
| DC-04 | implemented and verified | `exportToolSchemas` `manage_livestock` description names `auction` and `processor_delivery` |
| DC-05 | implemented and verified | `arrivalStandstill` exempts old ids and blocks the purchased id; whole-herd purchase still blocks; top-up movement records the new ids |
| DC-06 | implemented and verified | `get_observation.sales.culls[].cullLivestockPayoutCentsPerHead` equals the subsequent `cull_livestock` `payoutCents` |
| DC-07 | implemented and verified | `exportToolSchemas('cull_livestock')` declares `animalIds`/`cohortId`/`tag`; scoped cull removes exactly the named ids; unknown id changes no state |
| DC-08 | implemented and verified | Scoped deadstock from `cull_livestock` and `manage_livestock action=sell` returns `enablingTool: 'husbandry_task action:dispose'` and leaves state unchanged |
| DC-09 | implemented and verified | Stale zero-head first dairy row no longer zeroes the premium; the live row is the one topped up |
| DC-10 | implemented and verified | `get_dairy_status.milkKgPerDay` > 0 at day 60 and 0 at day 0/305; `get_herd_status` publishes the same projection |
| DC-11 | implemented and verified | `get_herd_status` and `get_genetics` descriptions mark replacement values advisory |

### Golden/reference note

`woodLactationYieldLbPerDay` now returns `0` at day 305 (the end of the 305-day
lactation) rather than a final-day positive yield. Any golden/reference artifact
that captures day-305 milk yield becomes stale and was not regenerated in this
pass.

### Final verdict

**Implemented and verified** for all in-scope findings on 2026-12-31.
