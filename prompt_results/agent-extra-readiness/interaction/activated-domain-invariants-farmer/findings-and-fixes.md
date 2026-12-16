# Findings and fixes - activated-domain coverage

**Verdict: READY-WITH-GAPS.** All real domains are validated and ticked at
Night, but coverage is uneven for opportunities and automation, and capability
rows are incomplete.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - `enterpriseCapabilityReport` reports "present" with no evidence

- Evidence: `src/farmbench/engine/active-domains.ts#enterpriseCapabilityReport`
  returns `present: capability === undefined ? isActive : ...`
  (active-domains.ts:139-142), so `bees`, `farm` and an active aquaculture domain
  are reported present merely because they are active; `domainCapabilityMap`
  has no aquaculture/bees/farm rows (active-domains.ts:49-107).
- Impact: the report's stated purpose - distinguishing intentionally absent state
  from misconfigured state - is defeated for those domains.
- Fix: add rows with concrete evidence, or return `present: false` with a
  "no capability seam" note; add a unit test that an active domain with no row is
  not reported present.

## Medium

### F2 - Manure domain has no profit opportunity

- Evidence: `PROFIT_OPPORTUNITIES` ids (`src/farmbench/engine/profit-opportunities.ts`)
  include `storage`, `plan`, `herd`, `pond` etc. but no manure lever.
- Impact: an active domain is absent from the opportunity feed.
- Fix: add an `apply_manure`/pollution-rider lever with a relevance case
  (coverage is enforced by `assertOpportunityRelevanceCoverage`).

### F3 - Standing automation covers only six rule kinds

- Evidence: `AUTOMATION_RULE_KINDS` (advanced-systems-state.ts:371-378) versus
  the eight-domain list; no apiary, aquaculture, manure or machinery/field rule.
- Impact: "night automations operate on each newly active domain" holds only
  for livestock/irrigation/security.
- Fix: document the scope or add real asset-bound rules with Night effects.

### F4 - Observation opportunity slice can hide a new domain's lever

- Evidence: eight-item cap with persona-critical reservation
  (observe.ts:131, 134-150, 726-746).
- Fix: rotate deterministically or publish the full list via the existing
  `get_profit_levers` tool hint on the observation.

## Low

### F5 - No per-domain coverage artifact

- Evidence: no committed probe; reference year does not activate all domains
  (`docs/reference/scripted-year-baseline.json`).
- Fix: add the coverage-table driver from stage 8.

## Verified working (not findings)

- Hub validates each domain seam and returns early when absent
  (`src/farmbench/engine/state/invariants.ts`).
- Night systems exist for livestock, apiary, aquaculture, machinery, storage
  and manure (`src/farmbench/engine/systems.ts`; `advanceManureStorageNight`).
- `assertOpportunityRelevanceCoverage` enforces a case per lever id
  (profit-opportunities.ts:1013-1033).
