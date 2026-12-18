# Findings and fixes

Severity-ranked results of the opportunity-rotation audit. Every finding cites a file/symbol pair and, where one exists, its live-caller chain. No tests or season simulations were run; all evidence is from source and the required `lat.md` docs.

## Severity scale

- **Critical** — the audited loop cannot run end to end, or an agent can obtain hidden truth / bypass a settlement gate on the default path.
- **High** — a documented guarantee is false on the default path, or a core surface is systematically misleading in a way that changes decisions.
- **Medium** — a conditional or partial failure, a duplicate/dead authority, or a missing test/evidence that hides one.
- **Low** — documentation, symbol hygiene or bounded polish.

## Summary

| Id | Sev | Stage | Title |
| --- | --- | --- | --- |
| ORF-01 | High | Slice selection | Rotation is a fixed relevance rank; the reserved slot protects `sell_cull`/`sell_structure`, not `sell_spot` |
| ORF-02 | High | Feedback | Opportunities and the lever tool bypass observability fidelity transforms |
| ORF-03 | High | Opportunity source | Availability predicates do not implement the published `requires` |
| ORF-04 | Medium | Action | Opportunities are phase-blind; `sell_spot` is evening-only |
| ORF-05 | Medium | Active-domain trigger | `activeDomains` is not the opportunity activation model; most pivots rotate nothing |
| ORF-06 | Medium | Opportunity source | Relevance helpers outside the source are dead and diverge from the live switch |
| ORF-07 | Medium | Opportunity source | `bootstrap_herd` relevance is inverted; bootstrap levers are evergreen |
| ORF-08 | Medium | Opportunity source | The coverage assertion cannot enforce "no lever is permanently starved" |
| ORF-09 | Medium | Count reconciliation | The observation has no opportunity count or dropped count |
| ORF-10 | Medium | Count reconciliation | The opportunity section is dropped first under prompt pressure; the opt-out is uncalled |
| ORF-11 | Medium | Tool exposure | `get_profit_levers` is not protected by the 200-name text-prompt slice |
| ORF-12 | Medium | Feedback | `observationDelta` never reports opportunity changes |
| ORF-13 | Medium | Evidence and settlement | No fixed-seed artifact, golden, lens or validity gate covers rotation |
| ORF-14 | Low | Slice selection | Cap is private and duplicated; reserve option unused; output not globally sorted |
| ORF-15 | Low | Opportunity source | `visibleValidatedProfitOpportunities` adds no validation; two entry points are used |
| ORF-16 | Low | Tool surface | `get_profit_levers` focus narrows only `levers`; `strictAvailability` is unreachable |
| ORF-17 | Low | Feedback | The dashboard `available` flag is true by construction |

---

## ORF-01 (High) — Rotation is a fixed relevance rank; the reserved slot protects the wrong critical lever

**Stage:** Slice selection.

**Where:**
- `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES` (131), `#PERSONA_CRITICAL_OPPORTUNITY_IDS` (134–147), `#PERSONA_CRITICAL_OPPORTUNITY_SLOTS` (150), `#selectObservedOpportunities` (726–746), used at `#buildObservation` (4338).
- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (1036–1061), `#opportunityRelevance` (752–945), `#opportunityAvailable` (506–734).

**Live-caller chain:** `buildObservation` (`observe.ts` 4013) → `buildObservationTail` (`observe-views.ts` 4896; lever read at 5337) → `visibleValidatedProfitOpportunities` (`profit-opportunities.ts` 1068) → `visibleProfitOpportunities` (1036) → `selectObservedOpportunities` (`observe.ts` 726).

**What is wrong:** The eight entries are `critical[0]` plus `rest[0..6]` of a static relevance sort. Nothing boosts a newly active domain, so rotation happens only if its static weight beats the seventh rest entry. The single reserved slot goes to the highest-relevance available critical lever, which at the canonical opening is `sell_cull` (23) ahead of `sell_structure` (22) and `sell_spot` (18). `sell_spot` is then excluded from the rest by `poultry` 31, `crop` 30, `livestock_processing` 26, `herd` 25, `health` 25, `bootstrap_herd` 25 and `buy_ppe` 24. Full derivation: `04-slice-selection.md`.

**Evidence:** `scenario.ts` opening (diesel/ration inventory 70–80/198–221; layer herd 223–237; structures with resale 120–174/785); relevance cases at `profit-opportunities.ts` 837–841 (`poultry` 31), 863–866 (`herd`/`health`/`bootstrap_herd` 25), 940–941 (`sell_cull` 23), 918–921 (`sell_structure` 22), 904–909 (`sell_spot` 18). The only rotation test is `tests/unit/agent-readiness-wave-h.test.ts` 63–87 (apiary only); `tests/unit/w3-observation.test.ts` 344–366 checks only the bound.

**Fix:**
1. In `selectObservedOpportunities`, choose the reserved critical only when it would not already make the top 7, or reserve one slot per family (sale/valuation/risk) with a deterministic rotation.
2. Add a newly-active boost: compare `activeDomains(state)` against the domains of the previous observation (or persist `activatedOnDay`), and place the top newly active lever first.
3. Guarantee one slot for the highest-relevance sale lever and one for the highest-relevance newly available lever.
4. Add `buildObservation` tests for a pond pivot, a storage pivot, a crop-only `sell_spot` state and the opening snapshot.

---

## ORF-02 (High) — Opportunities and the lever tool bypass observability fidelity transforms

**Stage:** Feedback.

**Where:**
- `src/farmbench/runner/observability.ts#applyObservability` (185–275); `#MISSING_RECORD_KEYS` (301–324); `#applyAgentObservability` (351–375).
- `src/farmbench/providers/prompt.ts#buildDayPrompt` applies observability at 540–543.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (63–98) applies it to tool reads.
- `src/farmbench/engine/observe.ts#buildObservation` computes opportunities from raw state at 4338.

**Live-caller chain:** provider round → `buildDayPrompt` (prompt.ts 497) → `applyObservability` (540) → rendered `Observation`; and `get_profit_levers` → dispatcher `invokeToolCore` → `observationWithSessionContext` (dispatcher-transcript.ts 63) → `applyAgentObservability`.

**What is wrong:** The transform never touches `opportunities`, and the missing-record policy does not include `opportunities`, `levers` or `opportunityReport`. At `missing` fidelity a herd/field/notice record can be dropped while a lever derived from it is still listed exactly; at `delayed` the current-day lever list is not withheld; at `noisy` it carries no noise. The prompt already reports hidden critical alerts (`prompt.ts` 544–561) but has no equivalent disclosure for hidden opportunities.

**Evidence:** `observability.ts` 242–274 returns `{...observation, fields, herds, workOrders, notices, …}` with no opportunity key; `MISSING_RECORD_KEYS` (301–324) has no opportunity key. State-derived levers that reveal hidden facts: `bees` (apiary, `profit-opportunities.ts` 837–838), `dairy` (dairy herd, 847–850), `pond` (ponds, 875–876), `sell_power_export` (meter/sites, 922–923), `sell_ecosystem_credits` (verified credits, 924–929), `sell_certified_produce` (certification, 934–935), `pollination_contract` (neighbour beekeeper + sensitive stand, 839–846), `advice_sale` (fresh delivered signal, 916–917). No test in `tests/` combines `applyObservability` with opportunities.

**Fix:** derive the visible opportunity list from the projected observation where possible, or explicitly drop/noise levers whose source records were dropped/noised and mark them `withheld`. Add the opportunity keys to the missing-record policy and a test that a `dairy` lever cannot appear at `missing` fidelity when the dairy herd record was omitted.

---

## ORF-03 (High) — Availability predicates do not implement the published `requires`

**Stage:** Opportunity source.

**Where:** `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` (506–734), notably `direct_sale` 518–519, `sell_spot` 616–617, `sell_direct_channel` 686–691, `storage` 709–710, `soil_test`/`precision`/`beneficials` 711–717, `programs` 718–722, `plan` 723–724, `tax` 725–730.

**Live-caller chain:** `buildObservation` → `buildObservationTail` (observe-views.ts 5337) → `visibleValidatedProfitOpportunities` → `visibleProfitOpportunities` → `opportunityAvailable`; and `get_profit_levers` → `profitLeversToolEntries` (profit-levers.ts 31) → same.

**What is wrong:** The `requires` string is not the predicate. The canonical opening already has four inventory lots (`scenario.ts` 198–221), so `storage`, `sell_spot`, `direct_sale` and `sell_direct_channel` are all reported available although none can act on a saleable crop lot. `pond`, `risk_*`, `tax`, `custom_*`, `protected_structure` and `perennial` are available from fields/cash alone. The `strictAvailability` option that would tighten seven of them (709–730) has no caller in `src` or `tests`.

**Evidence:** `storage.ts#store_root_crop` (2794–2803) requires a potato/sugar-beet lot; `markets-tool-sell-spot.ts#sellSpotToolEntries` (124–153) is a bushel crop outlet; `market-channels.ts#sell_direct` (463–471) is a crop/finished-good channel; `profit-opportunities.ts` `requires` text at 72–73, 325–330, 45–49, 386–390. `grep strictAvailability` finds only the declaration and two reads in `profit-opportunities.ts`.

**Fix:** Make each predicate mirror `requires` (root lot for `storage`; saleable crop or finished-good lot for the sell levers; unoccupied field for `pond`; policy/event for `risk_*`; etc.), or label the field `advisory` and publish the failed precondition. Wire `strictAvailability` (default strict) or delete it. Add a table-driven test that a lever is available only when its advertised tool accepts a canonical invocation.

---

## ORF-04 (Medium) — Opportunities are phase-blind; `sell_spot` is evening-only

**Stage:** Action.

**Where:** `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (1036–1061) receives no phase filter; `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` declares `phase: 'E'` (128–133); `src/farmbench/tools/registry.ts#availableToolsForState` (1054–1088) is the phase authority; `src/farmbench/runner/dispatcher.ts#invokeToolCore` rejects at 1178–1191.

**Live-caller chain:** `buildObservation` → `observe-views.ts` 5337 → `profit-opportunities.ts` 1036 (no phase); compare `registry.ts` 1062 `toolsForPhase(phase)` and `dispatcher.ts` 1178.

**What is wrong:** The observation list is built without consulting `clock.phase`, so it can advertise a tool the dispatcher will refuse with `PHASE_NOT_ALLOWED` in the same state. `sell_spot` is the concrete case: it is in the catalog (325–330) and in the persona-critical set (134–147), yet it is callable only in the evening; the prompt template itself says "Evening-only tools: sell_spot" (`prompt.ts` 147). In the reflection window most mutation levers are likewise uncallable while the list is still shown.

**Fix:** Pass the phase into the opportunity source and filter by `isToolAvailableInPhase`, or add `callableNow` and `declaredPhase` to `OpportunityObservation` (2183–2190). In reflection, restrict the list to read-only/clock levers. Add a four-phase test asserting every observed tool is in `availableToolsForState(state, phase)`.

---

## ORF-05 (Medium) — `activeDomains` is not the opportunity activation model; most pivots rotate nothing

**Stage:** Active-domain trigger.

**Where:** `src/farmbench/engine/active-domains.ts#activeDomains` (11–35), `#activeEnterpriseDomains` (38); `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance` local flags (756–775); `src/farmbench/engine/observe.ts#buildObservation` `domains:` (4367).

**Live-caller chain:** `activeDomains` → `registry.ts#availableToolsForState` (1067, 1074) and `dispatcher.ts#invokeToolCore` (1266, 1274) and `buildObservation` (4367). The opportunity source does not call it.

**What is wrong:** Seven domains exist; the opportunity source re-derives its own activation flags. Machinery and manure produce no lever at all; `storage` is keyed to inventory, not structures; `aquaculture`'s `pond` lever rises only to 25 and loses the tie-break to `herd`/`health`/`bootstrap_herd`; `market_rhythm` is 5 when a market seam exists without a co-op/contract/sale path. `activeEnterpriseDomains` is documented as a compatibility alias but has zero callers anywhere. Detail table in `03-active-domain-trigger.md`.

**Fix:** Use one activation authority (`activeDomains` consumed by the opportunity source, or extend it to all enterprise seams), add a "newly active" rotation boost, give aquaculture its own reserved slot or higher weight, and delete or call `activeEnterpriseDomains`.

---

## ORF-06 (Medium) — Relevance helpers outside the source are dead and diverge from the live switch

**Stage:** Opportunity source.

**Where:** `src/farmbench/engine/land-enterprises.ts#landEnterpriseOpportunityRelevance` (802–814); `src/farmbench/engine/coop-system.ts#coopOpportunityRelevance` (819–821), `#diversifiedObservationBlock` (824–840), `#BASELINE_OPPORTUNITY_RELEVANCE` (726); `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance` cases `land_enterprise` (795–799) and co-op/diversified (871–882).

**Live-caller chain:** `landEnterpriseOpportunityRelevance`: none in `src`; only `tests/unit/w3-land-water.test.ts` 100–114. `coopOpportunityRelevance`: only `diversifiedObservationBlock`, which itself has no caller in `src`; only `tests/unit/w4-marketing.test.ts` 333–335.

**What is wrong:** The helpers encode different relevance rules than the live switch: land enterprise returns 30 before enrollment (live: 0) and 25 after; co-op uses 25/5 and diversified 25, which the live switch re-implements with hard-coded numbers. The tests pin the dead helpers, so they give false confidence that rotation for these domains is covered.

**Fix:** Delete both helpers and their tests, or make `profit-opportunities.ts` import them. Add the ids to the unused-export baseline gate (`scripts/check-unused-exports.ts`) so orphan relevance code is rejected.

---

## ORF-07 (Medium) — `bootstrap_herd` relevance is inverted; bootstrap levers are evergreen

**Stage:** Opportunity source.

**Where:** `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance` 863–866 (`herd`/`health`/`bootstrap_herd` → `herdActive ? 25 : 0`) and 867–870 (`bootstrap_crew`/`land`/`machine` → `cash > 0 ? 8 : 0`); availability 593–600 (`cash > 0`).

**Live-caller chain:** `buildObservation` → `observe-views.ts` 5337 → `visibleProfitOpportunities` → `opportunityRelevance`.

**What is wrong:** "Buy your first herd or flock" becomes *more* relevant after a herd already exists, and on the canonical opening (layer herd) it ties real herd management and occupies a slice slot. The other bootstrap levers stay at 8 regardless of whether workers, land or machines exist.

**Fix:** Gate each bootstrap lever on the absence of its enterprise (`livestock.length === 0`, no employed worker, no owned parcel, no machine) and return 0 otherwise; add an opening-state assertion that no bootstrap lever is visible when its enterprise exists.

---

## ORF-08 (Medium) — The coverage assertion cannot enforce "no lever is permanently starved"

**Stage:** Opportunity source.

**Where:** `src/farmbench/engine/profit-opportunities.ts#assertOpportunityRelevanceCoverage` (1014–1033), `#RELEVANCE_CASE_IDS` (947–1011), `#opportunityRelevance` low cases (867–889); `src/farmbench/engine/observe.ts#selectObservedOpportunities` (726–746).

**Live-caller chain:** module load of `profit-opportunities.ts` (1033); slice selection via `buildObservation` 4338.

**What is wrong:** The assertion compares the catalog to a hand-maintained set, not to the switch. A case returning 0 forever still passes. In practice `soil_test`, `precision`, `beneficials`, `plan`, `automation`, `programs` are 6; `bootstrap_crew/land/machine` are 8; the co-op group and `market_rhythm` are 5 without a co-op seam. With eight slots already filled at 24–31 on the opening (ORF-01), these levers are never observed in a normal season. `lat.md/tools.md#Observations`' "so no lever is permanently starved" is false.

**Fix:** Replace the parallel set with a table the switch consumes (so coverage is structural), set a minimum relevance or explicit starvation policy per lever, and add a rotation invariant test over a pivot state. Update the doc to say what is actually guaranteed.

---

## ORF-09 (Medium) — The observation has no opportunity count or dropped count

**Stage:** Count reconciliation.

**Where:** `src/farmbench/engine/observe.ts#Observation.opportunities` (2682) and projection (4338–4352); compare notice counts (`noticeCount`, `noticesDropped`, `actionableNotices`) in `observe-views.ts` 6035–6038; dashboard-only counts at `src/_elysia/app/src/sessions/observation.ts` 6019–6044, 6143–6144.

**Live-caller chain:** `buildObservation` → `Observation` → prompt rendering (`prompt.ts` 670) and `get_observation` (`registry/observe.ts` 312–362).

**What is wrong:** The model cannot distinguish 8-of-8 from 8-of-63. The denominator exists only in the human dashboard projection (`opportunityCandidates`, `opportunityCatalog`), not in the engine `Observation` the model reads.

**Fix:** Add `opportunityCount`, `opportunityCatalogCount` and `opportunityDropped` beside `opportunities`, render them in the prompt, and assert `opportunities.length + dropped === count` in `w3-observation.test.ts`.

---

## ORF-10 (Medium) — The opportunity section is dropped first under prompt pressure; the opt-out is uncalled

**Stage:** Count reconciliation.

**Where:** `src/farmbench/providers/prompt.ts` trim order (701–872), opportunity step (836–846), floor path (883–900), option declaration (123), dead preservation slice (475–478).

**Live-caller chain:** `buildDayPrompt` (`prompt.ts` 497) → trim loop 874–881; no caller sets `preserveDecisionSections`.

**What is wrong:** When the rendered observation exceeds the budget, the opportunity list is emptied after activity/tool-transcript trimming, and nothing ever opts to preserve it. The agent loses the feed entirely while it keeps weather/reputation/yesterday.

**Fix:** Move the opportunity step after weather/reputation or preserve the top few levers, and set `preserveDecisionSections: true` in the provider session if the list is meant to survive. Add a budget test on a busy canonical state.

---

## ORF-11 (Medium) — `get_profit_levers` is not protected by the 200-name text-prompt slice

**Stage:** Tool exposure.

**Where:** `src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` (217), `#EXPANSION_TOOL_NAMES` (236–268), `#visibleToolNames` (321–371); `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (221–229).

**Live-caller chain:** `buildDayPrompt` → `visibleToolNames` (644) → text line `Available tools:`; registry `get_profit_levers` → `profitLeversToolEntries` (profit-levers.ts 17–82).

**What is wrong:** `get_profit_levers` is in neither priority set, and 502 registered entries have a lower order (registry count 517 per `docs/reference/tools.json`; static order count 519 entries, 502 below 151.5). The 200-name slice therefore omits the only full-list discovery tool for text-only callers, while the observation shows at most eight. `get_observation` is protected (line 226), so discovery is asymmetric.

**Fix:** Add `get_profit_levers` to `INFORMATION_DOMAIN_TOOL_NAMES` (or a dedicated discovery set), and add a text-prompt test that it survives the 200-name cut on the canonical opening.

---

## ORF-12 (Medium) — `observationDelta` never reports opportunity changes

**Stage:** Feedback.

**Where:** `src/farmbench/engine/observe.ts#observationDelta` (4723–4813); `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (97).

**Live-caller chain:** `get_observation({mode:'delta'})` → `invokeToolCore` → `observationWithSessionContext` → `observationDelta`.

**What is wrong:** The delta diffs fields, herds, work orders, alerts, notices, deadlines, postings and events; it has no opportunity section and no domain section. A lever that appears after an action is invisible in delta mode, indistinguishable from "unchanged".

**Fix:** Add id-keyed `optionalChanges('opportunities', …)`, an `opportunityCountDelta` and a `domains` diff to the delta result.

---

## ORF-13 (Medium) — No fixed-seed artifact, golden, lens or validity gate covers rotation

**Stage:** Evidence and settlement.

**Where:** `docs/reference/scripted-year-baseline.json` (no opportunity data; checked by `scripts/check-reference-year.ts#...`); `src/farmbench/runner/lifecycle-drivers.ts` 910–927 (dairy/apiary loops inspect only); `src/farmbench/validity/*` and `src/farmbench/runner/*` (no `opportunit` match); `tests/golden/canary-hashes.ts` (24-tick no-op).

**Live-caller chain:** reference-year verification → `runScriptedFarmYears` (`src/farmbench/runner/scripted.ts`); validity lenses → `runLensCounterfactual` (`src/farmbench/runner/scenario-library.ts`).

**What is wrong:** No committed artifact or gate would catch a rotation regression. The only rotation test is the apiary case, which passes because its relevance is the maximum.

**Fix:** Add a pivot driver and an opportunity trace to the scripted-year artifact, a validity counterfactual lens, and the missing unit cases (see ORF-01/02/04). Report a `opportunityRotation` ratio in season reports.

---

## ORF-14 (Low) — Cap is private and duplicated; reserve option unused; output not globally sorted

**Stage:** Slice selection.

**Where:** `src/farmbench/engine/observe.ts` 131, 726–746; `src/farmbench/providers/prompt.ts` 478; `tests/unit/w3-observation.test.ts` 348.

**Live-caller chain:** `buildObservation` 4338 (only caller).

**What is wrong:** `MAX_OBSERVED_OPPORTUNITIES` is not exported though the doc cites it; the literal 8 is duplicated in the prompt and test; `reservedCriticalSlots` has no caller; concatenating reserved criticals before the relevance-ordered rest yields a non-sorted published list (`sell_cull` 23 before `poultry` 31).

**Fix:** Export one constant and import it; remove the unused option or pass it; sort the final list or document the reserved-first order.

---

## ORF-15 (Low) — `visibleValidatedProfitOpportunities` adds no validation; two entry points are used

**Stage:** Opportunity source.

**Where:** `src/farmbench/engine/profit-opportunities.ts#visibleValidatedProfitOpportunities` (1063–1072); callers `observe-views.ts` 5337 and `profit-levers.ts` 31; `providers/prompt.ts` 360 calls `visibleProfitOpportunities` directly.

**Live-caller chain:** as listed.

**What is wrong:** The wrapper is a one-line pass-through; the tool-reference validation already happens inside `visibleProfitOpportunities` (1058–1059). Its name and doc comment ("whose advertised tool resolves to a registered, actionable tool") promise a stronger contract than it enforces, and surfaces disagree about which function to call.

**Fix:** Collapse to one function (keep the name that reflects behavior), or add real validation in the wrapper (phase + registry + state availability) and make every surface use it.

---

## ORF-16 (Low) — `get_profit_levers` focus narrows only `levers`; `strictAvailability` is unreachable

**Stage:** Tool surface.

**Where:** `src/farmbench/tools/registry/profit-levers.ts` 28–56; `src/farmbench/engine/profit-opportunities.ts` 506–509, 741–749; `src/farmbench/engine/observe.ts#fullOpportunityReport` 759–779.

**Live-caller chain:** `get_profit_levers` handler → `visibleValidatedProfitOpportunities` + `fullOpportunityReport`.

**What is wrong:** `focus` filters `levers` but `opportunityReport` stays all 63 rows; the same `focus` string is also interpreted as a crop id for `advisoryBand` (`findCropDefinition`), so `focus: 'crop'` looks up a crop named "crop". The tool description never documents `focus` at all (though the schema exposes it through `COMMON_TOOL_ARG_KEYS`). `strictAvailability` has no caller, so the report always uses the permissive predicates.

**Fix:** Apply `focus` consistently (or not at all), separate `focusLever` from `focusCrop`, document it in the tool description, and either wire strict availability or delete the option.

---

## ORF-17 (Low) — The dashboard `available` flag is true by construction

**Stage:** Feedback.

**Where:** `src/_elysia/app/src/sessions/observation.ts` 6019–6043.

**Live-caller chain:** human session turn projection → `opportunities` view.

**What is wrong:** `availableOpportunityIds` is built from the same full visible list that produced the observed slice, so every observed row has `available: true`. The field can never be false and carries no information; `rank` and `id` are the only real data.

**Fix:** Either drop `available` or set it from a genuinely independent check (e.g. per-lever tool acceptance or phase availability), and expose `candidates`/`catalog` counts per row.
