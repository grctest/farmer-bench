# Verification

Static verification performed on **2026-12-29** against the current `src/` and `lat.md/` trees.
No runtime probe, full check chain, `bun test`, or live model run was executed.

## Fixed persona recorded for evidence

| Field | Value |
|---|---|
| Seed | `gen-audit-2026-12-29` |
| Ruleset | `standard` |
| Opening scenario | default catalog opening farm (`buildStartingState(loadCatalogBundle())`), year 0, day 1, cash `10_000_000` c |
| Horizon | two 365-day crop years (730 days) |
| Runtime probe | **not performed** (none authorized) |
| Primary evidence class | `source-verified` |

## Method

1. Read the required design docs: all non-test `lat.md/*.md` (focus on `land-water.md`,
   `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`,
   `state-model.md`, `invariants.md`, `simulation.md`, `scheduler.md`, `tool-catalog.md`,
   `tool-plumbing.md`, `tools.md`) plus `README.md` and `CHANGELOG.md`.
2. Traced each prompt anchor through the current source: `TOOL_REGISTRY` →
   `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → handler →
   engine mutation → scheduler/Night → observation → scoring/NAV → invariants.
3. Re-derived formulas and arithmetic from current source. No prior report was used to establish
   current status; prior IDs F-G1/F-01/F-02/F-03/F-05 were checked independently and recorded as
   resolved.

## Source files inspected

- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/infrastructure-service.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation-profiles.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/scoring-nav-helpers.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/farm-security.ts`
- `src/farmbench/engine/housing.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/engine/finance/structure-wear-night.ts`

## Source symbol anchors

| Anchor | Present | Exported | Live consumer |
|---|---|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | registration + invariant |
| `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` | yes | yes | register handler |
| `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | inspect handler |
| `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | `runNightAutomations` |
| `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | repair handler |
| `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure` | yes | yes | `repair_structure` |
| `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` | yes | yes | construct work-order repair |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | structure construct path |
| `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | scheduler |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | housing / irrigation gates |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureCount` | yes | yes | housing / spoilage |
| `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` | yes | yes | housing |
| `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` | yes | yes | barn/shed checks |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | market/crop quality |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | events |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | crop completion |
| `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` | yes | yes | events Night |
| `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | invariant hub |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` | yes | yes | registration |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents` | yes | yes | registration/NAV |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` | yes | yes | inspection/Night/status |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue` | yes | yes | asset watch |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` | yes | yes | scheduler pause |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureKindFactor` | yes | yes | status |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | automation/security |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | power gate |
| `src/farmbench/engine/power-system.ts#generatorInfrastructureFactor` | yes | yes | power gate |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | `runNightAutomations` |
| `src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor` | yes | yes | bucket |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | registration / sell rebuild |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | registration / sell rebuild |
| `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert` | yes | yes | observation alerts |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | theft Night |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | canonical tick |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation |
| `src/farmbench/engine/observe-views.ts#projectAssetWatch` | yes | yes | observation |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | NAV |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | NAV audit buckets |
| `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | yes | yes | NAV |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | hub |
| `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | yes | registry |
| `src/farmbench/tools/registry/operations.ts` `get_power_status` / `buy_automation` | yes | local entry | registry |

## lat.md documents read

All non-test markdown directly under `lat.md/` were read (focus: `land-water.md`, `scoring.md`,
`finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `state-model.md`,
`invariants.md`, `simulation.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`,
`tools.md`). `README.md` and `CHANGELOG.md` were read. No file under `lat.md/tests/` or
`lat.md/.cache/`, and no `plans/` or `deferred/` file, was used for current status.

The current implementation notes attached to the prompt were independently checked against the
tree:

- `GENERATOR_REGISTRATION_KW = 20`, `GENERATOR_REGISTRATION_FUEL_L = 100` — present in
  `src/farmbench/engine/power-system.ts:118-119`.
- `register_infrastructure_asset` calls `installGenerator` for `generator` with
  `grantAutoTransfer: false` — present.
- `events.ts` passes `assetIds` into storm damage — present.
- `protect_flood_assets` accepts asset ids — present.
- `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` suppression — present.
- `get_infrastructure_status` reports condition/due/failed/enabling tool — present (with the
  F-GEN-07/F-GEN-09 caveats).
- `generatorInfrastructureFactor` / `generatorUsable` / `powerAvailable` / `advancePowerNight`
  consume registered capacity/fuel — present (with F-GEN-02/F-GEN-06 caveats).

## Source-derived formula checks

| Formula | Expected | Found | Verdict |
|---|---|---|---|
| Inspection risk | `min(0.95, ((100−c)/100)×0.3 + overdue×0.002)` | same | pass |
| Night risk | `min(0.9, ((100−c)/100)×0.2 + overdue×0.002)` | same | pass |
| Failure condition loss | `max(0, c − 15)` | same | pass |
| Burn | `0.05 L/kW-night`, min 1 L | `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05`; `generatorBurnForNight` floors 1 | pass |
| Fuel per night | `max(1, ceil(min(burn, fuel)))` | same | pass |
| Low reserve | `< 2` nights | `GENERATOR_LOW_RESERVE_NIGHTS = 2` | pass |
| Storm cap | 40 | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` | pass |
| Flood cap | 15 | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (+10 runoff) | pass |
| Generator due day | 100 | `INSPECTION_DUE_DAY.generator = 100` | pass |
| Registration cost | published | 100,000 c | pass |
| Nav basis | 100,000 c × condition − failed repair | `infrastructureAssetNavValueCents` | pass |
| Overdue after timely inspection | 0, then due next year | 1 immediately, 365 by next due day | **fail (F-GEN-01)** |

## Runtime verification status

None. In particular, the following are **not** established by this audit and must not be claimed:

- that a fixed-seed dispatcher run completes 365 days with a registered generator;
- that the Night `automation` system executes generator setup end-to-end without harness faults;
- that any profitability or NAV outcome is positive or negative;
- that the observed rejection envelopes match live dispatcher output (they are source-derived).

## Limitations

- Source-only arithmetic can prove impossibility (e.g. the overdue-risk 0.73 calculation) but
  cannot prove a dispatcher path succeeds; every "pass" above is a source-level existence and
  wiring check.
- The `powerAvailabilityBucketEnabled` path is opt-in; findings about it (F-GEN-02) apply only when
  `runConfig.enablePowerAvailabilityBucket === true`.
- The generator's economic value is entangled with the separate `generator_auto_transfer`
  automation asset; the audit does not attribute the 2.8M c automation capital to the 100k c
  generator.
- Tests were read for intended contracts but not run.

---

# Implementation verification (2027-01-02)

Re-verified after implementing F-GEN-01..F-GEN-13. The original source-only audit above is kept
intact; this section records the commands actually run.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/generator-entity-readiness.test.ts` | **15 pass, 0 fail** (new regression suite covering F-GEN-01..F-GEN-13) |
| `bun test tests/unit/final-assets-infrastructure.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/asset-fixes-infrastructure.test.ts tests/unit/r45-agent3-due-date.test.ts` | **10 pass, 0 fail** |
| `bun test tests/unit/tools/infrastructure-registration.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/gate-entity-readiness.test.ts tests/unit/fence-entity-readiness.test.ts` | **43 pass, 0 fail** (shared infrastructure invariants unaffected) |
| `bunx biome check <touched files>` | 0 errors, 14 pre-existing warnings |
| `lat check` | No errors on the updated `lat.md/land-water.md` line; unrelated pre-existing errors across other workers' edited lat.md files remain |

## New regression coverage

- F-GEN-01: year-aware overdue clock after a timely inspection (day 100 year 1 = 0, day 101 = 1).
- F-GEN-02: bucket-enabled repair during an outage refreshes `availabilityFactor`; bucket-off state
  is unchanged.
- F-GEN-03: `advanceInfrastructureNight` on the 30-day cadence reduces generator condition.
- F-GEN-04: disposing a generator-only farm leaves 0 kW / 0 L and `autoTransfer:false`.
- F-GEN-05: a failed generator returns `reason:'generator_failed'`,
  `enablingTool:'repair_infrastructure_asset'` and `failedGeneratorAssetIds`.
- F-GEN-06: condition 60 gives factor 0.5 and disables a 11 kW load; condition 100 restores it.
- F-GEN-07: `get_infrastructure_status.daysUntilDue` is `-5` on an overdue cross-year generator and
  matches `infrastructureDaysUntilDue`.
- F-GEN-08: `assertInfrastructureState` throws on `lastInspectedDay:0` and `failedDay:999`; valid
  absent optional dates still pass.
- F-GEN-09: generator registration/status discloses the `buy_automation` prerequisite, then clears
  after the transfer switch is bought.
- F-GEN-10: generator-only tank caps at 100 L; combined generator+switch tank fills to 300 L.
- F-GEN-11: expired flood protection (through day 105) is damaged at day 110; live protection
  (through day 120) is spared.
- F-GEN-12: a failed generator no longer blocks pasture; a failed gate still returns
  `PASTURE_ASSET_FAILED` with `repair_infrastructure_asset`.
- F-GEN-13: a storm notice carries `damagedAssetIds` and the damaged generator id in its message.

## Known unrelated failures observed

- `tests/unit/engine/generator-auto-transfer-readiness.test.ts` has two pre-existing failures in the
  shared tree not caused by these changes: a wear-rate literal (99 vs `AUTOMATION_CONDITION_WEAR_PER_NIGHT`
  = 100/365) and a parallel worker's `leverage` invariant rejecting a test state whose automation
  asset has no live enterprise link. The engine-level `powerUnavailableReason` for the same state
  was independently confirmed to return `service_automation`.
- A transient catalog-loader failure (`COMPOST_TURN_LATE_FINE_CENTS` unregistered) appeared while a
  parallel worker was mid-edit and cleared on retry; it is unrelated to the generator scope.
