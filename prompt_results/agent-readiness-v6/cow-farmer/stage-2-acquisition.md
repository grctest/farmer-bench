# Stage 2 — Acquisition

**Question:** Does `buy_livestock` for `dairy_cow`/`beef_cow_calf`/`feedlot`, feed/forage inputs, pasture assignment and housing capacity create a reachable herd with starter reserves and a real cash charge?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Canonical cattle species accepted with aliases | `src/farmbench/tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId` lines 1343–1400 | source-verified | Pass |
| Purchase age defaults (adult breeding age) and starter reserves for new herds | `buyLivestock` at line 1403; `PURCHASE_STARTER_RESERVE_DAYS = 3` and mature-age default (v4 wave 1 fix) | source-verified | Pass |
| `order_input` for feed/additives/minerals/bedding | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified | Pass |
| `manage_forage` schedule/test/budget/status and work-order activation | `src/farmbench/tools/registry-work-order-forage.ts`; `applyForageWorkOrderCompletion` (`engine/forage.ts:948`) | source-verified | Pass |
| `manage_pasture assign/status` | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Pass |
| Housing capacity enforced | `src/farmbench/engine/housing.ts#checkHousingCapacity` line 500; caps in `buyLivestock` | source-verified | Pass |
| Feedlot purchase weight basis | `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG = 380` line 45 | source-verified | Pass |

## Trace

- **Tools/actions:** `buy_livestock`, `order_input`, `manage_forage status|schedule|test|budget`, `manage_pasture assign|status`, housing build.
- **Availability:** livestock mutations hidden until `hasDomain(state, 'livestock')` (`tools/registry.ts#availableToolsForState`); `realism_v1 --livestock-detail cohort|individual` gates detail tools, while `standard` keeps whole-herd behavior (`engine/run-config.ts#resolveLivestockDetail` line 165).
- **Handler:** species canonicalization, min/cap checks, cash debit, herd record with age/reserve defaults.
- **Engine mutation:** `state.livestock` append; `forage` records for scheduled work; inventory feed/minerals.
- **Night caller:** `applyForageWorkOrderCompletion` from work-order completion; forage Night in `labor-system.ts` pass list.
- **Ledger/NAV:** purchase debit, inventory asset, herd value in NAV.

## What works

Purchases create a herd with usable starter reserves and a default mature breeding age, so an agent is not immediately blocked by an empty bunk or an unrealistic newborn-age adult. Forage and pasture are reachable and settled through real work-order completions, not notice-only tools. Feedlot purchases start at a calibrated 380 kg weight basis.

## What is broken or missing

Forage is a separate state seam from purchased feed: an agent can hold both `forage` lots and `inventory` feed, and `reserveCoverageDays` draws from the herd reserves while `forageCoverDays` reports a different cover number. Two different "feed cover" readouts can disagree. Housing caps are per-species and structure-dependent; the purchase response does not state remaining headroom explicitly.

## Fix

Publish a single `feedCoverDays` in observation that combines `reserveCoverageDays` and `forageCoverDays` with the sources, and add `housingHeadroom` to `buy_livestock` success data.

## Regression scenarios

- **Positive:** buying 20 `dairy_cow` creates one herd with 3 days of feed/water and a single cash debit; `manage_pasture assign` then sets grazing acres.
- **Negative:** a purchase above the species cap or a `realism_v1`-only detail tool used under `standard` returns a specific validation code and no state mutation.
