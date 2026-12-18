# Stage 3 — Night cure

**Question.** Does the Night pass dry windrows on the forage stream and charge spoilage
independently?

Design intent: `lat.md/crops.md#Forage enterprise` — `advanceForageNight` cures on the
`forage` stream, spoils on `forage.spoilage`, reconciles provenance to inventory and
resolves lab results; `lat.md/livestock-systems.md#Forage test turnaround` — three-day
seeded turnaround; `lat.md/machinery-labor.md` — all nightly domain passes run on both
hired-crew and owner-only farms.

## What works (source-verified)

- `src/farmbench/engine/labor-system.ts#runNightDomainPasses:536` calls
  `advanceForageNight(next, clock, seed)` in the canonical nightly order, so storage
  physics run on **real Night ticks**, not only at bale time.
- `src/farmbench/engine/forage.ts#advanceForageNight` maps every non-baled windrow older
  than the cut day through `advanceCuring` → `cureWindrowDay` with `dailyWeather(seed, day)`.
  `cureWindrowDay` computes
  `drying = max(0, (tMaxC+tMinC)/2 - 8) * 0.45 + (100 - relativeHumidityPct) * 0.12`,
  subtracts it (clamped 12–90), adds +9 points and `rainHits + 1` when `precipMm > 1`,
  and deducts 6 quality points on a rain hit and 1 more while moisture is above 30%.
  Status flips to `ready` at `FORAGE_CROPS[crop].safeMoistureBandPct[1]` (15–18%).
- Spoilage is charged **independently of cure**: each non-depleted lot draws
  `uniform(seed, 'forage.spoilage', day, lot, 0)`, loses
  `floor(tracked * monthlyLossPct/100/30)` kg (×1.6 above 22% moisture), consumes that
  quantity from the ordinary inventory row, and loses a quality point when the roll is
  below the daily rate (two more when heating). Provenance `quantityKg` is reconciled to
  the remaining `held.quantity` each night.
- Combustion is charged on its own stream `forage.combustion` (line 829), bounded per
  night by `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2` (line 147), posts a balanced
  `losses`/`inventory` ledger entry and a `FORAGE_COMBUSTION` notice, and marks the lot
  depleted when empty.
- Lab results resolve after `FORAGE_TEST_TURNAROUND_DAYS` with a seeded RFV, revalue the
  inventory lot (factor clamped 0.6–1.2) and publish `testedRfv`; budget closure
  (`applyForageBudgetClosure`) buys a bounded emergency hay/silage shortfall once per
  year with a ledger posting. The whole pass no-ops when the seam is absent, preserving
  default hashes.
- `projectForageWindrows` reuses the *same* `cureWindrowDay` for the bale-window
  projection, so the agent's forecast and the engine's cure share one authority.

## Gaps

- **Solar and field microclimate are not part of drying.** `cureWindrowDay` uses mean
  temperature and RH but ignores `solarMj`, `windMs`, field-local `weatherForField` and
  `MAX_DRYING_AIR_TEMP_C` from `src/farmbench/engine/drying.ts`. `lat.md/weather.md#Field
  weather` publishes field-local truth; the windrow seam uses regional `dailyWeather`.
  A hot, sunny, breezy field and a cool, humid, shaded one cure at the same rate whenever
  their mean temperature and RH happen to match. (The prior audit's stronger claim that
  humidity and heat were ignored is now false — see **Resolved since prior audit**.)
- **[Low] Whole-kilogram floor under-prices small lots.** `lossKg` is `Math.floor(...)`,
  so a lot below ~1/dailyRate kg never loses mass while its quality still decays; the
  published monthly percentages are exact only for large lots.
- **[Low] Per-night combustion cap can compound.** The 20% cap is per night and applies
  to the current remaining quantity; a wet lot left in storage can lose far more than
  20% cumulatively. The design doc states "at most 20% in one night", so this matches
  the contract but is worth disclosing to the agent in `forageAlerts`.

## Fix

- Extend `cureWindrowDay` to accept `solarMj`/`windMs` (and optionally field weather via
  `weatherForField`) and scale drying with a bounded VPD/solar term, keeping all noise
  on the seeded `forage` stream. Publish the exact formula in
  `lat.md/crops.md#Forage enterprise`.
- Accumulate fractional spoilage in a persisted field or round with a stochastic
  remainder so small lots lose mass at the published rate.
- Add cumulative combustion exposure to `forageAlerts` so the agent can price "sell now
  vs. hold".
