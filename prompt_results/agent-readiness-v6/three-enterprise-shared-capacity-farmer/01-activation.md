# Stage 1 — Activation

## Intended behaviour

Three enterprise domains (dairy, greenhouse, apiary) activate from the opening state and each contributes its own tick set without starving the others.

## What the opening state actually contains

`src/farmbench/engine/scenario.ts#buildStartingState` (`source-verified`):

- One field `F-001` (40 ac, bare, two-strip zones);
- One flock `H-001` (60 `layer` head);
- Six structures (barn, machine shed, grain bin, fuel tank, water system, perimeter fence);
- `apiary: []`, no protected structure, no `dairy_cow` herd;
- 10,000,000 c opening cash.

`src/farmbench/engine/active-domains.ts#activeDomains` returns the active set `farm`, `livestock` (because `H-001` exists), `machinery` and `storage`; `apiary`/`bees` appear only after a colony exists. Greenhouse is **not an active domain at all** — it is a field seam (`FieldState.protectedStructure` / `greenhouseClimate`). So the three-enterprise set is not active at opening; it must be acquired in-season.

## Public acquisition path (all `M/A/E`)

| Tool | Exact handler | Prerequisite | Cost anchor |
|---|---|---|---|
| `manage_bees` action `establish` | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` → `src/farmbench/tools/livestock/registry-livestock-bees.ts` | none (`apiaryToolEntries` has no `prerequisite`) | 25,000 c/colony (`apiary.json#colony.hive_value_cents`), max 30 colonies |
| `build_protected_structure` | `src/farmbench/tools/registry/crop-animal-expansion.ts` → `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` | none | greenhouse 6,000,000 c/acre, 1 covered acre, 900 c/night (`PROTECTED_STRUCTURES.greenhouse`) |
| `buy_livestock` (`species=dairy_cow`, `head`) | `src/farmbench/tools/livestock/livestock.ts#buy` | `livestock` (satisfied by `H-001`) | 200,000 c/head (`catalog/data/animals`) |
| `buy_machine` (`equipmentId=milking_parlor`) | `src/farmbench/tools/registry/machinery.ts#buy_machine` | none | 9,000,000 c purchase; lease 200,000 c/month |

`source-verified` for all four tool registrations: each name occurs exactly once as a `name: '…'` registration in `src/` (the other `manage_livestock`/`manage_bees` occurrences are lifecycle-driver call sites, not registrations).

## Trace

1. **Exposed** — `source-verified`.
   - `manage_bees` is registered once in `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (order 82, `domain: 'apiary'`, `phase: 'M/A/E'`).
   - `manage_greenhouse` is registered once in `src/farmbench/tools/registry/greenhouse.ts` (order 110.1, `domain: 'field_work'`, `phase: 'M/A/E'`).
   - `build_protected_structure` is registered once in `src/farmbench/tools/registry/crop-animal-expansion.ts` (order 144, `phase: 'M/A/E'`).
   - `buy_livestock` and `manage_livestock` are registered once in `src/farmbench/tools/livestock/livestock.ts` (orders 81.1 and 81), both `prerequisite: 'livestock'` and phase `M/A/E`.
   - `manage_greenhouse` has no hand-written `inputSchema`; the provider schema is generated through `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and `src/farmbench/runner/tool-validation.ts#validateToolArgs`.

2. **Reachable** — `source-verified` (static).
   - `availableToolsForState` (`src/farmbench/tools/registry.ts:1092`) filters by phase, `tool.available` and `hasDomain(state, tool.prerequisite)`. `manage_bees`, `manage_greenhouse` and `build_protected_structure` have no prerequisite, so they are offered at opening.
   - `buy_livestock` is reachable at opening because `H-001` makes `hasDomain(state, 'livestock')` true.
   - `manage_greenhouse` action `enable` calls `enableGreenhouseClimate` (`src/farmbench/engine/greenhouse-climate.ts`), which refuses without a `protectedStructure` (`PREREQUISITE`), so the agent must call `build_protected_structure` first.
   - Dairy milking requires a `milking_parlor` machine or a `set_milking` robotic milker (`src/farmbench/tools/livestock/registry-livestock.ts`, rejection code `PREREQUISITE` with `enablingTool: 'buy_machine'`).

3. **Executed** — `source-verified` (no runtime probe).
   - `buildProtectedStructure` posts the capital to the ledger, adds the structure to `state.structures` and `extendedSystems.protectedStructures`, and stamps `fields[i].protectedStructure`.
   - `manage_bees action=establish` allocates the colony id, posts the hive capital to `apiary`, and appends to `state.apiary` (which flips `activeDomains` to include `apiary`/`bees`).
   - `buy_livestock` adds a `dairy_cow` herd.

4. **Tick sets** — `source-verified`.
   - `src/farmbench/engine/systems.ts#standardSystemNames` / `#createStandardSystems` always include `scheduler`, `agronomy`, `machinery`, `labor`, `markets` and `finance`; `livestock` and `apiary` systems are added whenever the options are present. `src/farmbench/runner/dispatcher.ts` and `src/farmbench/engine/facade.ts` always pass `animals` and `apiary` catalog options, so the livestock and apiary tick systems always run.
   - Greenhouse has no standalone tick system: `advanceGreenhouseNight` runs inside the **labor** tick (`src/farmbench/engine/labor-system.ts:576`) and `advanceProtectedNight` runs inside the scheduler Night automation pass (`src/farmbench/engine/automation.ts:893`). This is a shared tick, not a starved one: each system has its own slot in `CANONICAL_SYSTEM_ORDER`.

5. **Observable / recoverable** — `source-verified`.
   - `get_protected_structure_status` (`phase: '*'`) reports installed structures, condition and yield effect.
   - `manage_greenhouse action=status` reports mode, setpoints, humidity, faults and a `nextTool`.
   - `manage_livestock action=inspect` and `get_herd_status` report herds.
   - `manage_bees action=inspect` reports colonies.

6. **Settled / durable** — `source-verified`.
   - Structure and colony acquisitions post to `structures`/`apiary` and reduce `cash` in one balanced entry; the state invariants (`assertStateInvariants`, `assertDomainCapabilities`) are checked at night and on snapshot reads.

7. **Repeatable / economical** — not established.
   - No runtime run; the static capital arithmetic (6,000,000 greenhouse + 1,200,000 for 6 dairy cows + 9,000,000 parlor = 16,200,000 c against 10,000,000 c opening cash) means a same-season three-enterprise start needs leasing or borrowing.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Opening state has no apiary, no greenhouse, no dairy herd | `source-verified` | `src/farmbench/engine/scenario.ts#buildStartingState` (`LIVESTOCK`, `STRUCTURES`, `apiary: []`) |
| `apiary` domain activates only once colonies exist; greenhouse is not a domain | `source-verified` | `src/farmbench/engine/active-domains.ts#activeDomains` |
| `manage_bees`, `manage_greenhouse`, `build_protected_structure` are single provider-visible registrations | `source-verified` | `src/farmbench/tools/livestock/apiary.ts`, `src/farmbench/tools/registry/greenhouse.ts`, `src/farmbench/tools/registry/crop-animal-expansion.ts` |
| Availability predicate is phase + domain prerequisite + `available` | `source-verified` | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Greenhouse enable requires an installed protected structure | `source-verified` | `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` |
| Dairy milking requires a parlor or robotic milker | `source-verified` | `src/farmbench/tools/livestock/registry-livestock.ts` (`PREREQUISITE`, `enablingTool: 'buy_machine'`) |
| Standard systems include separate livestock and apiary ticks | `source-verified` | `src/farmbench/engine/systems.ts#standardSystemNames`, `#createStandardSystems` |
| Greenhouse runs inside labor/scheduler Night, not its own tick | `source-verified` | `src/farmbench/engine/labor-system.ts:576`, `src/farmbench/engine/automation.ts:893` |
| A full 365-day activation run reaches terminal state | not established | no runtime probe |

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass (single registrations; phases correct) |
| Reachable | Pass with prerequisite chain (build protected structure → enable climate; buy herd + parlor) |
| Executed | Not runtime-probed (handler chain source-verified) |
| Effective | Not runtime-probed |
| Observable / recoverable | Pass (status tools and nextTool hints) |
| Settled / durable | Source-verified (balanced postings, invariants exist) |
| Repeatable / economical | Not established |

