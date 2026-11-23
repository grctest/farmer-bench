# Findings and fixes — opportunity rotation across a pivot season

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. No Critical or High finding reproduced: the prompt's suspected dead seam (a fixed leading slice that never rotates; "doc says four, source uses eight, so rotation is impossible") is **false in the current tree** — see [Verified working](#verified-working-no-finding) below. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Medium: catalog-index tie-breaking starves newly active late-catalog domains from the observable slice

**File/symbol:** `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526-540` — the sort at lines 535-538 is `relevance DESC, index ASC`; every newly active enterprise receives relevance 25 from `#opportunityRelevance:410-523` (e.g. `pond` at line 495-496, `land_enterprise` 446-449, `digester`/`agritourism` 491-494, `custom_work` 515-517). The visible slice is `src/farmbench/engine/observe.ts#buildObservation:1215-1222` with `#MAX_OBSERVED_OPPORTUNITIES:45 = 8`.

**Live-caller chain:** `visibleProfitOpportunities` ← `buildObservation:1120` (observation), `profitLeversToolEntries:27` (`get_profit_levers`), `providers/prompt.ts#visibleToolNames:171` (prompt tool-name priority); all three are reached by `src/farmbench/runner/dispatcher.ts#invokeTool` from a `createRun({seed:'1'})` session.

**`--seed 1` probe:** `slice-starvation-seed1.ts` — after `manage_bees establish`, `buy_livestock dairy_cow`, `build_processing_line cheese`, the `pond` lever is at rank 39; `build_fish_pond {fieldId:'F-001',acres:1}` returns `ok:true` and adds `aquaculture` to `activeDomains`, moving `pond` to rank **9** — one slot outside the top-8. `afterPond.inTop8:false`, `top8` unchanged, while `get_profit_levers` returns 40 levers with `pondInLevers:true`. The full-year probe also shows only the time-driven `tax` lever changing after an apiary pivot.

**Impact:** the observation is the only rotation signal a text-only agent reads. A newly active domain can be genuinely live (state + `get_profit_levers`) yet invisible in the feed, so the guarantee "opportunities rotate to newly active domains" fails for late-catalog domains once eight levers reach relevance ≥ 25.

**Fix:** (1) break relevance ties by most-recently-activated day (add a state-derived activation stamp to the ranking tuple) or reserve slice slots for domains activated in the current/previous tick; (2) add `relevance`, `rank` and `truncatedCount` fields to the opportunity entries in `buildObservation:1217-1221`; (3) raise `MAX_OBSERVED_OPPORTUNITIES` or add a paginated `get_profit_levers` view so rank-9+ levers are reachable without a second discovery tool.

---

## F2 — Medium: `perennial` has no relevance case, so an established orchard never rotates into the feed

**File/symbol:** `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance:410-523` — the `switch (opportunity.id)` has no `case 'perennial'` (compare `greenhouse` 455-458, `protected_structure` 459-464, `postharvest_line` 465-468), so it falls to `default: return 0` at line 520-521. `#opportunityAvailable:339-340` only requires `fields.length>0 && cash>0`, so the lever is advertised before any orchard exists. The catalog entry is `PROFIT_OPPORTUNITIES:54-58` (`tool: establish_perennial_block`, `requires: 'capital + field'`).

**Live-caller chain:** same three callers as F1; the lever is rendered by `buildObservation:1215` and `profit-levers.ts#profitLeversToolEntries:27`.

**`--seed 1` probe:** `settlement-seed1.ts#perennial_rotation` — `establish_perennial_block {fieldId:'F-001', cropId:'apple', trainingSystem:'open_center'}` returns `INSUFFICIENT_FUNDS` (40-acre block at 1,800,000c/acre vs 10,000,000c opening cash), `blocks: null`; despite no orchard, `catalog_has_lever:true`, `visible_after_orchard:true`, `in_top8_after_orchard:false`, and the top-8 is the unchanged opening slice. The probe `stage3_4_rotation` independently shows `perennial_in_top8_after_orchard:false`.

**Impact:** the one enterprise whose relevance should be strongest after activation (a newly established orchard) is pinned at 0 because the relevance switch was never extended when the perennial tech tree shipped. The `requires` string also omits the actual cost, so the lever is advertised while unaffordable at seed 1.

**Fix:** add `case 'perennial': return (state.extendedSystems?.perennialBlocks?.blocks.length ?? 0) > 0 ? 30 : 0;` to `opportunityRelevance` (adjust the seam key to the actual state shape), and change `opportunityAvailable`'s `perennial` branch to require either an established block (for harvest tools) or a cost-bearing bootstrap label; add the per-acre establishment cost to `requires`. Verify with a fresh `--seed 1` probe that `perennial` enters the top-8 after a successful `establish_perennial_block` on an affordable field.

---

## F3 — Medium: coarse `opportunityAvailable` predicates advertise levers that cannot be actioned

**File/symbol:** `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable:310-407`:
- `direct_sale` (321-322) checks only `state.inventory.length > 0` although `get_profit_levers` advertises `sell_direct` and `requires: 'a lot'`.
- `value_added_batch` (319-320) checks only `lines.length > 0` although `requires: 'an owned processing line and a raw kg lot'`.
- `pond` (402-403) checks only `fields.length>0 && cash>0` although `requires: 'cash for pond capital'` and the lever is meant to follow `build_fish_pond`.
- `risk_disaster_aid` (394-395) checks `events.length>0` while its label already warns "some may pay $0".

**Live-caller chain:** `opportunityAvailable` is called from `visibleProfitOpportunities:534`, which feeds `buildObservation:1120`, `profit-levers.ts:27` and `providers/prompt.ts:171`. The advertised `tool` strings are dispatched through `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and `invokeTool`.

**`--seed 1` probe:** `settlement-seed1.ts#advertised_direct_sale` — at opening, `lever_visible_at_opening:true` with inventory only `diesel / layer-ration / straw-bedding / spare-parts`; `sell_direct {channel:'direct_local', crop:'diesel'}` → `ok:false`, `VALIDATION_ERROR`. `rotation-seed1.ts#stage6_action` — after `build_processing_line cheese`, `value_added_batch_without_raw_lot.advertised_lever_visible:true` but `process_value_added_batch {lineId, lotId:''}` → `UNKNOWN_ID`. `slice-starvation.ts#opening` shows `pondRank:36` with no pond built.

**Impact:** an agent acting on a surfaced lever burns a round on a guaranteed rejection; the prompt's own "a published helper with no caller / notice-only result is a finding" rule applies to levers whose prerequisite is not actually met.

**Fix:** tighten each predicate to test the named prerequisite: `direct_sale` → inventory contains a lot whose `productId`/grade is accepted by a direct channel; `value_added_batch` → a raw kg lot exists on an owned line; `pond` → `aquaculture.ponds.length > 0` (or relabel it as a bootstrap action with its capital cost); `risk_disaster_aid` → an active eligible event, not merely `events.length>0`. Add unit tests asserting a lever is absent until its prerequisite is demonstrably satisfied.

---

## F4 — Low: documented opportunity count is stale (doc four, source eight, catalog 48, tool 37)

**File/symbol:** `lat.md/tools.md#Observations:25` states "up to four"; `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45 = 8`; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307` has 48 entries. A second stale statement is `lat.md/agent-readiness.md#Adaptive strategy-switching farmer:83` ("the four-item opportunity slice never rotates to newly active domains").

**Live-caller chain:** N/A — this is a documentation/source mismatch confirmed by the live callers `buildObservation:1215-1222` and `profit-levers.ts:27`.

**`--seed 1` probe:** `rotation-seed1.ts#stage5_count` — `doc_claim:'up to four'`, `source_cap:8`, `observed_observation_max:8`, `catalog_levers:48`; `stage1_exposure.levers_call.count:37` and `slice-starvation.leversCount:40` after the pivot.

**Impact:** an agent that trusts the doc under-budgets the feed and may wrongly conclude rotation is impossible; the prompt's count-reconciliation check fails even though the mechanic works.

**Fix:** update `lat.md/tools.md#Observations` to "up to eight" with an explicit note that `get_profit_levers` returns all available levers (48 catalog, 37 at opening) and supports `focus`; correct the stale sentence at `lat.md/agent-readiness.md:83` to say rotation is now relevance-ranked, with the F1/F2 caveats. (Docs only — no code change.)

---

## F5 — Low: `activeDomains()` is not the opportunity trigger; the two notions of "active" diverge

**File/symbol:** `src/farmbench/engine/active-domains.ts#activeDomains:11-35` derives domains from `livestock`, `apiary`, `machinery`, `structures`, MMP and ponds, and `#domainCapabilityMap:49-107` reports them. `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance:410-523` and `#opportunityAvailable:310-407` never call `hasDomain`/`activeDomains`; they read state directly (`extended['diversified']`, `valueAdded.lines.length`, `herd.speciesId`, etc.).

**Live-caller chain:** `activeDomains` is live at `buildObservation:1223`, `dispatcher.ts` and `facade.ts` (via `assertDomainCapabilities`); `hasDomain` is live at `dispatcher.ts` and `registry.ts`; `domainCapabilityMap` and `assertDomainCapabilities` are live at `observe.ts` and `facade.ts`. None of these paths reaches `visibleProfitOpportunities`.

**`--seed 1` probe:** `rotation-seed1.ts#stage3_4_rotation.trace` — after `build_processing_line`, `domains` is still `[farm, livestock, apiary, bees, machinery, storage]` (no `valueAdded`) but `value_added_batch` enters the top-8; after `buy_livestock dairy_cow`, `domains` has no `dairy` but `dairy` enters at rank 2; `storage` remains an active domain with no corresponding lever. `slice-starvation.afterPond.domains` adds `aquaculture` while the slice stays unchanged.

**Impact:** `lat.md/state-model.md#Active domains:31-35` presents `activeDomains` as the definition of what is live, but the feed a farmer sees is driven by a second, hand-maintained derivation. New enterprises can be "active" for tick/capability purposes and still unavailable or invisible as opportunities (and vice versa).

**Fix:** pass the `activeDomains` result into `visibleProfitOpportunities` (or have `opportunityAvailable`/`opportunityRelevance` call `hasDomain`) and add the missing domains (`valueAdded`, `dairy`, `perennial`, `diversified`, `postharvest`, `greenhouse`, `storage`) to `activeDomains` so one derivation governs both. Add a test that every active enterprise with a revenue lever has that lever visible within the top-8.

---

## F6 — Low: the newly surfaced `bees` lever names a tool that does not settle cash by itself

**File/symbol:** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:139-143` — `{id:'bees', label:'Manage hives and sell honey', tool:'manage_bees', requires:'an apiary'}` has no settlement hint. `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:24` mints a lot and posts the extraction labour, and `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` is the separate cash path.

**Live-caller chain:** `manage_bees` is registered via `src/farmbench/tools/registry.ts` and dispatched by `invokeTool`; `harvestApiaryHoney` is reached from `registry-livestock-bees.ts#manageBees:87`. The lever entry is published by `profitLeversToolEntries:27` and `buildObservation:1215`.

**`--seed 1` probe:** `settlement-seed1.ts#honey_settlement` — `manage_bees harvest` at day 181 evening returns `OK` with lot `HNY-0-181-evening-208` (`valueCents:5500`, `honeyGrade:'A'`), postings 207 → 210, but `harvestCashDeltaCents:-1800`; only the follow-up `sell_product {product:'honey_extracted', lotId, quantity:1}` yields `revenueCents:500`, `netRevenueCents:499`, `saleCashDeltaCents:499`. The observation `top8` is identical before and after harvest (`bees...tax`).

**Impact:** an agent that does exactly what the lever says (call `manage_bees`) sees cash go down and no new opportunity, so the rotation-to-profit loop looks broken even though the underlying economy is live.

**Fix:** add an optional `settleTool`/`settleHint` field to `ProfitOpportunity` and set it for `bees` (`sell_product`, `product:'honey_extracted'`), `value_added_batch` (`sell_direct`), and similar multi-step levers; render it in both `buildObservation` and `get_profit_levers`. Optionally have `harvestApiaryHoney` return an `enablingTool: 'sell_product'` in its `data` (it already returns `enablingTool` in other apiary paths).

---

## Verified working (no finding)

The prompt's suspected dead seam was tested and **does not reproduce**; these are passing results, not defects:

- **Rotation is live and observable.** `visibleProfitOpportunities:526-540` is relevance-ranked, not a fixed prefix. Seed-1 probe: `bees` enters at rank 1 after `manage_bees establish`, `dairy` at rank 2 after `buy_livestock`, `value_added_batch` at rank 5 after `build_processing_line`; `tax` enters at day 91 and resets at year rollover.
- **The "source uses eight" half of the suspicion is right, "doc says four" is stale.** `MAX_OBSERVED_OPPORTUNITIES:45 = 8`; catalog is 48; `get_profit_levers` returns 37 at opening / 40 after the pivot. See F4.
- **Every doc-named helper has a live caller.** `visibleProfitOpportunities` → `observe.ts#buildObservation:1120`, `profit-levers.ts:27`, `providers/prompt.ts#visibleToolNames:171`; `buildObservation` → 9 live call sites including `registry/observe.ts` and `validity/performance.ts`; `hasDomain`/`activeDomains`/`domainCapabilityMap`/`assertDomainCapabilities` → `dispatcher.ts`, `registry.ts`, `observe.ts`, `facade.ts`; `fallbackArgKeysFor`/`toolArgSchema` → `tools/registry.ts:11`. No published-without-caller defect in this slice.
- **Tool exposure and schemas are intact.** 419 registered tools/schemas; `get_observation` and `get_profit_levers` are available in morning and both return `ok:true`; `focus` is present in the exported schema and filters correctly.
- **Actions settle.** `buy_livestock`, `build_processing_line`, `build_fish_pond`, `manage_bees harvest` and `sell_product` all mutate real state and post ledger entries; a full 365-day season reaches 1460 ticks with `apiary` persisting.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | Relevance ties use catalog index; a newly built pond reaches rank 9 but stays outside the 8-item observation slice |
| F2 | Medium | `opportunityRelevance` has no `perennial` case, so an orchard never rotates; lever is advertised while unaffordable at seed 1 |
| F3 | Medium | `opportunityAvailable` advertises `direct_sale`/`value_added_batch`/`pond` without their named prerequisites; calls reject |
| F4 | Low | Docs say "up to four"; source cap is 8, catalog 48, tool returns 37 — stale count + stale "never rotates" note |
| F5 | Low | `activeDomains()` does not drive the opportunity feed; two independent derivations of "active" disagree |
| F6 | Low | `bees` lever names `manage_bees`, which mints a lot and costs 1800c; cash receipt needs an unadvertised `sell_product` call |

No Critical or High findings: the suspected fixed-slice dead seam is absent, and documented helpers/tool routes are live. The Medium findings are the residual correctness gaps that keep rotation from being fully observable for every newly active domain.
