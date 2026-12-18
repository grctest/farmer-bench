# Stage 1 — Orientation

**Question:** before the pivot, does the public observation surface active
domains, capabilities, the current farm plan, and the concrete pivot tools?

**Docs consulted:** `lat.md/state-model.md#Active domains`,
`lat.md/runner-scripts.md#Whole-farm planning and budgeting`,
`lat.md/simulation.md#Phase clock`, `lat.md/public-api.md`, `lat.md/tools.md`.
The contract is that domains are state-derived (`state-model.md:41-45`), a plan is
a filed record surfaced through status (`runner-scripts.md:75-81`), and mutations
are admitted only in interactive phases M/A/E (`simulation.md:11-15`).

## Source trace (file#symbol + live caller chain)

- **Observation assembly.** `src/farmbench/runner/dispatcher.ts#invokeToolCore`
  builds `toolContext` with `systemNames: session.expectedSystems`
  (`dispatcher.ts:1537-1546`). The session's observation is built from the same
  state: `src/farmbench/engine/observe.ts#buildObservation`
  (`observe.ts:4013-4016`, called from the dispatcher/tool surface) populates
  `domains: activeDomains(state)` (`observe.ts:4367`),
  `capabilities: domainCapabilityMap(state)` (`observe.ts:4368`),
  `systems: options.systemNames ?? observedSystemNames(state)` (`observe.ts:4369`),
  and `farmPlan` from `latestFarmPlan(state)` when one is filed
  (`observe.ts:4021`, `observe.ts:4373`). The `Observation` interface declares all
  four fields at `observe.ts#Observation:2703-2712`.
- **Tool exposure.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` assembles
  `leasesToolEntries` (`registry.ts:69,177`), `farmPlanToolEntries`
  (`registry.ts:44,184`), `machineryToolEntries` (`registry.ts:71,189`),
  `livestockToolEntries` (`registry.ts:23,199`), `apiaryToolEntries`
  (`registry.ts:21,203`). `src/farmbench/runner/dispatcher.ts#availableToolsForSession`
  (`dispatcher.ts:544-547`) delegates to `src/farmbench/tools/registry.ts#availableToolsForState`
  (`registry.ts:1053-1088`), which filters by agent admission, phase, `available`
  predicate and `prerequisite` (`hasDomain`, `registry.ts:1065-1070`).
- **Before the pivot,** `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts#tool:106-149`),
  `manage_bees` (`src/farmbench/tools/livestock/apiary.ts#tool:42-46`),
  `buy_machine` (`src/farmbench/tools/registry/machinery.ts#tool:828-837`) and
  `buy_land` (`src/farmbench/tools/registry/leases.ts#tool:767-776`) all have phase
  `M/A/E` and no `prerequisite`, so `availableToolsForState` admits them. Only
  follow-on tools with `prerequisite: 'livestock'` (e.g. `quarantine_herd`,
  `livestock.ts:155-163`) are hidden until the first purchase; a denied call names
  `enablingTool: 'buy_livestock'` and echoes `activeDomains`
  (`dispatcher.ts#invokeToolCore:1264-1283`).
- **Plan before filing:** `src/farmbench/engine/farm-plan.ts#farmPlanAlerts`
  (`farm-plan.ts:226-243`) emits a medium `farmplan:unfiled` event, fed to the
  observation by `src/farmbench/engine/observe-alerts.ts#...:3010` — an advisory
  that correctly points the agent at `record_farm_plan`.

## What works

- `domains`, `capabilities`, `systems` and `farmPlan` are real, declared fields of
  the agent's `Observation`, not advisory-only notes.
- The four pivot tools and the three plan tools are registered in the canonical
  registry and exposed in interactive phases before any purchase.
- The dispatcher's `systems` field is the catalog-fixed `session.expectedSystems`,
  so orientation shows the true tick set (see stage 5).

## What is broken or missing for an agent

- The `capabilities` array is `domainCapabilityMap(state)`, which has no rows for
  `farm` or `bees` (F3); a brand-new agent cannot see those capability entries even
  though `domains` contains both names. A complete matrix exists in
  `src/farmbench/engine/active-domains.ts#enterpriseCapabilityReport:123-152`, but
  its only live caller is the dashboard
  (`src/_elysia/app/src/sessions/observation.ts:3216`) — not the agent path.
- `land` never appears as a domain or capability row, before or after `buy_land`
  (F2), so orientation cannot report a land enterprise at all.
- Tools are surfaced through the registry's tool list, not as a field of
  `Observation`; agents that rely solely on the observation payload must also read
  `availableToolsForState` output. This is by design but worth stating explicitly.

**Fix:** see F2 and F3 in [findings-and-fixes.md](findings-and-fixes.md).

**Evidence:** source-verified. Runtime not re-probed (no fixed-seed dispatcher
probe, per operator constraint).
