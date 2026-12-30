# 02 — Opportunity source

**Question:** trace `visibleProfitOpportunities` to see how the candidate set is built and ordered.

**Outcome:** **Works as designed at the function level; the ordering is a static relevance sort, not a rotation mechanism.** The candidate set is the 63-entry `PROFIT_OPPORTUNITIES` catalog filtered by `opportunityAvailable` and sorted by descending relevance with catalog index as the tie-break.

## Contract (documented)

- `lat.md/tools.md#Observations` — a bounded `opportunities` list is "selected from `visibleProfitOpportunities` by descending relevance, with catalog order as the tie-break and one slot reserved for a persona-critical sell-side lever, so newly active domains rotate into view".
- `lat.md/enterprise-economics.md` (Profit opportunity discovery) — `PROFIT_OPPORTUNITIES` lists levers; `visibleProfitOpportunities` keeps the ones relevant on the current farm; `opportunityAvailabilityReport` explains availability; `get_profit_levers` exposes the report.
- `lat.md/state-model.md#Active domains` — domains are state-presence driven.

## Source trace (with live callers)

- `PROFIT_OPPORTUNITIES` — `src/farmbench/engine/profit-opportunities.ts:26` (63 entries).
- `opportunityAvailable` — `src/farmbench/engine/profit-opportunities.ts:507`; switches on the lever id and returns a boolean from state. With the default `strictAvailability` (false) several levers (`storage`, `soil_test`, `precision`, `beneficials`, `programs`, `plan`, `tax`) are always "available".
- `opportunityRelevance` — `src/farmbench/engine/profit-opportunities.ts:760`; a fixed `switch` per lever id with static weights (examples: `crop` 30, `poultry` 31, `bees` 35 when apiary exists, `postharvest_line` 25 when a line exists, `pond` 25 when ponds exist, `custom_work`/`risk_*`/`land_enterprise` 25 when their seams exist).
- `visibleProfitOpportunities` — `src/farmbench/engine/profit-opportunities.ts:1045`:
  1. map catalog entries with relevance and catalog index,
  2. `.filter(opportunityAvailable)`,
  3. `.sort((l, r) => r.relevance - l.relevance || l.index - r.index)`,
  4. validate each advertised tool name with `validateRegisteredToolReference` (drops unregistered tools), with a special-case swap for `sell_power_export`.
- Live callers:
  - `src/farmbench/engine/observe-views.ts:7968` (`visibleValidatedProfitOpportunities`) → `observe.ts:5999` → `get_observation`.
  - `src/farmbench/providers/prompt.ts:374` (direct `visibleProfitOpportunities` for prompt tool-name priority).
  - `src/farmbench/tools/registry/profit-levers.ts:42` (`get_profit_levers`).
- `assertOpportunityRelevanceCoverage` — `src/farmbench/engine/profit-opportunities.ts:1023`, executed at module load (`:1042`), enforcing a 1:1 id set with the relevance switch.
- `opportunityAvailabilityReport` — `src/farmbench/engine/profit-opportunities.ts:749`, consumed only by `fullOpportunityReport` (`src/farmbench/engine/observe.ts:1001`) and `get_profit_levers`.

## Observed evidence (`seed 1`)

- `get_profit_levers` on day 1: 42 levers visible, 63 catalog rows; ordered first by relevance, then catalog index.
- `visibleProfitOpportunities` ordering begins `poultry (31), crop (30), livestock_processing (26), herd (25), health (25), bootstrap_herd (25), buy_ppe (24), …`; `pond` and `energy` have relevance 0 until their seams exist and sit at the tail of the 42.
- After `manage_bees action=establish`, `bees` gains relevance 35 and becomes the highest-ranked non-reserved lever.
- Static coverage: all 63 ids are in the relevance switch; the module-load assertion passes (`test-verified`).

## Findings

- **What works:** the source is a single pure function; the candidate list, ordering, tool validation, and relevance coverage all behave deterministically and are exercised on the seed-1 path. Every catalog lever id has a relevance case.
- **Missing / broken:** the ordering is static state scoring. Nothing marks a lever as *newly* active, so the claimed "newly active domains rotate into view" relies entirely on the new lever's static relevance beating the existing 8-slot cutoff. Several domain activations assign only 25 (see 03/04), which loses to the already-present 25–35 levers. Also `assertOpportunityRelevanceCoverage` only proves a case exists; it does not prove a lever can enter the observation slice.
- **Evidence class:** `source-verified`, `runtime-probed (seed 1)`, `test-verified`.

## Fix pointers

- **F-01 / F-06** in [findings-and-fixes.md](findings-and-fixes.md): make "newly active" an ordering signal, or reserve an observation slot per active domain; derive relevance from a shared active-domain map.

