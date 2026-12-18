# Stage 4 — Spell sequencing

**Question.** Does the wet/dry Markov structure hold in play as coherent runs
without day-to-day whiplash — and can the agent read the spell?

**Evidence.** Source-verified; runtime not re-probed.

## Intended design

`lat.md/weather.md#Weather and climate#Daily weather` specifies seasonal
wet-day persistence — `wetAfterWet`/`wetAfterDry` 0.26/0.48 MAM, 0.21/0.42 JJA,
0.18/0.39 SON, 0.15/0.35 DJF — with whiplash suppression by
`calibrated-weather.ts#coherentRegimeSequence` and a real year-zero regime.
`lat.md/weather.md#Climate regimes` separates two authorities: the catalog for
amount/temperature/season shifts and `WET_REGIME_PROBABILITY_MULTIPLIER` for
wet-day frequency. `lat.md/design-decisions.md#Determinism first` keys every draw
by `(seed, stream, day, phase, index)`.

## What works (source-verified)

- `calibrated-weather.ts#WET_DRY_MARKOV` (140–150) matches the published pairs;
  `meteorologicalSeasonForMonth` (76–86) maps months 3–5/6–8/9–11/12–2 to
  MAM/JJA/SON/DJF. `wetProbability` (162–176) applies
  `WET_REGIME_PROBABILITY_MULTIPLIER` (153–159: dry 0.65, normal 1, wet 1.35)
  and clamps to `[0,1]`. This is the prompt's "regime multipliers now condition
  the wet draw" resolution.
- `weather.ts#dailyWetStatesForSeed` (316–352) walks the two-state chain with a
  splitmix32 keystream anchored on the isolated `weather` stream, memoised in
  `WET_STATE_CACHE` (64 entries); `wetStateForDay` (356–367) exposes one day.
- `isWhiplashSequence` and `coherentRegimeSequence`
  (calibrated-weather.ts 96–129) reject dry→wet→dry and wet→dry→wet triples;
  `weather.ts#advanceClimateState` applies its own whiplash suppression to the
  persisted history (line 1294).
- The observation publishes today's spell as `forecastBand` with
  `band: 'wet' | 'dry' | 'transition'`, `wetStreakDays`, `dryStreakDays`,
  `pWetTomorrow` and `regime` (observe-views.ts 2370–2383).

## What is broken or missing for the agent

1. **The Markov chain implies far too many wet days.**
   `wetDayStationaryProbability` (calibrated-weather.ts 183–192) gives MAM 0.393,
   JJA 0.347, SON 0.322, DJF 0.292; weighted by crop-year days that is ~123.7
   wet days/year vs `AMES_ANCHOR.wetDaysPerYear = 101.8` (+21.5%). Because amounts
   are rescaled to the monthly normals, the excess days become lighter events.
   `AMES_ANCHOR.wetDayThresholdMm = 0.25` is consumed nowhere outside tests
   (grep of `src/` finds only the definition), so `isWetDay` can be true below
   the anchor's threshold. → Finding **M2**.
2. **No season-scale spell read.** The only spell block is *today's* state; there
   is no sequence of wet/dry runs over the horizon, so an agent cannot plan a
   multi-day field operation around an upcoming dry run. Combined with **H3**
   (no season outlook) and **H4** (forecast bands omit streaks).
3. **Whiplash-suppression helpers are dead on the live path.**
   `coherentRegimeSequence` is reachable only through
   `weather.ts#climateRegimeSequence` (1098–1121), and
   `climateRegimeSequence` / `weatherYearFor` (1707–1726) have no production
   caller (grep of `src/` finds only their definitions). `advanceClimateState`
   uses `isWhiplashSequence` directly, so behavior is correct, but `lat.md` calls
   these symbols live and the prompt lists `weatherYearFor` as a new symbol.
   → Finding **L1**.
4. **Every crop year repeats the same spell sequence for a seed.** Every
   `dailyWeather` draw uses `(seed, day)` only (weather.ts 433–435, 462, 478–482)
   and the wet chain is keyed `${seed}:${regime}` (line 320). Two years in the
   same regime are bit-identical; an agent could learn one year and replay it.
   Nil within the single scored year. → Finding **L2**.
5. **The transition convention is still flagged provisional.** The comment above
   `WET_DRY_MARKOV` (calibrated-weather.ts 133–139) says the P(wet|wet)/P(wet|dry)
   reading is unconfirmed and would invert under the dry-transition convention,
   even though `validity/calibration.ts#CALIBRATION_BANDS` now pins
   `mam-wet-after-wet` to 0.25–0.27 (lines 1110–1120). → Finding **L3**.

## Fix

- Retune `WET_DRY_MARKOV` to reproduce the anchor's 101.8 wet-day fraction (or
  register an explicit waiver), and gate `isWetDay` and the Gamma amount on
  `AMES_ANCHOR.wetDayThresholdMm`.
- Publish a bounded remaining-season wet/dry run list (or per-day
  `wetStreakDays`/`dryStreakDays` on the forecast rows — see **H4**).
- Wire `climateRegimeSequence`/`weatherYearFor` into the season read path or
  delete them and correct the doc claim.
- Fold `yearIndex` into the weather RNG coordinate and the `WET_STATE_CACHE` key.
- Confirm the transition convention against the source, then rewrite the comment.
