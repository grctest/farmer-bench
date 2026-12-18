# Stage 2 — Domain activation

**Question (prompt §3.2, §4):** activate each real optional domain through its
concrete tools and confirm it appears in `activeDomains` and in observations.

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/active-domains.ts#activeDomains` (:11–35) is the single
state-presence derivation and every one of the eight real domains has a
concrete registered tool that writes the seam it reads:

| Domain | Activation predicate (`active-domains.ts`) | Concrete tool that writes the seam |
|---|---|---|
| farm | always (`['farm']`, :12) | opening state (`src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState`) |
| livestock | `state.livestock.length > 0` (:13–15) | `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:106`) |
| apiary + bees | `state.apiary.length > 0` (:16–18) | `manage_bees action=establish` (`src/farmbench/tools/livestock/apiary.ts:46`) |
| machinery | `state.machinery.machines.length > 0` (:19–21) | `buy_machine` (`src/farmbench/tools/registry/machinery.ts:831`) |
| storage | `state.structures.length > 0` (:22–24) | `build_structure` (`src/farmbench/tools/registry/structures.ts:360`) |
| manure | `compliance.manureManagementPlan.initialFiledAt !== undefined` (:25–30) | MMP filing in `src/farmbench/tools/registry/compliance.ts` (:93, :220–230 stamps `initialFiledAt`) |
| aquaculture | `extendedSystems.aquaculture.ponds.length > 0` (:31–33) | `build_fish_pond` (`src/farmbench/tools/registry/crop-animal-expansion.ts:474`, effect `src/farmbench/engine/animal-enterprises.ts#buildFishPond` :1098) |

- Live caller chain for the derived set:
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` imports `activeDomains`
  (:15) and publishes `activeDomains: activeDomains(session.run.state)` in the
  session context (:1266–1274); `src/farmbench/tools/registry.ts#availableToolsForState`
  uses `hasDomain` for `tool.prerequisite` (:1067) and restricts
  `LIVESTOCK_ONLY_TOOLS` (:1074).
- Observation publication chain: `active-domains.ts#activeDomains` →
  `src/farmbench/engine/observe.ts#buildObservation` (`domains:` :4367) →
  `get_observation` tool (`tools/registry/observe.ts:338`) → provider prompt
  (`providers/prompt.ts#render`, :627/:670).
- Commit boundary: `src/farmbench/engine/facade.ts` calls
  `assertDomainCapabilities(state)` at :220 (`createRun`), :280, :334 and :384,
  so a mutation crossing a facade boundary re-derives the active set before it
  is finalized.

## What is broken or missing

- **Activation is presence, not productivity.** A filed MMP with no storage, or
  a pond with no fingerlings, is "active" and gets all the coverage the engine
  affords. `activeDomains` reports no count or operational readiness; the agent
  must infer productivity from other observations. This is by design in
  `lat.md/state-model.md#Active domains`, but it means a domain can be green in
  `Observation.domains` while its opportunity/night effect is a no-op.
- **The capability guard cannot fail** (finding **F4** in this audit):
  `assertDomainCapabilities` derives both `enabled` and `present` from the same
  state predicate, so `enabled && !present` is unreachable. The facade checks
  therefore do not add coverage conditional on activation beyond what
  `activeDomains` already computes.
- No domain-conditional count is published: `enterpriseCapabilityReport`
  (active-domains.ts:123–152) publishes `active`/`present`/`note` but the agent
  surface only has the flat `domains` array and `capabilities` rows. See F4.

## Fix pointers

- Publish per-domain evidence counts (head, colonies, machines, structures,
  ponds, MMP filing day) next to `Observation.domains`, so "active" can be read
  as "operational".
- Replace the tautological capability guard with an independent seam check
  (F4).
