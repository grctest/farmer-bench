# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md`.

Method: `source-verified` live-caller traces plus fixed-seed (`seed: "1"`) dispatcher probes,
committed seed-1 references, and the relevant unit tests. No live model provider was invoked.
Severity is ranked for an AI agent attempting this pivot end-to-end.

## Verdict

**Pass with findings.** The pivot is live, valid and correctly re-baselined; the findings below are
observability and hardening gaps, not broken wiring.

---

## F1 — Medium — Agent capability view omits the `bees` domain after a bee pivot

**Where:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap` (line 49),
`src/farmbench/engine/observe.ts#buildObservation` (lines 6029-6030),
`src/farmbench/engine/active-domains.ts#enterpriseCapabilityReport` (line 123).

**Live caller chain:** `activeDomains` adds `apiary` and `bees` when `state.apiary.length > 0`
(`active-domains.ts:16-18`). `buildObservation` publishes `domains: activeDomains(state)` and
`capabilities: domainCapabilityMap(state)`. `domainCapabilityMap` enumerates only
livestock/apiary/machinery/storage/manure/aquaculture/extendedSystems — there is no `bees` row.
`enterpriseCapabilityReport` (which does add a `bees` row) is called only from
`src/_elysia/app/src/sessions/observation.ts:5195`, not from the agent's `get_observation`.

**Probe (seed `"1"`):** after `manage_bees {action: "establish"}` → `OK`:
`domains = ["farm","livestock","apiary","bees","machinery","storage"]` while
`capabilities` has no `bees` entry (only `apiary` flipped to enabled).

**Fix:** add a `bees` row to `domainCapabilityMap`:
```ts
{ domain: 'bees', enabled: has('bees'), present: Array.isArray(state.apiary),
  note: has('bees') ? 'colonies present' : 'no colonies (legacy)' }
```
or make `buildObservation` emit `enterpriseCapabilityReport(state)` so `domains` and
`capabilities` cannot drift.

---

## F2 — Low — `land` is not an activation domain; `buy_land` grows no domain

**Where:** `src/farmbench/engine/active-domains.ts#activeDomains` (line 11) has no land branch;
`src/farmbench/tools/registry/leases.ts#buy_land` (line 933) mutates `state.land.parcels` only.

**Live caller chain:** `buy_land` settles tenure (`leased → owned`) and retires the lease, but
`activeDomains` never reports land and `domainCapabilityMap` has no land row. This matches
`lat.md/state-model.md#Active domains`, which does not list land as an optional enterprise domain,
but contradicts the audit lens' expectation that a land pivot grows the active-domain set.

**Probe (seed `"1"`):** `buy_land {parcelId: "home_place_40"}` → `OK` (buyout, tenure `owned`);
`activeDomains(state).includes('land') === false` before and after.

**Fix:** either add an activation rule (e.g. `state.land.parcels.some(p => p.tenure === 'owned')`
→ `'land'`) plus a capability row, or state explicitly in `lat.md/state-model.md#Active domains`
that land is core state with no activation domain.

---

## F3 — Low — `activeEnterpriseDomains` is a published alias with no live caller

**Where:** `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains` (line 38).

**Live caller chain:** exported alias of `activeDomains`; no reference anywhere under `src/`
(other than its own declaration). Documented as an older-caller alias, but nothing calls it.

**Fix:** remove the alias, or migrate any external callers to `activeDomains` and keep it only if
the public API surface requires it. (This is the "published helper with no caller" defect noted
in the prompt.)

---

## F4 — Low — `record_farm_plan` accepts a fieldless all-zero plan

**Where:** `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries` (line 39);
`src/farmbench/engine/farm-plan.ts#recordFarmPlan` (line 94).

**Live caller chain:** the tool wrapper builds the input with `numberArg(input, name, 0)`, so
missing keys become `0` and no `inputSchema` marks them required. `recordFarmPlan` then validates
the zeros as valid non-negative safe integers and files `FARMPLAN-0-1` at `0/0/0`.

**Probe (seed `"1"`):** `record_farm_plan {}` → `OK`,
`{plannedRevenueCents: 0, plannedExpenseCents: 0, capitalIntentCents: 0}`; a string value is
correctly rejected with `VALIDATION_ERROR`.

**Fix:** add a required-fields `inputSchema` for the three money integers in the tool definition,
or in the handler return `VALIDATION_ERROR` when the three money keys are all absent rather than
defaulting them to zero.

---

## F5 — Low (multi-year) — `MAX_FARM_PLANS = 12` lifetime cap never prunes

**Where:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (line 94),
`src/farmbench/engine/farm-plan.ts#MAX_FARM_PLANS` (from `FOUNDATION_BOUNDS`).

**Live caller chain:** `recordFarmPlan` counts all retained plans across all years; every
amendment adds a record. Once 12 plans exist, `record_farm_plan` returns `RECORD_CAP_EXCEEDED` and
a new year cannot be filed.

**Fix:** before the cap check, drop superseded plans (keep the newest plan per year) so a long
run is not blocked by old amendments.

---

## F6 — Info — `assertDomainCapabilities` is near-tautological

**Where:** `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` (line 155),
`#domainCapabilityMap` (line 49).

**Live caller chain:** called from `facade.ts:223,283,338,388`. For each domain, `enabled` and
`present` are both derived from the same state field (e.g. `enabled = state.livestock.length > 0`
and `present = Array.isArray(state.livestock)`), so the guard cannot fail for a healthy state and
cannot catch an enterprise whose state seam exists but holds semantically empty data.

**Fix (optional hardening):** validate `present` against an independent capability contract rather
than re-deriving it from the same field. No immediate action required; `assertStateInvariants`
remains the substantive gate.

---

## Passing checks (no finding)

- `activeDomains` / `domainCapabilityMap` live callers resolve and answer correctly
  (`observe.ts:6029-6030`, `dispatcher.ts:1309-1314`, `facade.ts:223,283,338,388`).
- `assertSameSystemSet` is invoked on every live phase advance via
  `phase-advance.ts:116` → `facade.ts:344` → `tick.ts:91`; the 13-name set is unchanged by the pivot.
- `recordFarmPlan` has live callers (`tools/registry/farm-plan.ts:39`) and persists/queryable state.
- First plan + same-year amendment + supersedes + variance + status all work under seed `"1"`.
- Post-pivot state passes `assertStateInvariants` and `assertDomainCapabilities` across 4 days.
- Relevant unit tests: 18 pass / 0 fail.

