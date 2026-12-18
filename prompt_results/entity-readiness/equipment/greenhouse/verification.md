# Verification — The greenhouse manager (`greenhouse`)

## What was verified

Every claim in this pack carries one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog/API artifact), **runtime-probed** (an executed run), or **historical** (an earlier audit or changelog statement). This is a source-only audit: no `bun test`, no full check chain and no live model provider were run. **No fixed-seed dispatcher probe was authorized**, so no dynamic path is claimed to succeed.

## Design corpus read first

Non-test Markdown directly under `lat.md/` was surveyed, with the greenhouse-relevant sections read in full: `crops.md#Greenhouse climate and IPM`, `crop-operations.md#Specialty post-harvest and protected cultivation`, `weather.md`, `land-water.md#Farm utilities`, `finance.md`, `marketing-channels.md`, `events-markets.md`, `scheduler.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `state-seams.md`, `invariants.md`, `precision-agronomy.md#Beneficial insects`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded as status authorities (the `.cache` parse shards were used only as navigation hints, never as findings). `plans/` and `deferred/` were not consulted for current status.

## Pack-specific sources inspected (current tree)

- `src/farmbench/engine/greenhouse-climate.ts` — enable/disable/setpoints, disease factors, `advanceGreenhouseNight`, scout, beneficial records, service, alerts, fault residual.
- `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` — single `manage_greenhouse` entry and all six actions.
- `src/farmbench/engine/protected-cultivation.ts` — `PROTECTED_STRUCTURES`, `buildProtectedStructure`, `clearProtectedStructureSeams`, frost buffer/quality/energy.
- `src/farmbench/engine/beneficials.ts` — `releaseBeneficials`, `beneficialTargetsCrop`, suppression factors.
- `src/farmbench/engine/transplants.ts` — raise/advance/use batches, readiness windows, enabling hints.
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses` — live `advanceGreenhouseNight` caller (line 544).
- `src/farmbench/engine/agronomy.ts` — live `greenhouseSettlementDiseaseFactor` settlement caller (line 1745) and frost-gate `protectedBufferC` call sites (1875, 2139).
- `src/farmbench/engine/observe.ts`, `observe-views.ts` — `PestObservationView.greenhouse` and its construction; alert merge.
- `src/farmbench/engine/events.ts`, `infrastructure-assets.ts` — live storm/flood callers and `protectAssetsFromFlood`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`.
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` — structure repair predicate and single-shot guard.
- `src/farmbench/tools/registry/structures.ts`, `engine/machinery.ts`, `engine/scoring.ts` — resale/auction, seam clearing, NAV bucket.
- `src/farmbench/tools/registry.ts`, `input-schema-fallbacks.ts`, `registry-types.ts`, `runner/dispatcher.ts` — registry uniqueness, provider schema/alias expansion, `availableToolsForState`, post-invoke invariants.
- `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts#assertGreenhouseState` — invariant hub and seam bounds.
- `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `storage-logistics.ts#storageCapacityAvailable`, `drying.ts#binEntryAllowed` — water and storage gates.

## Live-caller checks performed

Searched every named helper for callers: `advanceGreenhouseNight` (labor-system Night pass), `greenhouseSettlementDiseaseFactor` (agronomy), `applyStructureWeatherDamage`/`protectAssetsFromFlood` (events/infrastructure tools), `repairStructureToolEntries` (registry assembly), `resaleValueAtCondition`/`auctionRealisedGrossCents` (structure/machine/auction/quotes handlers), `waterSystemStatus` (water tools/ticks), `storageCapacityAvailable`/`binEntryAllowed` (storage/bin/harvest handlers), `buildObservation`/`runTick`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` (dispatcher/tick/scoring/invariant hub). A helper with no live caller was not counted as an implemented loop.

## Probes

None. No dispatcher probe was authorized and no test command was run; runtime behaviour was **not re-probed**. All dynamic conclusions are source-derived and labelled as such.

## Limits

Source inspection proves registration, wiring, arithmetic and invariant reachability, but cannot prove that a seeded dispatcher path succeeds. The three divergent disease factors and the frost-kill decoupling are source-verified defects/impossibilities; they are not runtime claims. Economic conclusions are arithmetic on published constants, not a profitable seed. No seed, ruleset, opening scenario or horizon was executed; any future probe must record its fixed seed, ruleset, opening and horizon explicitly.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, schemas, handlers, engine mutations, constants, gates, callers, invariants |
| committed-artifact | `PROTECTED_STRUCTURES`, `BENEFICIAL_PROFILES`, `TRANSPLANT_CROPS`, `CLIMATE_ENERGY_CENTS`, generated schema key tables |
| runtime-probed | nothing in this pack |
| historical | prior-pack finding IDs and the prompt's post-remediation notes |

## Resolved since prior audit

Confirmed resolved in current source (details in `findings-and-fixes.md`): COMMON-06, COMMON-08, the invariants-at-effect/tick-boundaries claim, F-EQ-02, the dormant disease/IPM and disposal seams, and prior-pack GH-01. Historical G2-02 / GH2-DISEASE-TERM remains **open** and was re-verified here (now with three-way divergence).

Back to the [pack index](README.md).
