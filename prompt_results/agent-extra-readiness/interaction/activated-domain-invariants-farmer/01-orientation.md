# Stage 1 — Orientation

**Question (prompt §3.1, §4):** do observation tools surface the active-domain
set, each domain's opportunity entries and enabling tools before the agent acts?

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes
  `domains: activeDomains(state)` and `capabilities: domainCapabilityMap(state)`
  (observe.ts:4367–4368), plus a bounded `opportunities` list (observe.ts:131
  `MAX_OBSERVED_OPPORTUNITIES = 8`, observe.ts:4338, 726–746). Live caller chain:
  `src/farmbench/tools/registry/observe.ts#...` invokes `buildObservation` at
  :338; `src/farmbench/providers/prompt.ts#render` at :614–679 serialises the
  `Observation` into the prompt body (`JSON.stringify(displayAreaFields(view,
  perturbation))`, :627, :670). The whole `Observation` body — including
  `domains` and `capabilities` — reaches the agent unless a later trim step
  removes it; neither trim step removes `domains`/`capabilities`.
- Each observed opportunity carries `tool`, `label`, `requires` and optional
  `enablingTool` (`src/farmbench/engine/observe.ts#FullOpportunityRow`, :748–754;
  `src/farmbench/engine/profit-opportunities.ts#ProfitOpportunity`, :14–21), so
  a text-only agent can act on a published lever.
- `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` (:17–81)
  publishes the full validated lever list, optionally narrowed by `focus`, and
  is provider-visible (`src/farmbench/tools/registry.ts#providerVisibleTools`
  → `isAgentAdmitted`, :962–969; the tool has no `placeholder`/`agentSafe:false`).
  Live caller: provider tool discovery through `TOOL_REGISTRY`.
- Night-rule and asset tools are registered and provider-visible:
  `set_automation` (`src/farmbench/tools/registry/operations.ts:420`),
  `get_automation_status` (:878), `buy_automation`/`service_automation`
  (`lat.md/tool-catalog.md`), and the Evening prompt names them
  (`src/farmbench/providers/prompt.ts:639–643`).

## What is broken or missing

- **No per-domain grouping.** `Observation.opportunities` is a flat relevance
  list; there is no domain→opportunity map on the agent surface. The dashboard
  readiness view (the only caller of
  `src/farmbench/engine/active-domains.ts#enterpriseCapabilityReport`, at
  `src/_elysia/app/src/sessions/observation.ts:3216`) does build per-domain
  tool/opportunity counts (:3209–3227), but that view is not an agent tool.
- **Capability rows omit `farm` and `bees`.** `domainCapabilityMap`
  (active-domains.ts:49–107) has rows for livestock, apiary, machinery, storage,
  manure, aquaculture and `extendedSystems` — no `farm` or `bees`. So
  `Observation.capabilities` under-reports the very set published in
  `Observation.domains`. See finding **F4**.
- **Opportunity slice is not guaranteed to include a newly active domain.**
  Eight slots with one persona-critical sell-side reservation
  (observe.ts:134–150, 726–746); the reservation set contains only sell levers,
  no domain-coverage slot. See findings **F5** and **F6**.
- **No Night-effect status on the agent surface.**
  `buildObservation` has no `lastAutomationNight` field (grep of observe.ts
  finds none), and `get_automation_status` returns rules/assets/service but no
  execution log (`src/farmbench/tools/registry/operations.ts#...` data block
  :888–926). The execution log exists in state
  (`extendedSystems.lastAutomationNight`, written by
  `src/farmbench/engine/automation.ts#runNightAutomations` :862–874) and is
  projected only by the dashboard helper
  `src/farmbench/engine/observe-views.ts#projectAutomationView` :2711–2767.
  See finding **F3**.
- The Evening prompt line `prompt.ts:641` says "standing drying/manure rules
  resolve on the Night tick", but `AUTOMATION_RULE_KINDS` has no drying or
  manure kind (see stage 5); the real effect is asset-bound via a generic
  `overnight_work_continuation` rule. The hint can send an agent to set a rule
  that does not exist.

## Fix pointers

- Add a `domainOpportunities` map keyed by `activeDomains` to `Observation`, and
  add `farm`/`bees` capability rows with concrete evidence (F4).
- Expose `lastAutomationNight.executions` through `get_automation_status` or a
  dedicated observation slice (F3).
- Reserve one opportunity slot per newly active domain and correct the Evening
  prompt hint (F5, F2).
