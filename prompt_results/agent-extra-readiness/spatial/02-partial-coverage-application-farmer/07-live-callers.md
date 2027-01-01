# Live callers

## Scope

Trace live callers of the four deposit helpers; are they reached from a tool-driven work order, or
only from tests?

## Caller chains (source-verified, `src/farmbench`)

| Helper | Call sites | Live path | Status |
|---|---|---|---|
| `applyFertilizerToZones` | `crop-zone-commit.ts:1865` | `fertilise_field` → `createFertilizerWorkOrder` → work order → `scheduler/index.ts` → `newlyCompletedZones` → `applyZoneDECommit` (`case 'fertilize'`) → `applyFertilizerToZones` | **Live** (zone-scoped only) |
| `applySprayToZones` | `crop-zone-commit.ts:1897` | `spray_field` → order → `applyZoneDECommit` (`case 'spray'`) → `applySprayToZones` | **Live** (zone-scoped only) |
| `applyManureToZones` | `crop-zone-commit.ts:231` (`applyPenManureZoneSpread`) | `applyZoneDECommit` `case 'manure_soil'` → `applyPenManureZoneSpread` → `applyManureToZones`. **No producer of `manure_soil` effectData exists in `src/`**; `penManureZoneSpread` has no other caller. | **No tool-driven caller (unreachable)** |
| `bufferMaskBlocked` | none | — | **Dead** (declaration + unit test only) |
| `sprayDamageForDeposit` | `spatial-nutrients-spray-health.ts:749` (`sprayOutcomeForCell` → `applySprayToZones`); `crop-operations.ts:1222` (whole-field spray) | Zone + legacy field spray settlement | **Live** |
| `spreadPestZoneToZone` | `crop-zone-commit.ts:2214/2223` (`applySpilloverProducer`) | Called by all `applyZoneDECommit` branches on zone completion. Scheduler call passes no `seed`. | **Live** (commit-only, seed-independent) |
| `workedFraction` (coverage) | `scheduler/work-orders.ts:1308`; `coverage.ts:215` | Mask-vs-`doneAcres` cross-check in `advanceWorkOrder` | **Live** (audit only; not a deposit input) |
| `coverageCappedRate` | `spatial-nutrients-spray-health.ts:549,829,1044` | Called by all three zone deposit kernels, but the live `workedFraction` fed in is always 1 | **Live call, inert effect** |
| `buildObservation` | `tools/registry/observe.ts:350`; runner | Agent Morning/Evening view | **Live** |

## Caller detail

```
fertilise_field (tools/registry/field-work.ts:598)
  → createFertilizerWorkOrder (tools/registry-work-orders.ts:1407)
  → createOperationWorkOrder (order.operation = 'fertilize', zones [...])
  → scheduler/index.ts:1162 applyZoneDECommit
      → applyFertilizerToZones (crop-zone-commit.ts:1865)  [workedFraction from zoneProgress/100]
      → queueZoneRasterDeltas → queueZoneCommitDelta
  → grid-tick.ts applyZoneCommitDeltas (zone strips)
```

```
apply_manure (tools/registry/manure.ts:842)
  → applyManure (mutates field.soil only; no zoneSoils, no queueZoneCommitDelta)
```

## Findings

- `bufferMaskBlocked` has no live caller and must not be described as an enforced setback.
- `applyManureToZones` is not reachable from any public tool; the public manure tool bypasses it and
  writes the wrong soil pool for zoned fields.
- The `workedFraction`/`coverageCappedRate` seam exists on the kernel API and in unit tests
  (`tests/unit/engine/p1-spatial-realism.test.ts`, `spatial-nutrients-spray-health.test.ts`) but the
  live `advanceWorkOrder`/`applyZoneDECommit` chain always supplies 1.
- `applyFertilizerToZones` and `applySprayToZones` are genuinely wired to tool-driven work orders and
  settle on the zone; the two helpers are not test-only.

## Evidence

- `source-verified`: `rg` over `src/farmbench` (see `verification.md` table), plus the call-site files
  above; `tests/unit/engine/p1-spatial-realism.test.ts`,
  `tests/unit/engine/spatial-nutrients-spray-health.test.ts`,
  `tests/unit/engine/integration-handoff.test.ts` for the test-only coverage.
- `runtime-probed`: `probes/probe-02-coverage-truth.seed1.ts` (live zone fertilize commit),
  `probes/probe-04-manure-and-buffers.seed1.ts` (live `apply_manure`).

## Outcome

**Mixed.** Fertilizer and spray deposit helpers are live from tool-driven work orders; the manure
zone helper is unreachable and the buffer mask helper is dead.

**Post-implementation (2026-12-31): fixed.** `applyManureToZones` is reachable from the
`spread_pen_manure` tool work order; `bufferMaskBlocked` is called by `applySprayToZones`; and
`workedFraction`/`coverageCappedRate` are now live mask-derived inputs.

