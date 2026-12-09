# Findings and fixes — transplant-chill establishment farmer

Counts: Critical 0, High 0, Medium 1, Low 2.

## FB-TC-01 [Medium] — `transplantWeatherFactor` is coarse and regime-blind

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/transplants.ts:342-351`.
- **Why:** Night minimum is mapped to only three outcomes (`<=0 C → 0.9`,
  `<=5 C → 0.95`, else `1`), so a hard freeze and a light chill are nearly the
  same, and the response is flat above 5 C. It also calls
  `weatherForRunDay({seed, day, yearIndex})` without the run's climate regime,
  unlike the agronomy path (`agronomy.ts:1220-1225`), so under any non-default
  regime the transplant chill is priced from the wrong weather.
- **Exact fix:** Pass the resolved climate regime (and `growingSeasonShiftDays`)
  into `transplantWeatherFactor`, and replace the bands with a continuous curve,
  e.g. `clamp(1 - Math.max(0, 5 - tMinC) * 0.03, 0.7, 1)`. Thread the regime from
  `useTransplantBatch`'s caller in `crop-animal-expansion.ts`.
- **Re-verified:** `transplantWeatherFactor` still maps `tMinC` to 0.9/0.95/1 and still calls
  `weatherForRunDay({ seed, day, yearIndex })` without `climate`
  (`src/farmbench/engine/transplants.ts:342-351`); the factor is still applied at hand-off
  (`:389-395`, folded into `transplantBonusPct` at `:400-413`) (source-verified).
- **Improved fix:** `useTransplantBatch` already receives the full `state`, so pass
  `state.climate` directly as `climate` instead of threading it from the registry caller. Be
  precise about the consequence: without `climate`, `resolveWeatherForDay` still re-derives the
  year's regime *kind* via `climateRegimeForYear` (`weather.ts:1953-1961`), but it loses the
  persisted regime's severity, whiplash suppression and multi-year duration
  (`weather.ts:1130-1186`, `:1871-1925`). The fix should also use the night temperature of the
  planting tick rather than the hand-off day if the batch is planted later.
- **Positive regression:** `tMinC = -4` under a cold regime → notably lower
  factor than `tMinC = 4`, and lower than the same day under the default regime.
- **Negative regression:** `tMinC = 10` → exactly 1 under every regime.

## FB-TC-02 [Low] — Observation exposes only counts and health, not the chill factor

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/transplants.ts:474-527`,
  `:390-395`.
- **Why:** The agent is told a batch is ready but not the night temperature or
  the factor that hand-off will apply, so the chill cost is unpredictable from
  the readout.
- **Exact fix:** Include `weatherFactor` and the resolved `tMinC` in the batch
  readout returned to the agent before hand-off.
- **Re-verified:** the greenhouse batch readout still lists only ids, cells, health and ready windows
  (`tools/registry/greenhouse.ts:254-266`); the factor and `tMinC` are still computed only inside
  hand-off (`transplants.ts:342-351`, `:390-395`) (source-verified). Valid fix.
- **Positive regression:** cold night → readout shows factor < 1.
- **Negative regression:** warm night → readout shows factor 1.

## FB-TC-03 [Low] — No fixed-seed cold-vs-warm counterfactual

- **Evidence class:** source-verified (absence); economics not re-probed.
- **File/symbol:** repo-wide; value via `src/farmbench/engine/scoring.ts#computeNav`.
- **Why:** The yield/cash loss claim cannot be checked without paired seeded
  seasons, which were not authorized.
- **Exact fix:** Add a scripted pair (same seed, hand-off on a cold vs a warm
  night) reporting population, yield and NAV delta.
- **Re-verified:** no paired cold-vs-warm comparison exists; the only test callers are single-day
  unit calls (`tests/unit/v6-domain-night.test.ts:294`, `tests/harvest-context.test.ts:257`) -
  source-verified absence. The path to NAV is still `transplantHealthPct` → planter population
  (`crop-completion.ts:922-934`) → `yieldPotential` (`crop-zones.ts:495-502`) → value
  (`scoring.ts:777#computeNav`) (source-verified). Valid fix; economics remain runtime-only.
- **Positive regression:** cold hand-off run NAV < warm run NAV.
- **Negative regression:** identical weather → identical results.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| FB-TC-01 | Confirmed | Coarse bands and missing `climate` verified (`transplants.ts:342-351`); fix improved to pass `state.climate` directly and to state the real mismatch (severity/whiplash/multi-year state, not the regime kind). |
| FB-TC-02 | Confirmed | Batch readout has no factor/`tMinC` (`greenhouse.ts:254-266`). |
| FB-TC-03 | Confirmed | No paired counterfactual; economics not re-probed. |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new. No runtime was re-probed (seed 42,
current ruleset, "standard diversified farm", 365 days).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB-TC-01 | Medium | OPEN | Still three bands 0.9/0.95/1 and `weatherForRunDay({ seed, day, yearIndex })` without `climate` (`transplants.ts:347-350`); the factor is still applied at hand-off (`:390-395`). No register fix. |
| FB-TC-02 | Low | OPEN | The batch readout still lists only ids, cells, health and ready windows (`greenhouse.ts:254-266`); `weatherFactor`/`tMinC` are still computed only inside hand-off (`transplants.ts:347-350`, `:390-395`). |
| FB-TC-03 | Low | OPEN | No paired cold-vs-warm counterfactual exists in `runner` (no transplant lens); only single-day unit callers exist, so the economic delta still needs a run. Add a scripted pair reporting population, yield and NAV. |

Counts: 3 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 0 deferred, 3 open, 0 needs-runtime.
<!-- closure-pass:end -->
