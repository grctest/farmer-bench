# Partial-coverage application farmer — readiness audit index

Scope: one narrow systems lens — **half-field applications burn locally, spread pests and respect buffers**. Fixed-seed (`--seed 1`) persona via public tools, no live model provider. Variety trading, grain marketing, livestock and irrigation hardware are out of scope except where a partial application changes them.

## Evidence conventions

- **[source-verified]** = exact file/symbol plus live caller chain in the current tree.
- **[runtime-probed]** = command/probe actually run (`/tmp/opencode/fb020-probes/`, Bun 1.4.5). Pre-existing files in this folder were treated as stale hypotheses and re-verified.

## Probes actually run

| Probe | Observed |
|---|---|
| `pure.ts` | `workedFraction([1,1,0,0]) = 0.5`; `coverageCappedRate(2, 0.5) = 1`; `sprayDamageForDeposit` at 2× label = 0.2, at 1.2× = 0; `bufferMaskBlocked(20,30) = true`, `(40,30) = false`; `spreadPestZoneToZone` moved 0.2 → 0.2005 with a strong seeded draw, 0.2 → 0.2 with a weak one |
| `state2.ts` | realism 1 m Night tick closed 52 chunks, wrote `gridQuality`; 1 m grid = 161,800 cells / 52 chunks |
| `bun run farmbench run --seed 1` | 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` |

## Stage documents

1. [Orientation](01-orientation.md) — coverage masks, zone acreage and setback geometry in tool reads.
2. [Coverage truth](02-coverage-truth.md) — rasterization of a half-field pass and mask reuse.
3. [Local nutrient deposit](03-local-nutrient-deposit.md) — `applyFertilizerToZones` at half coverage.
4. [Manure and buffers](04-manure-and-buffers.md) — `applyManureToZones` and `bufferMaskBlocked`.
5. [Spray damage and pests](05-spray-damage-and-pests.md) — local spray burn and inter-zone pest spill.
6. [Weather coupling](06-weather-coupling.md) — per-cell weather and downwind drift exposure.
7. [Live callers](07-live-callers.md) — the four deposit helpers traced from work orders.
8. [Evidence and settlement](08-evidence-and-settlement.md) — seeded-season observability.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — zone applications write `zoneSoils` but no production code writes those N/P/K deltas into the grid rasters that drive per-cell burn/deposit, so a "worked half burns locally" claim cannot hold through tools.
2. **F2 (High)** — `coverageCappedRate(2, 0.5) = 1`: a double-rate half-field pass is scaled back to full label rate on the covered half, so the persona's over-rate local burn is deliberately neutralized.
3. **F3 (Medium)** — `bufferMaskBlocked` has zero callers; setback enforcement in `applyManureToZones` goes through `manureSetbackCheck` efficacy instead, so the published per-cell buffer mask is advisory/dead.

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary: `lat.md/spatial-internals.md#Cell nutrient and spray health`, `#Coverage masks`, `lat.md/weather.md#Field weather`, `lat.md/scheduler.md#Coverage and zones`, `#Coverage encoding and zone commits`, `lat.md/simulation.md#Tick ordering`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/environmental-systems.md#Manure application`.
