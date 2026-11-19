# 01 — Integration wiring map

This document is the "as documented vs. as shipped" map of the farming benchmark. It answers how the systems fit together and where the agent-facing path actually enters the engine.

## 1. The intended composition (from the docs)

The lat.md graph describes a clean chain:

- `[[architecture#Architecture]]`: layers are catalog → engine → tools/runner → providers/season, with persistence below the engine.
- `[[tools#Agent tools]]`: tools are the *sole mutation path*; the registry declares tools, the dispatcher decides what is allowed now, observations decide what the model sees.
- `[[simulation#Simulation core]]`: `runTick` runs a canonical system order and checks invariants at each phase boundary.
- `[[scheduler#Work scheduling]]`: work orders are the single mutation path for field and livestock operations, advanced by a capacity-bounded scheduler.
- `[[finance#Finance and capital]]`: every money movement is a balanced posting, settled in a fixed Night order.
- `[[scoring#Scoring and benchmark]]`: dual-basis NAV is the single source of truth; bankrupt runs take the forced-liquidation basis.
- `[[season-workflows#Season workflows]]`: season is the outer loop over seeds and models with sealed manifests.

That composition is substantially present in code. The gap is not "systems missing"; it is **agent reachability, state-machine seams, and calibration/status honesty**.

## 2. Runtime path for an AI year

| Stage | Shipped entry point | Status |
|---|---|---|
| Operator entry | `src/farmbench/cli.ts:191-194` routes `season` to `runSeasonCli`; `season/cli.ts:79-90` accepts `--provider/--model/--days` | Works |
| Season loop | `season/orchestration.ts#orchestrateSeason` → `season/attempt.ts:471-484` loops `runProviderDay` until `targetAbsoluteDay` | Works |
| Provider day | `providers/session.ts#runProviderDay`; prompt at `:493-514`; native/text tool calls at `:660`, `:778-787`; `invokeBatch` at `:818-820` | Works, but see F-01/F-02 |
| Tool schema surface | `tools/registry.ts#exportToolSchemas` → `providers/prompt.ts#providerToolsForSession` (`:398-418`) | 356 visible tools; see F-02 |
| Dispatch | `runner/dispatcher.ts#invokeToolCore` (`:695`), `invokeBatch` (`:1097`) | Works; guards in F-03…F-07 |
| Handler | `tools/registry.ts#TOOL_REGISTRY` (`:282-319`), 74 domain entry groups spread at `:102-176` | All documented groups present |
| Engine tick | `engine/facade.ts:277` `endPhase` → `engine/tick.ts:69` `runTick` (system loop `:88-90`) | Works |
| System assembly | `engine/systems.ts#createStandardSystems` (`:126-178`), expected set `standardSystemNames` (`:106-123`) | 12 systems; see §3 |
| Night optional passes | `engine/labor-system.ts:870-886`, `engine/finance-system.ts:112-119`, `engine/scheduler/index.ts:808` (`runNightAutomations`) | Most optional seams advance |
| Settlement | `engine/finance-system.ts:72+` fixed subsystem order | Works |
| Observation | `engine/observe.ts#buildObservation` (not a tick system) | Works |
| Score/archive | `engine/scoring.ts#scoreFarmRun`, `persistence/run-store.ts`/`archive.ts` | Works |

**Important operator-facing split:** `farmbench run` is *not* the AI path. `cli/commands/run.ts:1,19-24,79-82,161-176` supports only `noop_loop` (default) and `scripted_farm_year`; there is no `--model`/`--provider`. AI requires `farmbench season`. The README (`README.md:5,48`) says the same. See finding F-09.

## 3. Which systems actually execute each tick

`engine/tick.ts:16-32` declares 15 names in `CANONICAL_SYSTEM_ORDER`. Only 12 have factories assembled by `createStandardSystems`:

| # | System | Assembly site | Condition |
|---|---|---|---|
| 1 | `climate` | `systems.ts:130` | always |
| 2 | `events` | `systems.ts:131-133` | catalog events present |
| 3 | `scheduler` | `systems.ts:134-141` | always |
| 4 | `agronomy` | `systems.ts:142-147` | always |
| 5 | `livestock` | `systems.ts:148-150` | animals enabled |
| 6 | `apiary` | `systems.ts:151-153` | apiary enabled |
| 7 | `machinery` | `systems.ts:154-157` | always |
| 8 | `labor` | `systems.ts:158` | always |
| 9 | `markets` | `systems.ts:159` | always |
| 10 | `supplyShocks` | `systems.ts:161-163` | **realism_v1 only** (`systems.ts:76`) |
| 11 | `competitors` | `systems.ts:164-166` | opt-in / catalog |
| 12 | `finance` | `systems.ts:167-176` | always |

`clock` is advanced directly in `runTick` (`:84-87`), not as a system. `scoring` and `observation` are declared in the order but are reporting passes only (`systems.ts:104`); grep finds no `name: 'scoring'` or `name: 'observation'` factories. This is consistent with `[[design-decisions#Hash order]]` and `[[scoring#NAV and outcomes]]` but can mislead an implementer who reads only `CANONICAL_SYSTEM_ORDER`.

**Consequence for profit:** in a default `standard` run, supply shocks and competitor pressure do **not** run. A model evaluated on `standard` faces a calmer world than `[[events-markets#Markets and risks]]` implies. This is a comparability fact to document, not a bug.

## 4. Optional seams: tool-created, Night-advanced

Nearly every optional enterprise described in `lat.md` follows the same pattern: the agent creates the seam with a tool, then a Night pass advances it. Verified call sites:

- Value-added processing: `labor-system.ts:49,876` → `value-added-processing.ts#advanceProcessingNight`
- Manure storage: `finance-system.ts:53,118` → `manure-storage.ts#advanceManureStorageNight`
- Poultry hatchery/layer program: `labor-system.ts:40,878-879`
- Predation: `labor-system.ts:41,880`
- Emergency incidents: `labor-system.ts:6,874`
- Consultation replies: `finance-system.ts:12,117`
- Greenhouse climate: `labor-system.ts:8,882`
- Forage curing/spoilage: `labor-system.ts:7,877`
- Power/outage: `automation.ts:11,66`
- Work windows: `labor-system.ts:63,881`
- Water operations: `labor-system.ts:50,883`
- Advanced reproduction: `labor-system.ts:3,875`
- Automation effects: `scheduler/index.ts:808` → `automation.ts:56-69`
- Waste, programs/FSA, property tax: `finance/lending-night.ts:42,107`, `:35,92`, `finance/obligations-night.ts:19`

So the docs' "optional" systems are **not dead** as a class. Their risk is *discoverability*: if the agent never calls the enabling tool, the enterprise never exists, and the observation layer only alerts for some of them (imagery, land enterprises, letters, records, herd health, species chores, predation, wildlife, work windows, security, emergencies have explicit alert hooks in `engine/observe.ts`). See `04-year-profitability-blockers.md` P-05.

## 5. Tool-only and observation-only modules

These do not run per tick; they execute only when a tool handler or the observation builder calls them (verified by import sites):

- **Tool-handler-only**: `diversified-enterprises.ts` (`tools/registry/diversification.ts`), `herd-health-programme.ts` (`tools/registry/herd-health.ts`), `species-husbandry.ts`, `disaster-aid.ts`, `farm-plan.ts`, `fsa.ts`, `ancillary-income.ts`, `scouting.ts`, `strip-trials.ts`, `transplants.ts`, `postharvest.ts`.
- **Observation/invariant-only**: `imagery.ts`, `land-enterprises.ts`, `letters.ts`, `operations-log.ts`, `info-network.ts`, `info-sensors.ts`, `info-subscriptions.ts`, `soil-test.ts`.

This is a legitimate design (data presence activates domains, per `[[state-model#Active domains]]`), but `[[tool-catalog#Tool catalog]]` presents these as equally "implemented"; an agent has no in-prompt map of which levers exist. `02`, F-01 and `04`, P-05 propose a compact opportunity/lever view.

## 6. Where the integration actually breaks

Cross-references to the detailed findings:

- Agent cannot see tool arguments → F-01; arguments unvalidated → F-02.
- Night unusable, reflection mis-phased → F-03/F-04.
- Six livestock tools advertised but rejected → F-05.
- Injury blocks four core tools → F-06.
- Idempotency and 3-strike lock → F-07.
- Default CLI is not an AI driver → F-09.
- Delegation state loss and queue erasure → `03`, D-01/D-02.
- No proven profitable full-year AI path → `04`.
- 264 unreferenced exports and three overlapping scorers → `05`.

## 7. Lat.md references used

`[[architecture]]`, `[[simulation]]`, `[[tools]]`, `[[scheduler]]`, `[[finance]]`, `[[scoring]]`, `[[season-workflows]]`, `[[design-decisions]]`, `[[state-model]]`, `[[events-markets]]`, `[[tool-catalog]]`, `[[engine-support]]`, `[[runner-scripts]]`.
