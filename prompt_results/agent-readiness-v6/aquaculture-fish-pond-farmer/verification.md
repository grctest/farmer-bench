# Verification

Source re-verification on **2026-12-28** against the current `src/` and `lat.md/` tree.

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState`; horizon 365 days. No dispatcher/session probe, no model provider, no `bun test` / check chain. All checks below are `source-verified` (static reads plus module-level registry introspection on the current source). No `runtime-probed` claim is made.

## Anchor resolution (as listed by the prompt)

| Anchor | File | Symbol | Exported |
|---|---|---|---|
| `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#buildFishPond` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#stockFishPond` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#careForFishPond` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` | yes | yes | yes |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes |
| `src/farmbench/engine/systems.ts#standardSystemNames` | yes | yes | yes |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes |
| `src/farmbench/runner/dispatcher.ts#createSession` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` | yes | yes | yes |
| `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` | yes | yes | yes |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#sellFish` | yes | yes | yes |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes (present; not used by `sellFish`) |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#fishGrade` | yes | yes | yes |
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | yes |
| `src/farmbench/engine/active-domains.ts#domainCapabilityMap` | yes | yes | yes |
| `src/farmbench/engine/state/types.ts#ExtendedSystemsState` | yes | yes | yes (augmented in `animal-enterprises.ts`) |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes |
| `src/farmbench/engine/observe-views.ts#buildObservationTail` | yes | yes | yes |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes |
| `src/farmbench/engine/state/nav.ts#detailedNavSync` | yes | yes | yes (no internal caller — F14-15 family) |
| `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` | yes | yes | yes |
| `src/farmbench/engine/animal-enterprises.ts#FISH_CENTS_PER_LB` | yes | yes | yes |

All 36 prompt anchors resolve. No missing files or symbols.

## Registry introspection (module-level, no session)

| Check | Result |
|---|---|
| Registry entries for the 8 aquaculture tools | 1 each; none placeholder; no duplicate name |
| Domains / phases | build 149, create-order 149.5, stock 150, harvest 151, sell 152 (markets), status 152.5 (`*`), manage 152.6, advance-preview 152.7 (`*`) |
| `providerVisibleTools()` | all 8 present |
| `exportToolSchemas()` | all 8 present |
| `availableToolsForState(phase)` on the opening state | 8/8 in M/A/E; status + preview in night; none gated by `aquaculture` |
| `activeDomains(opening)` | `farm`, `livestock`, `machinery`, `storage` (no `aquaculture` until a pond is built) |
| `validateToolArgs` for `manage_fish_pond` with `points: 5` | **rejected** — `"must NOT have additional properties"` (F14-11) |
| `validateToolArgs` for `sell_fish` with `lotId` / `lot_id` | accepted; handler does not read it (F14-04) |
| `validateToolArgs` for `build_fish_pond` / `stock_fish_pond` / `harvest_fish_pond` / `create_fish_harvest_work_order` | accepted for the documented args |
| `build_fish_pond` provider schema | `acres` + `field_id` (canonical) present; no `required` clause (F14-18) |
| `sell_fish` provider schema | `quantityLb`, `lot_id`/`lotId`, unrelated generic keys |
| `get_fish_pond_status` economics | `repairCentsPerPoint: 400` (flat constant) — F14-08 |

## Opening-state facts (module-level, no session)

| Value | Result |
|---|---|
| Cash | `10,000,000` cents |
| Fields | `F-001` 40 ac on `home_place_40` |
| Parcels | `home_place_40` tenure `leased` |
| Livestock | 1 herd (`H-001`, layer, 60 head) |
| Labour | `undefined` |
| Water | `undefined` (no wells/rights) |
| Starting fleet resale | `17,800,000` cents (10 machines) |
| Pond capital | `400,000` cents/ac → 14,000,000c (35 ac), 16,000,000c (40 ac) |

## `lat.md` references checked

All required docs exist and were read: `livestock-systems.md`, `land-water.md`, `enterprise-economics.md`, `catalog.md`, `catalog-domains.md`, `finance.md`, `finance-night.md`, `scoring.md`, `marketing-channels.md`, `events-markets.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md`, `provenance-integrity.md`, plus `README.md` and `CHANGELOG.md`.

## Runtime probe status

- A fixed-seed public-dispatcher probe (`--seed 1`, 365 days) was **not run**: operator authorization was not provided.
- Consequently, all behavioural claims are source-derived; findings F14-07/F14-08/F14-09/F14-10 are statements about current source logic and arithmetic, not observed session outputs.
- Recommended follow-up: authorize a minimal fixed-seed probe that (a) buys land, builds a pond, stocks, advances 120 nights, activates and harvests, and sells; observing whether the scheduler consumes the harvest order (F14-07) and the real repair readout (F14-08).

## Summary

- Prompt anchors: 36/36 resolved.
- Aquaculture tool registrations: 8/8 unique, visible, exported.
- New findings this pass: F14-07 (High), F14-08 (High), F14-09 (High), F14-10 (Medium), F14-11 (Medium), F14-12 (Medium), F14-17 (Medium), F14-13/14/15/16/18 (Low); F14-04 confirmed open (Medium).
- No source, test, catalog, configuration, `lat.md/` or report-directory `prior/`/`probes/` files were modified.
