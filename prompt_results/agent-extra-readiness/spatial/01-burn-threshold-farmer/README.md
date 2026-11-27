# Burn-threshold farmer — readiness audit index

Scope: one narrow systems lens — **per-cell burn thresholds match the legacy scalars and never mean-dilute partial coverage**. Fixed-seed (`--seed 1`) persona via the public tool surface; no live model provider. Pest timing, irrigation hardware, marketing and livestock are out of scope except where burn thresholds change them.

## Evidence conventions

- **[source-verified]** = exact file/symbol plus live caller chain in the current tree.
- **[runtime-probed]** = command/probe actually run in this audit (`/tmp/opencode/fb020-probes/`, Bun 1.4.5). The older audit files already in this folder were read only as stale hypotheses; their top finding (grid kernel using local 2.5×/10× burn constants) was re-tested and is **no longer true** in the current source.

## Probes actually run

| Probe | Observed |
|---|---|
| `bun /tmp/opencode/fb020-probes/pure.ts` | N burn ratios 1.0/1.4/1.6/2.5/3.0/5.0 → scalar and grid factor identical (1/1/0.95/0.725/0.6/0.3); `qDayRollup({small:[0.3,1] @10 ac, large:[1,1,1,1] @90 ac})` → zone 0.65, field 0.965; worked-only variant → zone 0.30, field 0.93; `coverageCappedRate(2, 0.5) = 1` |
| `bun /tmp/opencode/fb020-probes/state2.ts` | realism `realism_v1 --cellM 1` cropped field Night tick closed 52 chunks, `qDayByZone {Z-01: 1}`, `gridQuality` written |
| `bun run farmbench run --seed 1` | 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` |

## Stage documents

1. [Orientation](01-orientation.md) — per-cell nutrient/spray/qDay state in `get_field_status` / observation.
2. [Threshold table](02-threshold-table.md) — `spatialNutrientSprayThresholdTable` vs legacy scalar triggers.
3. [Burn evaluation](03-burn-evaluation.md) — `burnFactorsForSoil` in the scalar and grid kernel.
4. [Partial coverage](04-partial-coverage.md) — `workedFraction`, `coverageCappedRate` and mean dilution.
5. [Live callers](05-live-callers.md) — every named helper traced to production or tests.
6. [Ruleset gating](06-ruleset-gating.md) — standard vs realism reachability and doc coverage.
7. [Damage settlement](07-damage-settlement.md) — qDay → quality → NAV.
8. [Evidence and settlement](08-evidence-and-settlement.md) — seeded-year evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — work-order fertilizer/manure never writes the grid nutrient raster: `applyFertilizerToZones` mutates `zoneSoils`, while `layers.nitrogenKgHa` is written only at allocation/seed; per-cell burn therefore runs on static seeded N, not on tool-driven applications.
2. **F2 (High)** — `qDayRollup` averages **all** cells in a zone, including unworked headland: probe `[0.3, 1] → 0.65` zone mean vs `0.30` worked-only, exactly the mean-dilution the lens forbids.
3. **F3 (Medium)** — `spatialNutrientSprayThresholdTable` has no production caller; `burnFactorsForSoil` plus the constants are the real authority, so the published table is an undocumented parallel record.

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary: `lat.md/spatial-internals.md#Cell nutrient and spray health`, `#Level of detail`, `#Coverage masks`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/simulation.md#Tick ordering`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/engine-support.md#Zone commits and spatial health`, `README.md#Rulesets`.
