# Stage 4 — Domain growth

**Question:** after the four purchases, do `activeDomains` and
`domainCapabilityMap` actually report the livestock, bee, machinery and land
domains/capabilities, as `lat.md/state-model.md#Active domains` promises
(`state-model.md:39-45`)?

## Source trace (file#symbol + live caller chain)

- **Derivation.** `src/farmbench/engine/active-domains.ts#activeDomains`
  (`active-domains.ts:11-35`) starts from `['farm']` and appends:
  `livestock` when `state.livestock.length > 0`;
  `apiary` **and** `bees` when `state.apiary.length > 0`;
  `machinery` when `state.machinery.machines.length > 0`;
  `storage` on structures; `manure` on a filed MMP; `aquaculture` on pond count.
  The three purchases in stage 3 write exactly the arrays these predicates read,
  so each purchase flips the corresponding domain in live state.
- **Capability rows.** `src/farmbench/engine/active-domains.ts#domainCapabilityMap`
  (`active-domains.ts:49-107`) returns rows for `livestock`, `apiary`, `machinery`,
  `storage`, `manure`, `aquaculture` and `extendedSystems`, each with `enabled`
  (from `activeDomains`) and `present` (the proving state). After the pivot, the
  livestock/apiary/machinery rows move from `enabled:false` to `enabled:true`
  with `present:true`.
- **Live callers of the derivation (so growth is observable, not a published-only
  helper):**
  - `src/farmbench/runner/dispatcher.ts#invokeToolCore` imports `activeDomains` and
    `hasDomain` (`dispatcher.ts:15`), uses `hasDomain` for prerequisite gating
    (`dispatcher.ts:1266`) and echoes `activeDomains` on a denial
    (`dispatcher.ts:1274`).
  - `src/farmbench/tools/registry.ts#availableToolsForState` uses `hasDomain`
    (`registry.ts:2,1065-1074`) to reveal livestock-only tools after the purchase.
  - `src/farmbench/engine/observe.ts#buildObservation` sets `domains:
    activeDomains(state)` and `capabilities: domainCapabilityMap(state)`
    (`observe.ts:12-14,4367-4368`).
  - `src/farmbench/engine/facade.ts#createRun/#restoreRun/#endPhase/#applyFieldZones`
    call `assertDomainCapabilities` (`facade.ts:9,220,280,334,384`), which iterates
    `domainCapabilityMap` and throws if an enabled domain lacks proving state
    (`active-domains.ts#assertDomainCapabilities:154-163`).
  - `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` iterates
    `domainCapabilityMap` for misconfigured-domain alerts (`observe-alerts.ts:26,1844`).
  - `src/farmbench/engine/active-domains.ts#enterpriseCapabilityReport`
    (`active-domains.ts:123-152`) builds a full matrix including `farm` and `bees`;
    its only live caller is the dashboard
    (`src/_elysia/app/src/sessions/observation.ts:3216`).

## What works

- Three of the four pivot legs are faithfully reflected: livestock, apiary/bees
  and machinery domains and capability rows appear in live state and in the
  agent's `Observation`.
- `assertDomainCapabilities` passes after each purchase because the `present`
  side is the very state the tool wrote — the "guard that keeps a tool from
  operating on an enterprise whose seam was never populated"
  (`state-model.md:45`) holds.
- `activeEnterpriseDomains` (`active-domains.ts:38`) is a true alias of
  `activeDomains`, so there is no second, divergent activation definition.

## What is broken or missing for an agent

- **F2 (Medium): no `land` domain.** `activeDomains` (`active-domains.ts:11-35`)
  and `domainCapabilityMap` (`active-domains.ts:49-107`) have no `land` row, yet
  `buy_land` is a first-class tool (`leases.ts:770`). `land-water.md:13` documents
  `buy_land` as an ownership path, but the domain contract in `state-model.md:45`
  never lists it. An agent cannot observe the land leg of the pivot through
  `domains`/`capabilities`.
- **F3 (Medium): `farm`/`bees` rows missing from the agent capability map.**
  `domainCapabilityMap` has no `farm` or `bees` rows; `enterpriseCapabilityReport`
  does, but is consumed only by the dashboard. The agent's `capabilities` field
  (`observe.ts:4368`) therefore under-reports the matrix even though `domains`
  includes `farm` and `bees`.
- **F8 (Low): dead alias.** `activeEnterpriseDomains` (`active-domains.ts:38`) has
  zero callers anywhere in the checkout; `state-model.md:45` says it exists for
  "older callers" that no longer exist. Per the prompt's rule, a published helper
  with no live caller is recorded as a defect.

**Fix:** F2, F3, F8 in [findings-and-fixes.md](findings-and-fixes.md).

**Evidence:** source-verified. Runtime not re-probed.
