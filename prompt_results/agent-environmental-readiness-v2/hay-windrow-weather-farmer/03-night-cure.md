# 03 — Night cure

**Question:** does the Night pass dry windrows on the forage stream and charge
spoilage independently?

**Verdict: works, with a stream-description gap.** The Night pass runs a real
seeded cure on every non-baled windrow, spoils stored lots on their own seeded
stream, resolves lab tests on the `forage` stream, and posts balanced ledger
losses. Curing itself is a deterministic function of seeded weather, not a
`forage`-stream draw.

## Wiring verified

`src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 568) calls
`advanceForageNight(next, clock, seed)` on every Night tick, before hatchery and
work-window caching. That means the cure runs on real clock Nights, not only
inside tests.

`src/farmbench/engine/forage.ts#advanceForageNight` (line 799):

- **Windrow cure** (`advanceCuring` → `cureWindrowDay`, lines 566-595):
  `drying = max(0, (tMaxC + tMinC) / 2 − 8) × 0.45 + (100 − RH) × 0.12`;
  a day with `precipMm > 1` adds +9 moisture, increments `rainHits`, cuts
  quality by 6, and a moisture above 30 cuts quality by 1. Moisture is clamped
  to 12-90 and `status` becomes `ready` when it is at or below the crop's
  `safeMoistureBandPct[1]` (18 % for both forage crops). The same function is
  used by `projectForageWindrows`, so read and settlement agree.
- **Storage spoilage** (lines 811-824): for each non-depleted lot, a
  `forage.spoilage` uniform draw plus `monthlyLossPct / 100 / 30` (×1.6 above
  22 % moisture). Lost kg is removed from the ordinary `hay` inventory lot and
  a balanced debit-to-losses / credit-to-inventory entry is posted.
- **Combustion** (lines 855-905): a `forage.combustion` uniform draw; a hit
  burns at most 20 % of the remaining lot in one Night (`FORAGE_COMBUSTION_MAX_LOSS_SHARE`)
  and posts a balanced loss. It emits a `FORAGE_COMBUSTION` notice with
  `enablingTool: manage_forage`.
- **Lab results** (lines 907-930): a dated test resolves after the shared
  turnaround, using the `forage` stream for bounded noise, and revalues the
  lot/inventory by RFV without compounding a previous test.
- **Budget closure** (lines 691-798) runs at the end of the Night pass.

## What the runtime probe showed

Seed `1` dispatcher probe (cut on day 162 at 65 %):

| Day | Moisture | Status | Quality | Rain hits | Weather |
|---|---|---|---|---|---|
| 163 | 65 % | curing | 70 | 0 | RH 65.8, 0 mm |
| 165 | 44 % | curing | 68 | 0 | RH 72.5, 0.9 mm |
| 166 | 34 % | curing | 67 | 0 | RH 54.3, 0 mm |
| 167 | 22 % | curing | 67 | 0 | RH 78.3, 1.4 mm |
| 168 | 22 % | curing | 61 | 1 | RH 52.6, 0 mm |
| 169 | **12 %** | **ready** | 61 | 1 | RH 68.5, 5.4 mm |

- The drying step matched the published formula at each sampled day, and the
  rain day added 9 points and one `rainHits` with the −6 quality step.
- After baling, two real Nights reduced the barn lot from **10,537 kg to
  10,535 kg** (0.5 %/month = 1.75 kg/day, floored to 1 kg/night) with quality
  unchanged at 50. The spoilage stream is separate from the curing weather.
- In the first (January) probe pass, a cut at 69 % never reached ready over 20
  Nights (56 % floor, 6 rain hits), showing the winter stall.

## What works

- Night cure, storage spoilage, combustion and lab resolution are live on
  real Night ticks and use isolated RNG streams where randomness is needed.
- Windrow cure and the status projection share `cureWindrowDay`, so the
  agent's `daysToBaleWindow` is not a parallel model.
- Spoilage and combustion post balanced ledger entries and consume the same
  ordinary inventory lot that feed and sale paths read.

## What is broken or missing

1. **Curing is not on the `forage` stream.** `lat.md/crops.md#Forage enterprise`
   says `advanceForageNight` "cures windrows on the `forage` stream"; the code
   is deterministic weather (`dailyWeather(seed, day)`), and the `forage` stream
   is used only for lab-test noise (`test:${id}`). This is a documentation/code
   mismatch rather than a malfunction, but it means the cure has no per-run
   stochastic variation beyond the weather seed.
2. **Regional weather only.** `advanceCuring` calls `dailyWeather(seed, day)`,
   not `weatherForField`/`weatherForStateRead`; field microclimate, forecast
   confidence and climate regime are not applied to windrow drying. The narrow
   lens's "field-local humidity and heat" is not represented.
3. **Winter curing dead-end.** Nothing rejects a cut when the seasonal drying
   term cannot reach the safe band, and no alert tells the agent the windrow is
   thermally stuck. `forageCutWindow` is rain-only.
4. **Small-lot spoilage floors to zero.** `Math.floor(trackedKg * dailyLossRate)`
   means a lot smaller than roughly 1/rate kg loses no mass while its quality
   still decays. Example: 10 kg in barn storage loses `floor(0.0017) = 0` kg
   every night.
5. **Rain alert persists after baling** (also recorded in orientation):
   `forageAlerts` does not skip `status === 'baled'`.
6. **Curing has no lower bound on `rainHits` quality loss after the windrow
   is ready.** The quality floor is 35 and still decays on rain while the
   windrow is stored; an agent that leaves a ready windrow through rain sees
   quality erosion with no explicit "bale now" deadline beyond the status.

## Fixes

- Either move the cure's stochastic draw onto the `forage` stream, or correct
  `lat.md/crops.md#Forage enterprise` to say curing is deterministic on the
  seeded weather stream and only lab results use `forage`.
- Thread a resolved per-field weather view into `advanceCuring` /
  `cureWindrowDay` (same source `weatherForField` uses) so microclimate and
  climate regime reach drying, and publish a per-day `dryingPct` in the
  windrow projection.
- Reject/defer a mow when `forageCutWindow` plus projected drying cannot reach
  the safe band, and raise a high-severity `forage:cure_stalled` alert.
- Replace the floor with fractional carry-over on `ForageLotRecord` (or
  stochastic rounding) so small lots decay at the published rate.
- Add `status !== 'baled'` filtering in `forageAlerts` and clear the rain
  alert when the windrow is retired.
- Add a "ready windrow rain deadline" alert when a ready windrow faces >1 mm
  rain in the next 3-day forecast.
