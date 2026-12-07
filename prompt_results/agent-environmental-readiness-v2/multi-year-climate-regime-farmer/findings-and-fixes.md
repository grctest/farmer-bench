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
