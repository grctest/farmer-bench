# Findings and fixes - 19 multi-year-climate-regime

Ranked Critical / High / Medium / Low. Counts: **Critical 0, High 2, Medium 3, Low 2**.

---

## F19-1 - `weatherYearFor` is dead code

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/weather.ts:1640-1659`
- **Why it matters:** It is the only helper that builds a full regime-aware
  year path, and grep finds no caller in `src/`. The multi-year weather read
  the prompt asks for is therefore not reachable; only per-day reads are.
- **Exact fix:** Wire it into the climate outlook (stage 1) or a runner script,
  or delete it and its export from `public/engine.ts`.
- **Regression scenarios:**
  - Positive: a caller builds a year path for a persisted drought regime and
    the totals differ from neutral.
  - Negative: removing it leaves no unused export warning.
- **Re-verified:** `src/farmbench/engine/weather.ts:1640-1659` (source-verified); grep over
  `src/farmbench` still finds only the definition (no caller).
- **Improved fix:** the "delete its export from `public/engine.ts`" half is a wrong target -
  `weatherYearFor` is not exported there (only `weatherYear` is,
  `src/farmbench/public/engine.ts:898`, `src/farmbench/public/engine-production.ts:98`). Either
  wire the helper into the climate outlook, or delete it locally.

## F19-2 - No regime control on the public tool surface

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/advanced-systems.ts:2359-2390`
  (`get_climate` is the only climate entry).
- **Why it matters:** The agent can read the regime but cannot set, force or
  reset it; an evaluator cannot stage a wet/dry scenario without editing run
  config. Stage 5 of the prompt ("regime controls reachable") fails.
- **Exact fix:** Add an authorized `manage_climate` tool with `force`/`reset`,
  or document explicitly that regimes are exogenous and unchangeable.
- **Regression scenarios:**
  - Positive: forcing `drought` changes subsequent `get_climate` and daily
    weather.
  - Negative: an unauthorized caller is rejected without state change.
- **Re-verified:** `src/farmbench/tools/registry/advanced-systems.ts:2359-2390` (source-verified) -
  `get_climate` is still the only climate tool entry (`:2565`); no force/reset action exists.

## F19-3 - Two regime-response authorities disagree

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/weather.ts:1309-1354`
  (`applyClimateRegime`, drought precip x0.35, tMax +2) versus
  `weather.ts:1058-1106` (`CLIMATE_REGIME_SHAPE`, drought precip 0.7,
  temperature +1.5) and `:1871-1925` (`applyClimateRegimeState`).
- **Why it matters:** The same drought roughly doubles its rainfall impact on
  the no-persisted-state path compared with the persisted path. Read paths can
  disagree, and P&L comparisons are not comparable.
- **Exact fix:** Make `applyClimateRegime` delegate to
  `applyClimateRegimeState` using the catalog shape, or remove it.
- **Regression scenarios:**
  - Positive: both paths return the same daily record for a drought regime.
  - Negative: neutral is unchanged.
- **Re-verified:** `src/farmbench/engine/weather.ts:1309-1354` (hard-coded drought `precipMm *= 0.35`,
  `tMaxC += 2`), `:1059-1106` (catalog shape 0.7 / +1.5) and `:1871-1925`
  (persisted path, scaled by `severity` 0.6-1.0) (source-verified). The persisted path's applied
  drought precipitation is therefore 0.70-0.82x, versus 0.35x on the no-state path.

## F19-4 - Whiplash suppression cannot see heat/cool swings

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/calibrated-weather.ts:95-128`
  with the projection at `src/farmbench/engine/weather.ts:1016-1030`.
- **Why it matters:** `heat` maps to `dry` and `cool` to `wet`, so a heat year
  followed by a cool year is a large temperature swing that never triggers
  whiplash suppression (which only rejects dry->wet->dry / wet->dry->wet).
- **Exact fix:** Run the whiplash test on the temperature dimension too, or
  treat heat->cool and cool->heat as whiplash pairs.
- **Regression scenarios:**
  - Positive: a heat,cool,heat sequence is suppressed.
  - Negative: a drought,drought sequence is untouched.
- **Re-verified:** `src/farmbench/engine/calibrated-weather.ts:95-128` and
  `src/farmbench/engine/weather.ts:1016-1030` (source-verified) - the whiplash test only inspects
  wet/normal/dry labels, with `heat` mapped to `dry` and `cool` to `wet`.

## F19-5 - Double whiplash suppression on different inputs

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/weather.ts:1033-1056`
  (`climateRegimeSequence`) and `:1226-1241` (`advanceClimateState`).
- **Why it matters:** The sequence pass indexes a fresh per-year draw by
  `clock.yearIndex`; the history pass uses persisted regimes. A multi-year
  regime makes the index skip years, so the two passes see different triples
  and can coerce a regime to `neutral` incorrectly.
- **Exact fix:** Keep one suppression authority (persist the sequence and index
  by absolute year, or suppress only against history).
- **Regression scenarios:**
  - Positive: a forced 3-year drought followed by wet yields the sequenced
    result once.
  - Negative: single neutral years are unchanged.
- **Re-verified:** `src/farmbench/engine/weather.ts:1033-1056` (sequence pass) and `:1226-1241`
  (history pass) (source-verified) - both suppression passes are still applied to different inputs.

## F19-6 - Variable band reuses the band draw to pick a kind

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/weather.ts:988-1002`
- **Why it matters:** `concrete[floor(draw * concrete.length)]` is correlated
  with the band-selection draw, so the concrete-kind distribution is not
  uniform; early return for disabled variable also shifts later bands.
- **Exact fix:** Draw an independent uniform for the concrete pick and resolve
  `variable` after the band loop.
- **Regression scenarios:**
  - Positive: concrete kinds are uniformly distributed across many seeds.
  - Negative: disabling variable still yields `neutral` for the variable band.
- **Correction (enhancement pass):** with the shipped catalog the `variable` band is the *last*
  band (cumulative 0.86-0.90), so `Math.floor(draw * concrete.length)` is always 3: the variable
  band always resolves to the last concrete kind (`cool`), not merely a non-uniform mix
  (`src/farmbench/engine/weather.ts:988-1002`; `catalog/data/climate/regimes.json`).
  Also, because `variable` is last there are no later bands to shift when it is disabled - the
  early return only turns that 4% band into `neutral` (the catalog probabilities sum to 0.9, so
  there is already a 10% neutral tail). The general-case ordering concern stands for a reordered
  catalog.

## F19-7 - No outlook or decision support

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/advanced-systems.ts:2369-2388`
- **Why it matters:** The deterministic multi-year sequence is available in
  code but not published, and there is no crop-suitability hint, so the agent
  cannot plan for the multi-year edge the prompt describes.
- **Exact fix:** Add an `outlook` field from `climateRegimeSequence` and a
  small suitability table.
- **Regression scenarios:**
  - Positive: `get_climate` reports the next three years consistent with
    advancing state.
  - Negative: the active regime payload is unchanged.
- **Re-verified:** `src/farmbench/tools/registry/advanced-systems.ts:2369-2388` (source-verified) -
  the payload still has no outlook/suitability field.

---

## Enhancement pass summary

- F19-1: **Confirmed** - `weather.ts:1640-1659`, no caller; fix corrected (no public export to delete).
- F19-2: **Confirmed** - `advanced-systems.ts:2359-2390`.
- F19-3: **Confirmed** - `weather.ts:1309-1354` vs `:1059-1106`/`:1871-1925`.
- F19-4: **Confirmed** - `calibrated-weather.ts:95-128`; `weather.ts:1016-1030`.
- F19-5: **Confirmed** - `weather.ts:1033-1056`; `:1226-1241`.
- F19-6: **Corrected** - the variable band is degenerate (always `cool`), not just non-uniform;
  no later bands exist to shift with the shipped catalog.
- F19-7: **Confirmed** - `advanced-systems.ts:2369-2388`.
- Counts: confirmed 6, corrected 1, invalidated 0, new 0. Verdict unchanged: Partially functional.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F19-1 | High | DUPLICATE | prompt_results/agent-environmental-readiness-v2/rainfall-regime-farmer/findings-and-fixes.md#F-2 — the same dead `weatherYearFor` helper (`src/farmbench/engine/weather.ts:1640-1659`, no caller) and missing season-scale read. |
| F19-2 | High | DUPLICATE | prompt_results/agent-environmental-readiness-v2/drought-heat-at-bloom-farmer/findings-and-fixes.md#F34-01 — the same missing regime control; `get_climate` is still the only climate tool (`src/farmbench/tools/registry/advanced-systems.ts:2516-2547`), no force/reset anywhere. |
| F19-3 | Medium | DUPLICATE | prompt_results/entity-readiness/energy/wind-turbine/findings-and-fixes.md#NEW-01 — the same two-weather-authority split: `applyClimateRegime` hard-codes drought 0.35x/+2 °C (`weather.ts:1309-1354`) while `applyClimateRegimeState` uses catalog shape x severity (`:1871-1925`, shape 0.7/+1.5 at `:1078-1084`). |
| F19-4 | Medium | OPEN | `isWhiplashSequence` still inspects only wet/normal/dry (`src/farmbench/engine/calibrated-weather.ts:95-128`); `heat`->`dry` and `cool`->`wet` (`weather.ts:1016-1023`) so heat->cool is never suppressed. No register fix. |
| F19-5 | Medium | OPEN | Both suppression passes still run on different inputs: sequence pass on a fresh per-year draw indexed by `yearIndex` (`weather.ts:1033-1056`), history pass on persisted regimes (`:1226-1241`). No register fix. |
| F19-6 | Low | OPEN | `climateRegimeForYear` still reuses the band `draw` to pick the concrete kind (`weather.ts:988-1002`); with the shipped catalog `variable` is the last band (0.86-0.90), so `floor(draw*4)` is always 3 -> `cool`, contradicting `lat.md/weather.md:49` ("variable deliberately resolves to neutral" for the enabled path). |
| F19-7 | Low | OPEN | `get_climate` payload still has no `outlook` or suitability field (`src/farmbench/tools/registry/advanced-systems.ts:2534-2543`), though `climateRegimeSequence` is deterministic. No register fix. |

Counts: 7 dispositioned - 0 fixed, 3 duplicate, 0 by-design, 0 deferred, 4 open, 0 needs-runtime.
<!-- closure-pass:end -->
