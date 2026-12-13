# Findings and fixes - multi-enterprise pivot

Ranked Critical / High / Medium / Low. Every finding is source-verified by
`file:symbol` with its live-caller chain. No dispatcher probe was run in this
batch (runtime not re-probed); the fixed-seed probe design is in
`08-evidence-and-settlement.md`. Fixed setup for any future probe: `--seed 1`,
standard realism ruleset, standard farm, 365 days, pivot calls as listed there.

Counts: 0 Critical, 0 High, 2 Medium, 5 Low.

---

## MP-01 - No land domain: the land leg of the pivot is invisible to the domain projection

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/active-domains.ts:11-37` (`activeDomains`),
  `49-108` (`domainCapabilityMap`); land mutation
  `src/farmbench/tools/registry/leases.ts:940-1030`; doc
  `lat.md/state-model.md:39-45`.
- **Why:** `activeDomains` reports only farm, livestock, apiary/bees, machinery,
  storage, manure and aquaculture. `buy_land` adds parcels, fields, leases and
  ledger entries but cannot change any domain or capability, so an agent told
  to re-check domains after a pivot has no way to confirm the land leg. Live
  readers of the projection: `tools/registry.ts:967`, `974`;
  `runner/dispatcher.ts:1188`; `engine/observe.ts:3668-3669`;
  `engine/facade.ts:220`, `280`, `338`.
- **Exact fix:** add `land` to `activeDomains` (for example when
  `state.land.parcels.length > 0`, or distinguish owned from leased) and a
  matching entry to `domainCapabilityMap` with `present` from
  `Array.isArray(state.land?.parcels)`. If land is deliberately core-only,
  remove the land leg from the audit contract and document that in
  `lat.md/state-model.md`.
- **Positive regression:** after `buy_land`, the observation's `domains`
  includes `land` and `capabilities` has an enabled `land` row.
- **Negative regression:** with no land change, the domain list is byte-identical
  to today.

---

## MP-02 - `Observation.systems` is state-derived, not the live tick set

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe.ts:3120-3132`
  (`observedSystemNames`), `3670` (projection), `2901` (`systemNames` option),
  `724-726` (fingerprint); live caller `src/farmbench/tools/registry/observe.ts:315-350`
  (`get_observation`), plus `runner/play.ts:175`, `runner/delegation.ts:126`;
  real set `src/farmbench/runner/dispatcher.ts:414-447`,
  `src/farmbench/engine/systems.ts:142-231`.
- **Why:** the observation list is rebuilt from state presence, while the tick set
  is built from catalog options and always contains livestock/apiary when their
  catalogs load. Before the bee pivot the agent is told apiary is not a system
  though it runs every tick; after the pivot it is told apiary appeared though
  the tick set did not change. `competitors`/`supplyShocks` are omitted even
  when assembled. The `systemNames` override that would fix it has no caller.
- **Exact fix:** pass the session's `expectedSystems` into `buildObservation`
  at the call sites above (option already exists), or derive
  `observedSystemNames` from the same `StandardSystemOptions` the dispatcher
  passes to `createStandardSystems`.
- **Positive regression:** the observation's `systems` equals
  `session.expectedSystems` before and after the pivot.
- **Negative regression:** prompt fingerprints stay stable because the option is
  already part of the cache key (`observe.ts:724-726`).

---

## MP-03 - `bees` domain has no capability entry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/active-domains.ts:17` (`domains.push('apiary', 'bees')`)
  vs `49-108` (no `bees` row).
- **Why:** a domain is published to the agent (`observe.ts:3668-3669`) but is not
  covered by the enabled/present validation or the capability alerts
  (`observe-alerts.ts:1723`).
- **Exact fix:** add a `bees` capability row with enabled from
  `activeDomains` and present from `Array.isArray(state.apiary)` (or drop
  `bees` from `activeDomains` if `apiary` is the canonical name).
- **Positive regression:** establishing bees yields both `apiary` and `bees` rows.
- **Negative regression:** with no apiary, both rows are disabled and the
  observation is unchanged apart from the added stable row.

---

## MP-04 - `buy_land` creates a partial field in the always-on realism mode

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/leases.ts:986-1012` (new field);
  opening-field contract `src/farmbench/engine/scenario.ts:701-740`;
  invariant tolerance `src/farmbench/engine/state/invariants-advanced-systems.ts:231-330`;
  doc `lat.md/architecture.md:29-33`.
- **Why:** the bought field has no `zones`, `gridRef`, `microclimate` or
  `parcelFeatures`, while the single realism mode is documented as always
  materializing zones and grid. The invariant gate tolerates absence, so nothing
  fails, but zone-scoped tools, per-zone truth and the grid tick do not apply to
  the field until the agent defines zones. Dispatcher post-tool validation
  (`runner/dispatcher.ts:1540`) cannot catch it because it is not invalid.
- **Exact fix:** create the field through the same pipeline as opening fields
  (`buildOpeningStripZonesForField`, `attachRealismZonesToField`,
  `openingZoneSoilsForField`) or call `createFieldZones` immediately after the
  purchase; otherwise stamp `zonesPending: true` and surface it in
  `get_field_status`/`get_management_zones`.
- **Positive regression:** after `buy_land`, the new field has 1-6 zones summing
  to its acres and a `gridRef`.
- **Negative regression:** field count, acreage and ledger entries are unchanged
  from today's purchase.

---

## MP-05 - Same-year re-plan refusal carries no recovery hint

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/farm-plan.ts:51-57`;
  `src/farmbench/engine/farm-plan.ts:109-118`.
- **Why:** both "plan already filed, use amend" and "amend without a plan"
  return `PRECONDITION_FAILED` with `data: {}`. The documented recovery
  (`amend: true`, `lat.md/runner-scripts.md:81`) is not surfaced, and the agent
  cannot tell the two cases apart.
- **Exact fix:** return
  `data: { reason: 'plan already filed for this year', amend: true, enablingTool: 'record_farm_plan' }`
  and a distinct reason for amend-without-plan.
- **Positive regression:** the second non-amend call names `amend: true`.
- **Negative regression:** a first filing and a valid amendment are unchanged.

---

## MP-06 - Plan variance re-derives absolute-day arithmetic

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/farm-plan.ts:180-182`; authority
  `src/farmbench/core/calendar.ts:94-102`; doc `lat.md/simulation.md:47`.
- **Why:** a local `absoluteDay = year * 365 + day` duplicates
  `absoluteRunDay`. Values match today, but the docs pin one authority to avoid
  exactly this drift.
- **Exact fix:** `const from = absoluteRunDay(plan.yearIndex, 1); const to = absoluteRunDay(plan.yearIndex, 365);`
  (import from `../core/calendar.ts`).
- **Positive regression:** existing plan-variance tests keep the same numbers.
- **Negative regression:** an unknown plan id still returns `null`.

---

## MP-07 - Most active domains gate no tool decision

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** tool prerequisite consumers
  `src/farmbench/tools/registry.ts:967`, `974`;
  `src/farmbench/runner/dispatcher.ts:1188`; the only tool-level prerequisite
  value is `livestock` (for example `tools/livestock/livestock.ts:99`,
  `tools/registry/animal-care.ts:349`); `active-domains.ts:11-37`.
- **Why:** growing `apiary`, `bees`, `machinery`, `storage`, `manure` or
  `aquaculture` changes display and the capability assertion but no tool
  availability - the "metric that cannot change a decision" the prompt asks to
  record. Only `livestock` is consulted, and it is already active at the
  opening.
- **Exact fix:** either attach real prerequisites to enterprise tools
  (apiary/machinery/manure/aquaculture), or re-scope `activeDomains` as a
  display-only projection and update `lat.md/state-model.md:41-45` so it no
  longer claims to guard enterprise tools.
- **Positive regression:** if gated, the apiary tools disappear when the last
  colony is sold.
- **Negative regression:** with the display-only re-scope, no tool availability
  changes.

---

## Non-findings / verified sound

- All four pivot tools are registered, ungated and have real mutating handlers
  (stage 3).
- `assertSameSystemSet` is live on every tick and the expected set is
  catalog-derived, so a pivot cannot change the tick set
  (`tick.ts:94-96`, `127-141`; `dispatcher.ts:445-446`).
- The plan baseline and amendment chain persist and resolve correctly
  (`farm-plan.ts:94-157`, `204-224`; `tools/registry/farm-plan.ts`).
- Post-tool invariant validation is live (`dispatcher.ts:1530-1549`).
