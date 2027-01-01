# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run (no fixed-seed dispatcher run, no `bun test`, no check chain, no live provider).

## Audit context

- Seed: `1` (planned; probe not executed)
- Ruleset: `realism_v1`
- Opening scenario: canonical starting farm via `buildStartingState()` (`src/farmbench/engine/scenario.ts:516`)
- Opening herd: `H-001`, layer, 60 head
- Horizon: 365 days, 4 phase ticks/day

## Source symbol anchors

Occurrences counted with `rg -o -F <symbol> src/farmbench` (identifier allows substrings; see the note on aliases below).

| Anchor | File | Symbol present | Exported | Occurrences |
|---|---|---|---|---|
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | yes | yes | yes | 17 |
| `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` | yes | yes | yes | 12 |
| `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-ration.ts#evaluateRation` | yes | yes | yes | 15 |
| `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-ration.ts#sizeWater` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-ration.ts#assessBunkSpace` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | yes | yes | yes | 10 |
| `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` | yes | yes | yes | 2 (declaration + re-export; no live caller) |
| `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | yes | yes | 38 |
| `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` | yes | yes | yes | 1 (deprecated alias, no caller) |
| `src/farmbench/engine/livestock-reserves.ts#hungerTierForShare` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-reserves.ts#thirstTierForShare` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | yes | 8 |
| `src/farmbench/engine/livestock-reserves.ts#conditionDrift` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | 17 |
| `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` | yes | yes | yes | 25 |
| `src/farmbench/engine/livestock.ts#updateLivestock` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` | yes | yes | yes | 13 |
| `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS` | yes | yes | yes | 6 |
| `src/farmbench/engine/forage.ts#setForageBudget` | yes | yes | yes | 3 |
| `src/farmbench/engine/forage.ts#forageCoverDays` | yes | yes | yes | 9 |
| `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 24 |
| `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | yes | yes | yes | 4 |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | 11 |
| `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | yes | yes | yes | 4 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |

## Source files cited

All 24 files cited by the prompt exist: `calibrated-livestock`, `forage`, `ledger`, `livestock-depth`, `livestock-growth`, `livestock-health`, `livestock-husbandry`, `livestock-nutrition`, `livestock-ration`, `livestock-reserves`, `livestock-sale-gate`, `livestock-tick`, `livestock`, `observe-alerts`, `observe`, `scoring`, `state/invariants`, `storage-logistics`, `tools/livestock/livestock`, `tools/livestock/registry-livestock`, `tools/registry-work-order-forage`, `tools/registry/foundation`, `tools/registry/inputs`, `tools/registry/observe`.

## lat.md references

`lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `livestock.md`, `crops.md`, `weather.md`, `finance.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md` — all present and read.

## Key symbol-level checks (source-verified)

| Claim | Result |
|---|---|
| `feedLivestock` debit loop is integer-safe and rejects short lots before mutation | yes (`registry-livestock.ts:846-890`), RF-01 resolved |
| `allowIncompleteRation` / `allowHazard` / `rationPolicy` admitted by the public schema | **no** — not in `fallbackArgKeysFor('manage_livestock')` / `VALIDATION_ARG_KEYS`; closed schema rejects them. RF-02 |
| `evaluateRation` reaches gain | yes — via `herdDiscipline` → `gainMultiplier`/`yieldMultiplier` → `finalizeHerdTick` |
| `rationSwitchPenalty` consumed live | yes — `livestock-husbandry.ts:360-372` |
| `assessBunkSpace` consumed live | yes — `livestock-husbandry.ts:515-525` and feed handler |
| `sizeWater` consumed live | yes — `registry-livestock.ts:2498`, `livestock-husbandry.ts:482-495` |
| `feedForGainKg` live caller | none (declaration + re-export only) |
| `allocateSequentialShares` live caller | none (deprecated alias of `allocateProportionalShares`) |
| `mineralBalancingDose` / `supplementMinerals` live callers | yes — `registry-livestock-followups.ts:751-769` |
| `livestockSaleGate` at every livestock outlet | yes — 8 call sites across sell, cull, process, send_to_processing, sell_product, auction, processor delivery |
| `herdDecisionProjection` / `reserveAlerts` use species catalog need | **no** — generic 5 kg / 30 L defaults. RF-03 |
| `water_system` failure recovery pointer | **mis-targeted** — `enablingTool: 'repair_infrastructure_asset'` but `water_system` is a structure. RF-08 |
| `get_winter_ration` silageQuality admitted by schema | **no** — handler reads it, generated schema does not include it. RF-05 |
| `quantityKg` schema type vs handler integer check | schema `number`, handler `Number.isSafeInteger`. RF-09 |
| Hazard-lot factor band differentiation | both 2 and 4 clamp to 0 through `feedHazardHealthFactor`. RF-11 |

## Method

- Every anchor was read directly from the current `src/` tree; `lat.md/` docs were used to locate owners and were re-checked against source where they disagreed (e.g. prompt says `allocateSequentialShares`; source uses proportional shares; `lat.md` cites `allocateProportionalShares`).
- No `bun test`, check chain, provider call or public-dispatcher probe was executed.
- Evidence classes: `source-verified` only. No `runtime-probed` claims.

## Remediation verification (2026-12-31)

All commands were run from `/workspace/farmer-bench` with `timeout 180`.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-ration-fcr-farmer.test.ts` | **14 pass, 0 fail** — RF-02, RF-03, RF-04, RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11 regressions |
| `bun test tests/unit/agent-readiness-v6-body-condition-reserve.test.ts` | **17 pass, 0 fail** — includes the updated cold-day reserves fixture |
| `bun test tests/ration-copper-safety.test.ts` | **7 pass, 0 fail** — copper profile gating and feed-hazard catalog |
| `bun test tests/unit/agent-readiness-v6-feed-hazard-auditor-farmer.test.ts` | **11 pass, 0 fail** — opt-in schema admission and hazard lot wiring |
| `bun test tests/unit/tools/registry-wave13.test.ts` | **3 pass, 0 fail** — `get_winter_ration` schema/handler contract |
| `bunx biome check --write <touched files>` | Clean (warnings only; no errors) |
| `lat check` | No new errors from `lat.md/tool-domains.md`; the repo-wide run reports pre-existing errors (including a pre-existing broken link at `lat.md/tool-domains.md:7` and missing test-lat sections) |

### Files changed in remediation

- `src/farmbench/engine/livestock-ration.ts`
- `src/farmbench/engine/livestock-nutrition.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/livestock/livestock.ts`
- `src/farmbench/tools/registry/inputs.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry.ts`
- `lat.md/tool-domains.md`
- `tests/unit/agent-readiness-v6-ration-fcr-farmer.test.ts` (new)
- `tests/unit/agent-readiness-v6-body-condition-reserve.test.ts` (stale cold-day fixture updated)

No fixed-seed 365-day run was executed, so economic viability remains `not re-probed` rather than a runtime claim.
