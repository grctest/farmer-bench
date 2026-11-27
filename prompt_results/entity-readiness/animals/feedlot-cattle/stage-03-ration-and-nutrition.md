# Stage 3 — Ration and nutrition (good and bad)

**Stage verdict: Partially functional.** `cattle-grain` + `hay` is the live required pair, silage is a live substitute, 40 L water/day reaches the sufficiency math, and ration gaps/switch shock cut gain. The advertised grass-only **grade** penalty is not implemented (gain-only).

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `SPECIES_RATIONS.feedlot.required = ['cattle-grain','hay']`, substitutes `['silage']` | source-verified | `src/farmbench/engine/livestock-ration.ts:73-77` | — |
| Catalog `feedlot.feed` lists `layer-ration`, `hay`, `silage` (not cattle-grain) | source-verified | `animals.json` feedlot row | FL-14 (doc/catalog drift, Low) |
| `evaluateRation` scores pair/substitute/gap | source-verified | `livestock-ration.ts:179-230` (complete=1, substituteOnly=0.7, missing-only=0.45) | — |
| Completeness consumed at nightly tick | source-verified | `src/farmbench/engine/livestock-husbandry.ts:202-218` (`gainMultiplier *= completeness.outputMultiplier`) called by `advanceHerdForTick` `livestock-tick.ts:595` | — |
| `rationSwitchPenalty` live | source-verified | `livestock-husbandry.ts:232-247`; helper `livestock-ration.ts:328` | — |
| 10 kg feed / 40 L water per head/day | source-verified | `animals.json` (`daily_feed_kg_per_head:10`, `daily_water_l_per_head:40`); `livestock-tick.ts:327-332`, `:981` | — |
| Grass-only lowers carcass grade | source-verified (absence) | Grade hard-coded `'A'` at `tools/registry/animal-care.ts:927`; no grade input to `process_livestock` | FL-02 |

## Full trace

- **Public tool / exact schema.** `manage_livestock`, domain `livestock`, action `manage`, phases `M/A/E`, `available: state.livestock.length > 0` (`src/farmbench/tools/livestock/livestock.ts:12-21`); description lists `feed (components, rationId, inventoryLotId, quantityKg, bunkCmPerHead, transitionDays, moldRisk)`. Fallback keys include all of these (`input-schema-fallbacks.ts:283-292`, `:422-571`).
- **Registration / availability.** Single registration; `TOOL_REGISTRY` uniqueness `tools/registry.ts:432-441`; `availableToolsForState` `:498-517` requires prior `buy_livestock` (domain `livestock`).
- **Dispatcher path.** `invokeTool` `runner/dispatcher.ts:798` → validate `:1169` → normalize `:1387` → `manageLivestock` (`tools/livestock/registry-livestock.ts`).
- **Handler.** Feed branch `registry-livestock.ts:301-648`: resolves primary lot `:360-364`; builds `components` `:367-374`; checks feed SKU ids `:375-399`; `evaluateRation` `:400`; ration-switch/hazard `:403-430`; phase `:431-473`; debits every named lot `:474-545`; writes `feedReserveKg` (`gainCreditedKg`) and `feedReserveValueCents` `:555-603`; records care `:605`; returns `rationComplete`, `missingComponents`, `outputMultiplier`, `phaseGainFactor` `:617-641`.
- **Engine mutation.** `finalizeHerdTick` derives gain `feedConversionGainKg(feedConsumedKg/head, ratio)` capped by `cohortGrowthPotentialKg` `livestock-tick.ts:407-426`; `herdDiscipline` multiplies by ration completeness and heat `livestock-husbandry.ts:204-205`, `:410-421`; `updateLivestock` debits reserves and applies health/condition `engine/livestock.ts:175-317`.
- **Scheduler / Night caller.** `createLivestockSystem` `livestock.ts:332-682` runs in canonical order (`systems.ts:144,185`); ration discipline is night-gated (`herdDiscipline` called with `night` at `livestock-tick.ts:595-606`).
- **Persisted state + invariants.** `herd.feedReserveKg`, `feedReserveValueCents`, `feedQuality`, `feedLot` (`components`, `phase`, `lastRationChange*`, `bunkCmPerHead`); inventory lot quantities/values debited pro rata. `assertStateInvariants` checks non-negative finite reserves (`invariants.ts:910-915`) and ledger balance `:698`.
- **Observation / alert.** `get_herd_status` shows feed reserve and cover days; `buildObservation` `pendingInputs` and care-due reasons; `herdDiscipline` emits `incomplete … ration` and `abrupt ration switch still settling` notices (`livestock-husbandry.ts:208-217`, `:246`).
- **Ledger / NAV.** Feed consumption posts `feed` debit / `inventory` credit at `livestock-tick.ts:491-511`; feed-lot debits at handler time adjust inventory value only. NAV haircut on `feedReserveValueCents` (`scoring.ts:457`).
- **Exact symbols.** `SPECIES_RATIONS` `engine/livestock-ration.ts:57`; `evaluateRation` `:179`; `rationSwitchPenalty` `:328`; `feed` handler `tools/livestock/registry-livestock.ts:301`; `herdDiscipline` `engine/livestock-husbandry.ts:~160`; `advanceHerdForTick` `engine/livestock-tick.ts:536`.
- **Evidence class:** source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Schema admits all handler arguments. |
| Reachable | Pass | Requires an existing herd and backed inventory lots; rejects `UNKNOWN_PRODUCT`/`INSUFFICIENT_INVENTORY`. |
| Executed | Pass | Lots debited, reserve credited, care stamped. |
| Effective | Partial | Gain/health change from persisted `feedLot`; **grade does not** (FL-02). |
| Observable & recoverable | Pass | Completeness, missing components, hazard codes, enabling tools. |
| Settled & durable | Pass | Ledger posting on consumption; invariants next tick. |
| Repeatable & economical | Partial | Second pen can be fed; grass-only cost is growth, not grade. |
