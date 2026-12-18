# Opportunity-Rotation Farmer — Agentic Readiness Audit

**Prompt:** `prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md`
**Repo:** `/workspace/farmer-bench`
**Mode:** Static, read-only audit. No tests, benchmarks or season simulations were run (operator constraint: compute limited). Every finding cites a file/symbol pair with its live-caller chain; no `--seed 1` dispatcher probe was executed.
**Docs read:** every non-test `lat.md` page plus root `README.md` (per the prompt's reading scope).

## The lens

One narrow systems lens: **do opportunities rotate to newly active domains across a pivot season?** Concretely: is the opportunity feed live, observable and correct from the public tool surface over a 365-day season, or is it a fixed leading slice whose rotation is cosmetic?

## Verdict in one paragraph

The opportunity feed is real, deterministic and reachable, and it does rotate for the one case it was tested on (a newly established apiary, relevance 35, enters the eight-slot observation). But it is a **relevance-ranked fixed slice, not a rotation mechanism**. At the canonical opening the single reserved "persona-critical" slot goes to `sell_cull`, and the eight slots are filled by levers at relevance 31–23 while `sell_spot` (18), `sell_structure` (22), `storage`, `processing`, `perennial` and `value_added_line` are excluded. Many levers sit at permanently low relevance (5/6/8) and can never be observed, contradicting `lat.md/tools.md`'s "no lever is permanently starved". Several availability predicates are far weaker than their published `requires` strings, the opportunity list bypasses the observability fidelity transform, and the only full-list discovery tool (`get_profit_levers`) is not protected by the 200-name text-prompt slice.

## Findings by severity

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | — |
| High | 3 | ORF-01, ORF-02, ORF-03 |
| Medium | 10 | ORF-04 … ORF-13 |
| Low | 4 | ORF-14 … ORF-17 |

Full severity-ranked detail with exact file/symbol fixes: [`findings-and-fixes.md`](./findings-and-fixes.md).

## Document index

| Document | Stage | What it establishes |
| --- | --- | --- |
| [`01-tool-exposure.md`](./01-tool-exposure.md) | Tool exposure | `get_observation` is registered, routed and phase-open; `get_profit_levers` is registered but not protected in the text-prompt tool-name slice. |
| [`02-opportunity-source.md`](./02-opportunity-source.md) | Opportunity source | `visibleProfitOpportunities` builds and orders candidates; availability is much weaker than `requires`; relevance coverage is asserted over a parallel id set, not the switch. |
| [`03-active-domain-trigger.md`](./03-active-domain-trigger.md) | Active-domain trigger | `activeDomains` drives tool admission but is not the opportunity activation model; a pivot to aquaculture/storage/manure/machinery does not rotate a lever into view. |
| [`04-slice-selection.md`](./04-slice-selection.md) | Slice selection | The eight-slot slice is a fixed leading rank slice with one reserved slot; at opening the reserved slot goes to `sell_cull` and `sell_spot` is excluded. |
| [`05-count-reconciliation.md`](./05-count-reconciliation.md) | Count reconciliation | The documented eight matches `MAX_OBSERVED_OPPORTUNITIES`; the observation publishes no count or dropped count, and four other surfaces publish different totals. |
| [`06-action.md`](./06-action.md) | Action | Apiary/livestock pivots act through real settling tools; `sell_spot` is evening-only yet advertised in morning/afternoon/reflection, and pond/storage pivots surface no actionable lever. |
| [`07-feedback.md`](./07-feedback.md) | Feedback | Full observations recompute from the new state, but `observationDelta` omits opportunities, the prompt drops them first under pressure, and partial observability does not hide them. |
| [`08-evidence-and-settlement.md`](./08-evidence-and-settlement.md) | Evidence and settlement | No fixed-seed artifact, golden, lens or validity gate covers opportunity rotation; only an apiary unit test does. The mechanic is cosmetic beyond that case. |

## Evidence map (primary symbols)

- Source: `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`, `#opportunityAvailable`, `#opportunityRelevance`, `#visibleProfitOpportunities`, `#visibleValidatedProfitOpportunities`, `#assertOpportunityRelevanceCoverage`.
- Slice: `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES`, `#PERSONA_CRITICAL_OPPORTUNITY_IDS`, `#PERSONA_CRITICAL_OPPORTUNITY_SLOTS`, `#selectObservedOpportunities`, `#buildObservation`, `#observationDelta`.
- Live chain: `src/farmbench/engine/observe-views.ts#buildObservationTail` → `#visibleValidatedProfitOpportunities` → `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/providers/prompt.ts#visibleToolNames` calls the source directly.
- Activation: `src/farmbench/engine/active-domains.ts#activeDomains`, `#hasDomain`, `#domainCapabilityMap`.
- Boundary: `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/dispatcher.ts#invokeToolCore`.
- Perception: `src/farmbench/runner/observability.ts#applyObservability`, `src/farmbench/providers/prompt.ts#buildDayPrompt`.

## Scope and limitations

- The prompt's farmer home-life and post-death succession topics are out of scope and are not covered.
- No seeded season was executed. Where the prompt asks for a `--seed 1` probe, this audit substitutes an explicit static derivation from the predicates and sort in the cited source, as the runner brief permits.
- The "pivot season" is analysed as the set of mid-year domain activations reachable through registered tools (`buy_livestock`, `manage_bees establish`, `build_fish_pond`, `build_structure`, `buy_machine`, manure-plan filing), not as a single executed run.
