# Verification: realism_v1 deep detail

## Fixed setup

Seed 1, single shipped ruleset, `cellM: 1`, zones and grid on, livestock detail
`individual`, one 365-day attempt.

**Runtime: not re-probed.** No test suite, check chain, dispatcher probe, model
provider or `lat check` was run.

## Verified in source

| Claim | Evidence |
| --- | --- |
| One ruleset; no selector | `engine/run-config.ts:23-53, 210-304`; `lat.md/architecture.md:29-33` |
| 1 m / zones / grid defaults | `engine/run-config.ts:89-93, 119-131` |
| `livestockDetail` ignored | `engine/run-config.ts:135-147, 243`; callers `facade.ts:154-156`, `runner/scripted.ts:255-257` |
| Canonical 16-slot order | `engine/tick.ts:33-50` |
| Divergence guard by name | `engine/tick.ts:87-120, 127-163` |
| Zone factor composes to legacy | `scheduler/zone-commit.ts:54-57, 105-118` |
| Idempotent zone commit | `scheduler/zone-commit.ts:71-80` |
| Mask caps and invariants | `lat.md/scheduler.md:33-41`; `scheduler/work-orders.ts` |
| Per-head caps | `engine/livestock-cohorts.ts:65-81, 96-104, 238-...` |
| Head draws year-addressed | `engine/livestock-cohorts.ts:134-159` |
| No pruning of terminal rows | `engine/livestock-value.ts:242-265`; `engine/livestock-detail-tick.ts:262-299, 462-505`; `tools/registry/animal-care.ts:755-769` |
| 5,000-row invariant | `engine/state/invariants-advanced-systems.ts:351-357` |
| Grid snapshot hash verify + checksumV2 | `persistence/grid-snapshots.ts:40-114, 163-202, 228-267` |
| Grid delta decode geometry checks | `engine/spatial/grid-tick.ts:1664-1695` |
| NAV single branch | `engine/realism/zone-nav.ts:20-73` |
| Wake/quiet helpers pure | `engine/realism/zone-observation.ts:40-136` |

## Not verified

- No live season with `--years`/zone workloads, so no end-to-end hash compared
  across modes (and no standard mode exists to compare against).
- No runtime measurement of when the 5,000-row invariant would trip (depends on
  turnover; source-only reasoning).
- No LOD downgrade or shard-parity probe.
- No grid delta round-trip executed; only the codec and checksum path were read.

## Queries used

- `grep` over `lat.md` for `realism|zones|grid|cohort|sentinel|CANONICAL_SYSTEM_ORDER|zone commit`.
- `grep` over `src/farmbench` for `parseRulesetId|STANDARD_SPATIAL|REALISM_SPATIAL|resolveLivestockDetail|livestockDetail|CANONICAL_SYSTEM_ORDER|assertSameSystemSet|zoneFactor|applyProportionalFieldEffect|FULL_INDIVIDUAL_TABLE_CAP|SENTINEL_SAMPLE_CAP|ANIMAL_PAGE_LIMIT|encodeRecordFieldDelta|restoreGridSnapshotsForReplay|getGridStatus|getZoneDetail`.
- Targeted reads: `run-config.ts`, `tick.ts`, `zone-commit.ts`, `livestock-cohorts.ts`,
  `livestock-detail-tick.ts`, `livestock-value.ts`, `invariants-advanced-systems.ts`,
  `grid-snapshots.ts`, `grid-tick.ts` (delta region), `realism/zone-nav.ts`,
  `realism/zone-observation.ts`, `zone-fanout.ts`, `observability.ts` (zone detail),
  `grid.ts` tool.

## Evidence summary

The realism stack's determinism and persistence chain is coherent. The failures
are in the boundary around it: an accepted-but-ignored detail option, an
unbounded per-head table facing a hard invariant, a cap that is not enforced on
read, and documentation that still references the retired standard/realism
selector.
