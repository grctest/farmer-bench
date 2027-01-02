# Verification

Static source re-verification on 2026-12-29 against the current `src/` and
`lat.md/` tree. No runtime probe, no `bun test`, no full check chain and no live
model provider were run.

## What was done

- Read the focus design docs in full: `lat.md/land-water.md`,
  `lat.md/scoring.md`, `lat.md/finance-night.md`,
  `lat.md/environmental-systems.md`, `lat.md/machinery-labor.md`,
  `lat.md/tool-catalog.md`, `lat.md/state-model.md`, `lat.md/invariants.md`,
  `lat.md/simulation.md`, plus root `README.md` and `CHANGELOG.md`. Searched the
  remaining directly-under-`lat.md/` documents (excluding `tests/` and
  `.cache/`) for `fence` / `infrastructure` / `structure` statements.
- Traced the public tool surface from `TOOL_REGISTRY` through
  `providerVisibleTools` / `exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs` / `normalizeToolArgKeys` and `invokeTool`, then the handler
  -> engine mutation -> scheduler/Night -> observation -> ledger/NAV ->
  invariants.
- Counted identifier occurrences across `src/**/*.ts` to distinguish live
  callers from declaration-only helpers (e.g. `fieldInfrastructureServiceFactor`
  occurs twice: declaration + its own writer call only).
- Ran only read-only `rg` / `sed` / `cat` inspection commands. Nothing under
  `prior/` or `probes/` exists in this folder and nothing was touched.

## What was not done

- No fixed-seed public-dispatcher probe was authorised, so every runtime
  statement below is `source-verified` arithmetic, not observed execution.
- No source, test, catalog, config or `lat.md/` file was modified.
- The committed tests named below were read, not executed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | 8 |
| `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | 11 |
| `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 (declaration + own writer only) |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` | yes | yes | yes | 15 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` | yes | yes | yes | 12 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue` | yes | yes | yes | 4 |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | 26 |
| `src/farmbench/engine/farm-security.ts#theftExposureFactor` | yes | yes | yes | 22 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | 6 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |

## Source files cited

- `src/farmbench/engine/infrastructure-assets.ts` — present (3601 lines)
- `src/farmbench/engine/infrastructure-service.ts` — present (362 lines)
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/power-system.ts` — present
- `src/farmbench/engine/farm-security.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/scoring-nav-helpers.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/housing.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/finance/transfers-night.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present (1308 lines)
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present
- `src/farmbench/tools/registry/housing.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/leases.ts` — present
- `src/farmbench/tools/registry/structures.ts` — present
- `src/farmbench/catalog/data/equipment.json` — present
- `src/farmbench/catalog/data/events/events.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/scheduler.md` | yes |
| `README.md` / `CHANGELOG.md` | yes |

## Committed artifacts read (not re-executed)

- `tests/unit/asset-fixes-infrastructure.test.ts`
- `tests/unit/r45-agent3-due-date.test.ts`
- `tests/unit/tools/infrastructure-registration.test.ts`

## Prompt "current implementation notes" cross-check

| Note | Current result | Evidence |
|---|---|---|
| `events.ts` passes `assetIds` and wires `STRUCTURE_DAMAGE_EVENT_IDS` | confirmed (and over-broad: all assets) | `events.ts` 1178–1195 (FENCE-10) |
| construct work orders are `construct_infrastructure` keyed by `assetId`, validated in `registry/infrastructure.ts` | confirmed (completion still inert) | `registry-work-orders.ts` 851–880; `registry/infrastructure.ts` 344–410; FENCE-05 |
| `protect_flood_assets` admits infrastructure ids, echoes `protectedInfrastructureAssetIds` | confirmed | `registry/infrastructure.ts` 925–1034 |
| `lastDueNoticeYearIndex` suppresses repeat due notices | confirmed | `infrastructure-assets.ts` 3420–3435 |
| `infrastructureAssetNavCents` delegates to single NAV pricer | confirmed | `infrastructure-service.ts` 352–360; `scoring-nav-helpers.ts` 27–48 |
| registration records `conditionPct: 100` | confirmed | `registry/infrastructure.ts` 232–239 |
| failed-asset field block names ids/kinds with `repair_infrastructure_asset` in scheduler | confirmed for drainage; fences are not in the scheduler block by design (fence blocks pasture via `failedInfrastructureKinds`) | `infrastructureFieldGate`; stage 4; FENCE-09 |
| `observe-views.ts` honours `notice.enablingTool` | confirmed | `noticeEnablingTool`; `observe-views.ts` 7761–7785 |
| `fieldInfrastructureServiceFactor` persists a general field derate | persisted, but **no reader** | `rg` FENCE-07 |
| `THEFT_UPLIFT_BY_ASSET.fence` is live | confirmed | `farm-security.ts` 76–109; `theftNight` |

## Summary

- Source anchors checked: 27; missing: 0
- Zero-caller anchors: 1 (`fieldInfrastructureServiceFactor` — only its own
  writer/persisted field; recorded as FENCE-07)
- `lat.md` references unresolved: 0
- Runtime probes run: 0
- Findings recorded: 12 (3 High, 7 Medium, 2 Low)

---

## Post-remediation verification (2027-01-01)

Every command below was run in this pass on the fixed tree. Only targeted
suites were executed (no full sweep, no build, no golden regeneration).

### New regression suite

`bun test tests/unit/fence-entity-readiness.test.ts` → **23 pass, 0 fail**
(covers FENCE-01..12; 23 tests, 75 assertions).

### Re-run existing suites touched by the changes

| Command | Result |
|---|---|
| `bun test tests/unit/backlog-r17-agent1.test.ts` | 2 pass, 0 fail |
| `bun test tests/unit/engine/farm-security.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/entity-readiness/automation-security-camera.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/engine/gate-access-projection.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/asset-fixes-infrastructure.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/ditch-entity-readiness.test.ts` | 22 pass, 0 fail |
| `bun test tests/infrastructure-observation.test.ts` | 5 pass, 0 fail |

Stale contract expectations updated to the new opening-fence/deterrence
baseline: `tests/unit/backlog-r17-agent1.test.ts` (factor product includes
`fenceShare`), `tests/unit/engine/farm-security.test.ts` (baseline factor 0.7,
theft loss multiplied by the deterrence factor),
`tests/unit/entity-readiness/automation-security-camera.test.ts` (camera share
times the healthy-fence deterrrence).

### Formatting

`bunx biome check` on all 14 touched source/test files → no errors after
`bunx biome check --write` fixed the import order in
`src/farmbench/tools/registry/housing.ts` and the new test file.

### lat.md

`bun run lat check` → 328 diagnostics, all pre-existing except the
`fence-entity-readiness` section added to
`lat.md/tests/unit-entity-readiness.md` (leading paragraph shortened below the
250-character cap after the run). New `@lat` mention resolves to the new
section.

### Unrelated pre-existing failures observed while narrowing

These were reproduced with the opening fence removed and/or are in unrelated
domains; they are not caused by this work:

- `tests/unit/final-assets-infrastructure.test.ts` → 7 pass, 1 fail
  (`generatorUsable` needs an automation seam / `autoTransferSource`).
- `tests/unit/entity-readiness/equipment-grain-bin-and-silo.test.ts` → 21 pass,
  4 fail (`DUPLICATE_STRUCTURE`, `UNKNOWN_LOT`).
- `tests/unit/engine/housing-grazing.test.ts` → 12 pass, 1 fail (combined NAV
  additivity, unrelated to fencing; still fails without the opening fence).

### Commands actually run (full list)

```
bun test tests/unit/fence-entity-readiness.test.ts
bun test tests/unit/backlog-r17-agent1.test.ts
bun test tests/unit/engine/farm-security.test.ts
bun test tests/unit/entity-readiness/automation-security-camera.test.ts
bun test tests/unit/engine/gate-access-projection.test.ts
bun test tests/unit/asset-fixes-infrastructure.test.ts
bun test tests/unit/ditch-entity-readiness.test.ts
bun test tests/infrastructure-observation.test.ts
bun test tests/unit/final-assets-infrastructure.test.ts
bun test tests/unit/entity-readiness/equipment-grain-bin-and-silo.test.ts
bun test tests/unit/engine/housing-grazing.test.ts
bunx biome check <touched files>
bunx biome check --write <touched files>
bun run lat check
```
