# Findings and fixes: activated-domain invariants farmer

Ranked. No dispatcher probe was run.

## 10-F1 (Medium, source-verified): night automations are not domain-conditional

- File/symbol: `runNightAutomations` in `src/farmbench/engine/automation.ts:492`.
- Live-caller chain: scheduler Night branch
  (engine/scheduler/index.ts:2100-2107) -> `runNightAutomations`.
- Evidence: the function never imports or calls `activeDomains`; it runs fixed
  general passes (infrastructure, drainage, waste, maintenance, labour) and
  then only the player's `automation.rules`/assets (501-783). Active apiary,
  bees, manure and aquaculture therefore have no domain-specific effect inside
  this seam.
- Why: a domain can be stored in state, validated and offered, yet the
  standing-night automation contract does not react to it unless a matching
  asset was bought.
- Exact fix: pass the active-domain set (or `state`) into a per-domain hook
  table in `runNightAutomations`, e.g.
  `for (const domain of activeDomains(next)) nightDomainHooks[domain]?.(next, clock)`,
  with hooks for apiary/bees, manure and aquaculture that call their existing
  night advances. Keep hooks no-op when the domain is inactive.
- Positive regression: activating a fish pond yields an aquaculture night
  execution entry (`applied: true`) in `lastAutomationNight.executions`.
- Negative regression: a farm with no ponds yields no aquaculture entry and
  byte-identical state.

## 10-F2 (Low, source-verified): capability map omits `farm` and `bees`

- File/symbol: `domainCapabilityMap` in
  `src/farmbench/engine/active-domains.ts:49-107`.
- Live-caller chain: `buildObservation` (engine/observe.ts:3241) and
  `assertDomainCapabilities` (active-domains.ts:110-118).
- Evidence: `activeDomains` can return `farm` (always, line 12) and `bees`
  (with apiary, line 17), but the map has no rows for either.
- Why: `assertDomainCapabilities` can never detect a misconfigured `bees`
  domain; the observation also under-reports capabilities for an active
  domain.
- Exact fix: add `farm` and `bees` rows. For `bees`, use
  `present: Array.isArray(state.apiary)` and note that colony depth is
  validated through the apiary invariants.
- Positive regression: an apiary state yields capability rows for both
  `apiary` and `bees`.
- Negative regression: no apiary yields `bees.enabled === false`.

## 10-F3 (Low, source-verified): manure has no opportunity entry

- File/symbol: `PROFIT_OPPORTUNITIES` in
  `src/farmbench/engine/profit-opportunities.ts:22-413` and
  `AVAILABILITY_CASE_IDS` (415-479).
- Live-caller chain: `visibleProfitOpportunities` (924) -> provider prompt
  (providers/prompt.ts:355).
- Evidence: there is a `pond` entry for aquaculture (316-320) but no
  manure-specific lever, even though `manure` is a real active domain
  (active-domains.ts:25-30).
- Why: an agent activating manure management sees no actionable opportunity for
  it.
- Exact fix: add a `manure` opportunity (for example "Apply stored manure to a
  field") with its registered tool, plus a matching `opportunityAvailable`
  case and `AVAILABILITY_CASE_IDS` entry (the coverage assertion at line 500
  will enforce both).
- Positive regression: filing an MMP makes the manure opportunity visible.
- Negative regression: no MMP hides it.
