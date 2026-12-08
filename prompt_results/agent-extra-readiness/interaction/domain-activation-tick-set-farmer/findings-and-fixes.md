# Findings and fixes

Ranked by severity. Counts: Critical 0, High 0, Medium 1, Low 4.
Evidence classes: source-verified unless stated. Runtime: not re-probed.

---

## F01-1: `assertDomainCapabilities` can never fail (Medium)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`, `#domainCapabilityMap`
- Why: `enabled` is `activeDomains(state).includes(domain)` and each `present`
  is the same predicate that pushes that domain in `activeDomains`
  (`active-domains.ts:52-96` vs `11-35`). When `enabled` is true, `present` is
  true by construction, so the throw at line 113 is unreachable. The gate cannot
  distinguish a misconfigured seam from an intentionally absent one, contrary to
  `lat.md/state-model.md#Active domains`.
- Exact fix: give each capability an independent evidence predicate (for
  example validate herd/apiary/machine records, not just array presence), or
  assert the specific seam field the domain's systems require. Keep the existing
  call sites (`facade.ts:220`, `:280`, `:338`).
- Positive regression: a state with a herd record but a malformed herd seam
  should throw `enabled domain livestock is not configured`.
- Negative regression: a legacy state with an empty livestock array must not
  throw and must keep `domains: ['farm', ...]`.
- Re-verified: `active-domains.ts:110-118` with map `:49-106`; live call sites
  `facade.ts:220`, `:280`, `:338` (source-verified) - the throw at `:112-116`
  remains unreachable because `enabled` implies `present` for every row.

---

## F01-2: `activeEnterpriseDomains` alias has no live caller (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains`
- Why: exported alias at line 38; a grep of `src/farmbench` finds only its
  definition. The docs describe it as an alias for older callers, but nothing in
  the tree uses it.
- Exact fix: delete it, or migrate the intended legacy consumer and document it.
- Positive regression: `activeEnterpriseDomains(state)` equals
  `activeDomains(state)` for a populated state.
- Negative regression: no production import remains (grep is empty).
- Re-verified: `active-domains.ts:38` is still the only occurrence in
  `src/farmbench` (source-verified).

---

## F01-3: Capability map omits `farm` and `bees` (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/active-domains.ts#domainCapabilityMap`
- Why: `activeDomains` can return `farm` and `bees` (`active-domains.ts:12`,
  `:17`), but the map has no entries for them (`:54-106`). The published
  capability report is therefore incomplete relative to the domain list.
- Exact fix: add `farm` (always enabled/present) and `bees` (present when
  colonies exist) entries, or derive the map from the active list.
- Positive regression: with a colony, the map contains both `apiary` and `bees`.
- Negative regression: with no colony, neither is enabled and no entry claims
  otherwise.
- Re-verified: map rows `active-domains.ts:54-106`; `activeDomains` returns
  `farm` (`:12`) and `bees` (`:17`) (source-verified). The map also contains an
  `extendedSystems` row (`:97-105`) that is not a member of `activeDomains`.

---

## F01-4 (Low, scope corrected): `present` is always true for livestock/apiary

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/active-domains.ts#domainCapabilityMap`
- Why: `present: Array.isArray(state.livestock)` (line 58) and the apiary
  equivalent (line 64) are true for every core state, even with zero herds or
  colonies. The note `no herd state (legacy)` is misleading because the array is
  always present.
- Scope correction: the same always-true `present` applies to `machinery`
  (`Array.isArray(state.machinery?.machines)`, line 70) and `storage`
  (`Array.isArray(state.structures)`, line 76), since both arrays are core state;
  the original finding named only livestock/apiary.
- Exact fix: use `present: state.livestock.length > 0` (and apiary equivalent)
  if the intent is enterprise presence, or rename the field to `seamPresent` and
  add a separate `configured` field.
- Positive regression: zero herds reports `present: false`.
- Negative regression: one herd reports `present: true`.

---

## F01-5: Non-livestock active domains do not gate any tool (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry.ts#availableToolsForState`,
  `src/farmbench/runner/dispatcher.ts#invokeToolCore`
- Why: only `prerequisite: 'livestock'` is declared anywhere under
  `src/farmbench/tools`. `apiary`, `bees`, `machinery`, `storage`, `manure` and
  `aquaculture` appear in `activeDomains` but never as a tool prerequisite, so
  those domains change the observation list but not tool availability.
- Exact fix: either declare the intended prerequisites on the relevant tools, or
  document explicitly that those domains are observational only.
- Positive regression: an apiary-only tool is unavailable before a colony and
  available after `manage_bees establish`.
- Negative regression: livestock-gated tools keep their current behaviour.
- Re-verified: the only `ToolDefinition.prerequisite` value in the registry is
  `livestock` (`registry-types.ts:64`, consumed at `tools/registry.ts:757-762`);
  the `milking_parlor`/`water_system`/`ration inventory lot` grep hits are
  rejection `data.prerequisite` fields, not tool gating (source-verified).

---

## Enhancement pass summary

- F01-1: Confirmed - the capability gate is still tautological (`enabled`
  implies `present` for every row).
- F01-2: Confirmed - `activeEnterpriseDomains` still has no caller.
- F01-3: Confirmed - the map still omits `farm` and `bees`.
- F01-4: Corrected (scope) - always-true `present` also covers machinery and
  storage.
- F01-5: Confirmed - no non-livestock domain gates a tool.
- Invalidated: none. New findings: none.
- Counts: confirmed 4, corrected 1, invalidated 0, new 0.
