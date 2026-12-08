# Findings and fixes: activated-domain invariants farmer

Ranked. No dispatcher probe was run.

## 10-F1 (Medium -> Low): night automations are not domain-conditional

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
- Corrected scope (source-verified): the observation is true, but the implied defect is not. Domain-specific Night advances are owned by the domain systems, not this seam: manure storage runs in `engine/finance-system.ts:197-198`, aquaculture in `engine/systems.ts:124`, forage, predation and species chores in `engine/labor-system.ts:502,505,514`, and the apiary system is registered at `engine/systems.ts:16`. `runNightAutomations` is the player automation-rule/asset seam by design, so the absence of an `activeDomains` branch does not leave an active domain without a Night effect. Severity Medium -> Low.
- Fix assessment: **Wrong target.** Adding hooks that call the same night advances would double-apply them. If the goal is agent visibility, surface the existing per-domain Night summaries from their owning systems instead of adding a second call site.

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
- Re-verified: `active-domains.ts:11-35,49-107` (source-verified); the map still has no `farm` or `bees` row, and `assertDomainCapabilities` is live from `engine/facade.ts:220,280,338` as well as the observation. The map also carries a non-domain `extendedSystems` row, which is harmless.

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
- Re-verified: `profit-opportunities.ts:22-413,415-479,481-500` (source-verified). The catalog still has no manure id, and `assertOpportunityAvailabilityCoverage()` still makes an entry and its availability case inseparable.

## NEW-01 (Low) Manure storage does not activate the manure domain

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/active-domains.ts#activeDomains` (25-30); `domainCapabilityMap` (79-86).
- Why: the manure domain is reported only when an MMP has been filed (`compliance.manureManagementPlan.initialFiledAt`). A farm can own manure storage facilities, haul manure and cure compost below the MMP threshold (`extendedSystems.manureStorage`) while `activeDomains` omits `manure` and the capability row says `enabled: false`. The agent therefore cannot see a real, operating domain, and any future domain-conditional validation or automation would skip it.
- Fix: treat `state.extendedSystems?.manureStorage !== undefined` (or a non-empty facility/haul set) as evidence of the manure domain in both `activeDomains` and `domainCapabilityMap`, keeping the MMP as an additional note rather than the only trigger.
- Regression: positive — building a manure storage facility reports the `manure` domain without an MMP. Negative — a farm with neither storage nor an MMP still reports no manure domain.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| 10-F1 | Corrected (Medium -> Low; scope and fix corrected) |
| 10-F2 | Confirmed |
| 10-F3 | Confirmed |
| NEW-01 | New |

Totals: 2 confirmed, 1 corrected, 0 invalidated, 1 new. All evidence is `source-verified`; runtime was not re-probed. Overall verdict: Partially functional, now resting only on Low-severity coverage gaps.
