# Stage 4 — Opportunity coverage

## Question

Does `visibleProfitOpportunities` produce entries for a newly active domain and refresh them in observations, or is the slice frozen from session creation?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 24) promises a bounded `opportunities` list (documented as "up to four") whose entries carry `tool`, `label` and `requires` for the same catalog the `get_profit_levers` tool publishes. `lat.md/agent-readiness.md#V2 re-analysis` (line 15) already flags the cross-persona gap: "the four-item opportunity slice never rotates to newly active domains."

## What works

- The implementation is **not frozen**. `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526-540` recomputes relevance and availability from the current `state` on every call. Live callers all call it fresh: `src/farmbench/engine/observe.ts#buildObservation:1120`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:27`, `src/farmbench/providers/prompt.ts:171`.
- The seed-1 probe shows rotation: opening top-8 = `poultry, crop, livestock_processing, herd, health, bootstrap_herd, soil_test, precision`; after `manage_bees establish` → `bees` becomes slot 1; after `build_fish_pond` → `pond` enters slot 8 and displaces `soil_test`/`precision`. `get_profit_levers` returned the same ids in the same relevance order.
- Relevant domain levers exist and are state-conditional: `bees` (apiary active → relevance 35, line 469–470), `herd`/`health`/`dairy`/`poultry`/`wool` (herd state, lines 357–369 and 471–490), `pond` (ponds active → relevance 25, lines 495–496).

## What is broken or missing for an AI agent

- **`manure` has no opportunity entry at all.** `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:16-307`) has 47 ids; none is `manure`. With an engine-injected active manure domain, `injectedHasManureOpportunity: false` and the top-8 slice is unchanged. A manure-active farm is stored, validated and displayed in `domains` yet offers the agent no lever to act on it.
- **`machinery` and `storage` have levers that never surface.** The `storage` entry (`store_root_crop`, lines 59–64) has no `opportunityAvailable` case (falls to `default: true` at 404–406) and no relevance case (falls to `default: 0` at 520–522). `bootstrap_machine` (lines 228–233) is availability-only (`cashCents > 0` at 381–388) with default relevance 0. Probe: buying another machine and another storage structure left the top-8 slice byte-identical; both ids appear in the full `get_profit_levers` list but never in the ranked observation.
- **The 8-slot slice is zero-sum.** `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:44-45` caps the view at 8. Aquaculture activation adds `pond` but removes `soil_test` and `precision` from the agent's view; coverage of one domain hides unrelated levers. Docs say "up to four" while code uses 8 — a doc/code mismatch.
- **The advisory-only `storage`/`bootstrap_machine` levers cannot change a decision** because they are never ranked into the view the provider prompt and observation both consume.

## Fix

1. Add a `manure` lever to `PROFIT_OPPORTUNITIES` with an availability predicate tied to `manureManagementPlan.initialFiledAt` or `compliance.manureFacilities`, and a relevance bump when the manure domain is active; add the matching case to `opportunityAvailable` and `opportunityRelevance`.
2. Give `storage` and `bootstrap_machine` real availability/relevance cases (e.g. storage relevance when a structure exists and a wet lot is on hand; bootstrap_machine relevance when machinery capacity is the binding scheduler constraint) so activation changes the ranked view.
3. Export and document the cap (`MAX_OBSERVED_OPPORTUNITIES`) and align `lat.md/tools.md#Observations` with the implemented value, or make the cap a named constant shared by docs and code. Consider domain-annotating each `ProfitOpportunity` so the top-8 can guarantee one visible entry per active domain.

## Evidence citations

`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307`, `#opportunityAvailable:309-407`, `#opportunityRelevance:409-523`, `#visibleProfitOpportunities:526-540`; `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:44-45`, `#buildObservation:1120,1215-1222`; `src/farmbench/tools/registry/profit-levers.ts:27`; `src/farmbench/providers/prompt.ts:171`; `lat.md/tools.md#Observations:24`, `lat.md/agent-readiness.md:15`; probes `probe-activation.json` (`snapshots[].obsTop8`, `leverIds`) and `probe-manure-observe.json` (`injectedHasManureOpportunity`, `injectedOpportunityTop8`).
