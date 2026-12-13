# Findings and fixes - multi-year climate regime

Prompt: `prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md`
Output: `prompt_results/agent-environmental-readiness-v2/multi-year-climate-regime-farmer/`
Counts: **0 Critical, 1 High, 4 Medium, 3 Low**. Runtime: not re-probed.

Ids C-01..C-06 are kept from the matching audit because `docs/issue-registry.json` references them
by id; C-07 and C-08 are new this pass.

---

## C-01 - No planning tool or forward outlook consumes the regime

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`
  climate entry (`advanced-systems.ts:2697-2728`); no `state.climate` consumer in `get_crop_guide`,
  `plant_field`, `get_field_status` or the advisor.
- **Why:** the regime is observable but not actionable. An agent can read `get_climate`, yet every planning surface ignores it and `history` goes backwards only. For a lens whose whole point is the multi-year baseline, the agent has no structured way to project coming years, map a regime to crop/timing advice, or see which decisions the regime changed.
- **Exact fix:** add a read-only `get_climate_outlook` (or extend `get_climate` with `years: N`) that projects `climateRegimeSequence(seed, N, catalog, variableRegimeEnabled)` for coming years, and add a regime block to `get_crop_guide`/`get_field_status` naming the active regime, its wet/normal/dry label and the crops whose planting windows or water demand fit it. Keep it advisory - never auto-change a planting.
- **Positive regression scenario:** in a drought year the outlook reports `drought` for the current and likely following year, and the crop guide flags drought-tolerant options and a shortened water budget.
- **Negative regression scenario:** in a neutral year the outlook returns neutral and the guide block is neutral; no state mutation, no extra RNG draw, and no golden hash change.

---

## C-02 - `weatherYearFor`, `weatherYear` and `climateRegimeSequence` have no production caller

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/weather.ts:1672-1700` (year helpers) and `:1051-1075` (the sequence).
- **Why:** these helpers express "a whole year of regime-aware weather" and "a coherent multi-year sequence", but a repo-wide search finds only definitions and test callers; the live path resolves one day at a time through `weatherForStateRead`. A change there cannot affect a run, and tests may exercise a path the engine does not use.
- **Exact fix:** route a real caller through them (the `get_climate_outlook` above can use `climateRegimeSequence`; a `get_weather_year` advisory could use `weatherYearFor`), or mark them explicitly as test/advisory helpers with a `@lat` note that `weatherForStateRead` is the live authority.
- **Positive regression scenario:** after wiring, changing `coherentRegimeSequence` changes the outlook output, proving the path is live.
- **Negative regression scenario:** no daily weather read changes; the scored year's golden hash is unchanged because the new surface is advisory.

---

## C-03 - Whiplash suppression loses heat/cool identity

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/weather.ts#climateToWeatherRegime`
  (`weather.ts:1035-1042`), `#advanceClimateState` (`:1255-1271`);
  `src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence` (`:95-109`).
- **Why:** the coherence test operates on wet/normal/dry only. `heat -> dry` and `cool -> wet` mean `drought -> heat` (dry -> dry) is never suppressed even though the baseline jumps, `wet -> cool` is never suppressed, and `wet -> heat -> wet` *is* suppressed to neutral even though heat is a temperature regime, not a drought. The live path and the test-only sequence helper can also differ (history-based vs array-based).
- **Exact fix:** keep a two-dimensional label `{ precip: wet|normal|dry, temp: hot|normal|cool }` and define whiplash as a flip on the precipitation dimension only (or explicitly allow heat/cool flips); apply the same function in `advanceClimateState` and `coherentRegimeSequence`.
- **Positive regression scenario:** `drought -> heat -> drought` is suppressed while `heat -> neutral -> cool` is not treated as a wet/dry whiplash.
- **Negative regression scenario:** `drought -> neutral -> wet` is still suppressed exactly as today, and a seed with no whiplash triple returns identical regimes and hashes.

---

## C-04 - Catalog regime probabilities sum to 0.90

- **Severity:** Medium
- **Evidence class:** source-verified + committed-artifact
- **Location:** `src/farmbench/catalog/data/climate/regimes.json` (six `annual_probability` values:
  0.5 + 0.12 + 0.1 + 0.08 + 0.06 + 0.04); `src/farmbench/engine/weather.ts#climateRegimeForYear`
  fallthrough at `weather.ts:1025`; `src/farmbench/catalog/climate.ts#parseClimateCatalog`
  (`catalog/climate.ts:22-46`).
- **Why:** cumulative banding silently treats the leftover 0.10 as neutral. Neutral is realized ~0.60 (plus the variable band when disabled, ~0.64) rather than the published 0.50, every other regime is diluted, and a future catalog typo (0.5 -> 5.0 or a dropped row) would not fail validation.
- **Exact fix:** in `parseClimateCatalog`, assert `abs(sum - 1) <= 1e-9` (or normalize explicitly and record it), reject probabilities outside 0..1, and in `climateRegimeForYear` make the final fallthrough the last catalog regime rather than an implicit neutral.
- **Positive regression scenario:** realized regime frequencies over many year indices match the catalog bands within sampling error; a catalog with a 0.95 sum throws at load.
- **Negative regression scenario:** the default catalog loads and a seed's year-0 regime is unchanged if it falls inside an unchanged band; no RNG coordinate changes.

---

## C-05 - Stale `get_climate` description

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:2706` versus
  `src/farmbench/engine/weather.ts#advanceClimateState` (`weather.ts:1224-1275`).
- **Why:** the description promises an "empty regime when the run is still in neutral year zero", but year zero now receives a real catalog-backed regime by design.
- **Exact fix:** reword to "returns the active regime (year zero draws a real catalog regime); history is bounded to the last 12 expired regimes."
- **Positive regression scenario:** the description matches output at day 1.
- **Negative regression scenario:** no data shape changes.

---

## C-06 - Two regime appliers with separate multiplier tables

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/weather.ts#applyClimateRegime` (`weather.ts:1354-1421`) and
  `#applyClimateRegimeState` (`:1927-1967`); `REGIME_SOLAR_WIND` (`:2074-2086`); shape assertion
  (`:1139-1169`).
- **Why:** the fallback switches on kind with its own precipitation/ET/solar/wind literals, while the persisted path uses catalog-shape fields plus `REGIME_SOLAR_WIND`; the assertion checks `CLIMATE_REGIME_SHAPE` only, not `REGIME_SOLAR_WIND`, so solar/wind multipliers can drift unnoticed. ET is scaled 1.25x in the fallback drought branch but the persisted record has no ET field.
- **Exact fix:** route the fallback through `applyClimateRegimeState` by constructing a shape record from the catalog definition, extend the assertion to `REGIME_SOLAR_WIND`, and delete the switch.
- **Positive regression scenario:** a drought day has identical precipitation/ET/solar/wind whether or not climate state is persisted.
- **Negative regression scenario:** neutral days are byte-identical and the heat-spike draw is taken once.

---

## C-07 - The multi-year reference lens is a synthetic yield patch

- **Severity:** Medium
- **Evidence class:** committed-artifact
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropLens`
  (`lifecycle-drivers-environmental.ts:528-542`), spec at `:879-882`, `#cropTransform` (`:312-321`),
  `#pairedCropStand` (`:283-310`); `docs/reference/scripted-year-baseline.json`.
- **Why:** the multi-year lens patches the first field's stand to 170 bu versus 60 bu. It never changes the regime, the seed, the weather path or management, is not marked `proxy: true`, and a 365-day run would only see one regime anyway. The committed artifact records `deltaCents: 1760000` for seed 3, which is the NAV of the yield difference.
- **Exact fix:** mark the spec `proxy: true` and rename the seam, or build a paired regime lens (same state; one arm plants a regime-appropriate crop/timing, one a fixed default) through the real agronomy path, and add a two-year reference run so persistence is exercised.
- **Positive regression scenario:** the paired lens shows a non-zero NAV delta only when the regimes differ, and a drought-adapted plan beats a fixed plan in a drought seed while losing in a wet seed.
- **Negative regression scenario:** with identical regimes both arms hash identically and the delta is 0.

---

## C-08 - Suppressed regime carries a non-catalog regime id

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/weather.ts#advanceClimateState` (`weather.ts:1263-1271`);
  catalog row `climate-normal` in `src/farmbench/catalog/data/climate/regimes.json`;
  `src/farmbench/tools/registry/advanced-systems.ts:2710-2714` (definition lookup by `regimeId`).
- **Why:** when whiplash suppression replaces the candidate with neutral, it writes `regimeId: 'climate-neutral'`, but the catalog's neutral row is `climate-normal`. `get_climate` looks the definition up by `regimeId`, so it returns `definition: null` in exactly those years even though a neutral catalog definition exists.
- **Exact fix:** use the catalog neutral id (or `catalog.regimes.find(r => r.kind === 'neutral')?.id`) when writing the suppressed record.
- **Positive regression scenario:** a suppressed year's `get_climate` returns the neutral catalog definition.
- **Negative regression scenario:** unsuppressed years keep their existing ids and definitions.
