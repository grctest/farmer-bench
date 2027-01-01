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


---

## Implementation status

Re-checked against the current tree on 2026-12-31. The four reported defects that were still
present in `src/` at start (`F2`, `F4`, `F5`; plus verifying `F1`/`F3`/`F6` which had already been
addressed since the original probe) are now enforced in code and covered by regression tests.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 — `bees` capability row | Medium | **Implemented and verified** (already present in tree; verified) | `src/farmbench/engine/active-domains.ts#domainCapabilityMap` (bees row at lines 86-94) | Probe: post-pivot `capabilities` includes `["bees",true,true]`; `tests/unit/engine/activated-domain-coverage.test.ts` (`contract covers farm and bees…`, `inactive optional domains report present=false`) pass |
| F2 — no `land` activation domain | Low | **Implemented and verified** | `src/farmbench/engine/active-domains.ts#activeDomains` (adds `land` when a parcel's tenure is `owned`), `#domainCapabilityMap` (new `land` row, `activationTool: 'buy_land'`); `lat.md/state-model.md#Active domains`; `src/_elysia/app/tests/domain-coverage.test.ts` (`REAL_DOMAINS` includes `land`) | Probe: `buy_land {parcelId:'home_place_40'}` → `OK`, `domains` gains `land`, capability row `enabled:true, present:true`; new test `buy_land activates the land domain and its capability row` passes |
| F3 — `activeEnterpriseDomains` no caller | Low | **Implemented and verified** (already removed from tree; verified) | `src/farmbench/engine/active-domains.ts` — alias no longer exists | `rg activeEnterpriseDomains src/` → no matches; `lat check` has no dangling references |
| F4 — `record_farm_plan {}` accepts all-zero plan | Low | **Implemented and verified** | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` — `record_farm_plan` now requires `plannedRevenueCents`, `plannedExpenseCents`, `capitalIntentCents` | Probe: `record_farm_plan {}` → `VALIDATION_ERROR` (required-property issues), state unchanged; new test `a fieldless filing is rejected at the dispatcher boundary` passes |
| F5 — `MAX_FARM_PLANS` lifetime cap never prunes | Low (multi-year) | **Implemented and verified** | `src/farmbench/engine/farm-plan.ts#recordFarmPlan` + new `pruneSupersededFarmPlans`; plan ids now use the per-year max suffix | Probe: 6 years × 2 filings (12 plans) then new year → `OK` (`FARMPLAN-6-1`), archive pruned to 7 roots, `assertStateInvariants` PASS; new test `superseded amendments are pruned at the archive cap so new years can file` passes |
| F6 — `assertDomainCapabilities` tautological | Info | **Implemented and verified** (already removed from tree; verified) | `src/farmbench/engine/active-domains.ts` — no `assertDomainCapabilities`; `domainCapabilityMap` rows carry independent `present` evidence (e.g. `apiaryPopulated`, `ownedLandPopulated`) | `rg assertDomainCapabilities src/ tests/` → no matches; `capability present reflects populated seam evidence, not array presence` passes |

### Intentional behavior changes

- `activeDomains` now includes `land` once any parcel is owned (previously it never appeared).
  Leased-only openings still exclude it, so the opening observation is unchanged.
- `record_farm_plan` now requires all three money integers at the dispatcher boundary; an omitted
  money key is rejected with `VALIDATION_ERROR` instead of silently defaulting to `0`.
- `recordFarmPlan` lazily prunes superseded plans to one root per year when the archive is at
  `MAX_FARM_PLANS`, and plan id suffixes are derived from the highest existing suffix for the
  current year rather than the total plan count (collision-free after pruning).
- The `enterpriseCapabilityReport` / HTTP domain-coverage desk now surfaces a `land` row
  (inactive until a parcel is owned). `src/_elysia/app/tests/domain-coverage.test.ts` allows it.

### Pre-existing, out-of-scope failures observed

`bun test tests/unit/tools/reference-drift.test.ts` fails on unrelated committed-manifest drift
(`toolCount` 536 vs 531) and a stale `set_automation` schema key; these are outside this report's
scope and were not touched.
