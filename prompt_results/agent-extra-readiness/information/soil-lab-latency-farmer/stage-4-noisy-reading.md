# Stage 4 - Noisy reading

Do `interpolateSoilTestIdw` and sampling conditions change the reported value?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | composite analytes in `get_soil_report`; `idwSurface` for grid tests |
| Reachable | yes | `precision_grid` only for IDW |
| Executed | yes | `interpolateSoilTestIdw(...)` (`src/farmbench/tools/registry/observe.ts:965-972`) |
| Effective | yes for noise | `uncertaintyMultiplier` scales sampling CV (`src/farmbench/engine/soil-test.ts:383-384`, `:895-901`) |
| Observable | yes | `uncertaintyMultiplier`, `warnings`, `idwSurface` (`observe.ts:1010-1059`) |
| Settled/durable | analytes persisted on composites | `soil-test.ts:404-415` |
| Repeatable | yes | seeded log-normal draws (`soil-test.ts:912-929`) |

## Trace

- `measureComposite` applies mean-preserving log-normal sampling and lab error per composite (`soil-test.ts:770-883`).
- When any warning is present, `uncertaintyMultiplier` doubles the sampling CV (`soil-test.ts:383-384`, `900`).
- Warnings come from `assessSoilTestSamplingConditions` (recent fertilizer/manure < 28 d, WFPS > 0.9, > 50 mm in 7 days) (`soil-test.ts:258-315`).
- IDW: `interpolateSoilTestIdw` is called only for `samplingMode === 'precision_grid'` and only when the result is available (`observe.ts:956-974`); it weighs sample points by 1/distance^2 (`soil-test.ts:1096-1121`).
- Docs: `lat.md/precision-agronomy.md:25`.
- Evidence class: source-verified.

## What is limited

Standard-mode tests expose no interpolated raster at all; IDW is grid-only. Sampling conditions are derived from field state, so an agent cannot directly vary them to see the reading change (see stage 1 and finding SL-2).
