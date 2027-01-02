# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No `bun test`, no full check chain, no live model provider and no runtime
probe were run. Every claim in this report is `source-verified` unless it is
explicitly labelled otherwise.

## What was and was not run

| Check | Status |
|---|---|
| Read the required `lat.md/` docs (all non-test Markdown under `lat.md/`), `README.md`, `CHANGELOG.md` | done |
| Re-derived every source symbol against the current `src/` tree | done (`source-verified`) |
| Fixed-seed public-dispatcher probe | **not run** — no operator authorization |
| `bun test` / full check chain / live provider | **not run** — explicitly out of scope |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | 8 |
| `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | 6 |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureKindFactor` | yes | yes | yes | 6 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` | yes | yes | yes | 11 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` | yes | yes | yes | 2 |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | 26 |
| `src/farmbench/engine/farm-security.ts#theftExposureFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | 45 |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | yes | 8 |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | 2 |
| `src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor` | yes | yes | yes | 4 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |

## Source files cited

- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/infrastructure-service.ts` — present
- `src/farmbench/engine/farm-security.ts` — present
- `src/farmbench/engine/power-system.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/scoring-nav-helpers.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/housing.ts` — present
- `src/farmbench/engine/finance/transfers-night.ts` — present
- `src/farmbench/engine/finance/structure-wear-night.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/housing.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present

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
| `README.md`, `CHANGELOG.md` | yes |

## Prior-artifact cross-checks (not current evidence)

The following prior audit findings for sibling infrastructure entities were
re-checked against today's `src/` and are still present in the shared helpers
the gate uses (recorded here as `committed-artifact`, not as proof of current
behaviour):

- `daysUntilDue` naive/clamped — `prompt_results/entity-readiness/infrastructure/lane/findings-and-fixes.md` (LANE-06), `.../fence/findings-and-fixes.md` (FENCE-08), `.../ditch/findings-and-fixes.md` (DITCH-07).
- `field.infrastructureServiceFactor` has no live reader — `.../lane/findings-and-fixes.md` (LANE-05).
- Buffer/construct issues — `.../fence/findings-and-fixes.md` (FENCE-04/05/06/07).

## Summary

- Anchors checked: 28
- Missing anchors: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes: 0
- Evidence classes present: `source-verified` (all current claims), `committed-artifact` (prior-report cross-check only)


---

## Implementation verification (2027-01-02)

Exact commands run against the current working tree and their results.

| Command | Result |
|---|---|
| `bun test tests/unit/gate-entity-readiness.test.ts` | **pass** — 20 tests / 63 expect() calls, 0 fail |
| `bun test tests/unit/fence-entity-readiness.test.ts tests/unit/ditch-entity-readiness.test.ts` | **pass** — 45 tests, 0 fail (shared-helper regressions still green) |
| `bun test tests/unit/engine/gate-access-projection.test.ts tests/unit/final-assets-infrastructure.test.ts` | 12 pass, 1 fail — the one failure is a pre-existing `generatorUsable` assertion unrelated to gate changes (no gate file touched the power seam) |
| `bunx biome check src/farmbench/engine/farm-security.ts src/farmbench/engine/infrastructure-service.ts src/farmbench/engine/infrastructure-assets.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/observe-alerts.ts tests/unit/gate-entity-readiness.test.ts` | **pass for changed code** — 0 errors, 22 pre-existing warnings (unused imports / shadowing in shared files) |
| `lat check` | 328 pre-existing diagnostics across the shared tree (other in-flight work); no new gate-attributable code-mention error beyond the untracked test-file mention |

### Finding closure evidence

- GATE-01: `tests/unit/gate-entity-readiness.test.ts › GATE-01` (2 tests)
- GATE-02: `GATE-02` (2 tests) — healthy gate lowers theft factor, failed gate
  raises it, expected avoided loss ≥ 10,000c/yr
- GATE-03: `GATE-03` (2 tests) — monthly wear lowers condition, day-1 unchanged
- GATE-04: `GATE-04` — status/`assets`/`gates` share a signed countdown
- GATE-05: `GATE-05` — construct completion +10 once, notice, replay no-op
- GATE-06: `GATE-06` — `constructAvailable:false` / `constructEnablingTool:'buy_machine'`
- GATE-07: `GATE-07` — failed field-scoped gate lowers persisted field factor
- GATE-08: `GATE-08` (2 tests) — `FIELD_BLOCKED_BY_GATE`, scheduler pause,
  construct exempt, repair clears, unscoped gate pasture-only
- GATE-09: `GATE-09` — re-inspect failed gate stays failed with no second −15
- GATE-10: `GATE-10` — `PASTURE_ASSET_FAILED` carries id/kind/enabling tool
- GATE-11: `GATE-11` — dispose restores field factor to 1
- GATE-12: `GATE-12` — inspection-due medium, constructed mapped, failed-gate high
- GATE-13: `GATE-13` — assets row exposes overdue/serviceFactor/enabling/lastInspected
- GATE-14: `GATE-14` — year-scoped inspection stamp
- GATE-15: `GATE-15` — realized failed-gate uplift 0.06, healthy 0
- GATE-16: `GATE-16` — runoff stamps still cap flood loss at 15%

### Not run (per task constraints)

Whole-repo `bun run types`, full test suite, builds, and golden/reference
regeneration were not run. No committed golden artifact was recomputed.
