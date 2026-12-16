# Findings and fixes - soil erosion and runoff

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium-High

### MH1. Bare unmanaged ground is exempt from erosion and runoff

- Evidence: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  line 153: `managedField = cropStand !== undefined || residueKgHa !== undefined || erosionLossKgHa !== undefined`;
  the same shape is repeated in `src/farmbench/engine/soil.ts#runoffForField`
  (line ~1400). The agronomy erosion debit is gated on `managedField`
  (`agronomy.ts` lines 1508-1528), and runoff returns zeros for unmanaged
  fields.
- Impact: bare soil - the highest-erosion state - pays nothing, so an agent is
  economically rewarded for leaving ground bare. It is also a physics inversion.
- Fix: drop the managed gate for erosion and runoff (a field always has soil and
  slope), or default unmanaged fields to `coverPct` from `coverFractionForField`
  (0.1) and a bare-soil residue of 0. Keep the gate only for the *history*
  updates that need a stand.

## Medium

### M1. "Annual" rain fed to the erosion rate is synthesized from one day's rain

- Evidence: `src/farmbench/engine/agronomy.ts` line 1511:
  `annualRainMm: 900 + localWeather.precipMm * 10`.
- Impact: a dry day and a 30 mm day differ by only 300 mm on a 900 mm base; the
  rate is mostly the constant, and it changes every tick rather than tracking
  the season.
- Fix: pass the field's cumulative season precipitation
  (`field.seasonPrecipMm`, already persisted per `lat.md/weather.md`) or
  `AMES_ANCHOR.annualPrecipitationMm` for an unstarted field.

### M2. Erosion debit is silent and unprojected

- Evidence: the debit mutates soil in `agronomy.ts` without a notice or ledger
  line; `get_field_status` publishes `erosionLossKgHa` but not the annual rate,
  the per-night debit or the P/K runoff.
- Fix: persist the computed rate on the field record (it is already computed as
  `erosionRateKgHa`) and include `erosionKgHaPerYear`, `runoffPKgHa` and
  `coverFraction` in the field observation, with an advisory alert above the
  complaint threshold (25 kg/ha).

### M3. Slope has only three values and ignores field geometry

- Evidence: `src/farmbench/engine/soil.ts#slopePctForField` maps soil class
  C/B/other to 6/3/1%.
- Impact: two C-class fields with different length/width erode identically;
  conservation works on flat ground with no differential.
- Fix: derive slope from the parcel's published features or field
  `lengthM`/`widthM` if any terrain hint exists; otherwise document the proxy in
  the field readout as `slopeSource: 'soil-class-proxy'`.

## Low

### L1. P/K runoff transport saturates at 25 mm runoff depth

- Evidence: `phosphorusPotassiumRunoffKgHa` computes
  `Math.min(1, transportDepth / 25)`.
- Fix: extend the curve (e.g. sqrt saturation or a 50 mm knee) and calibrate the
  loss coefficient so a 50 mm storm loses more than a 25 mm one.

### L2. One complaint kind and magnitude formula for erosion and manure runoff

- Evidence: `src/farmbench/engine/community.ts#causalComplaintSignals` merges
  `erodingFields` and `manure_runoff` violations into one `runoff` magnitude.
- Fix: add `cause` to the complaint detail (`erosion` / `manure`) while keeping
  the single `runoff` kind, so the agent can act on the right field.

## Checked and working

- `runoffForField` is the shared slope/cover-aware authority for reads and
  settlement; `slopePctForField` and `coverFractionForField` are state-derived.
- `applyErosionSoilDebit` is live in the agronomy Night pass (no longer dead
  code) and pool-capped.
- `waterwaySedimentLossForField` is routed from a tile-drained field's runoff
  and slope, discounted by conveyance.
- The `runoff` complaint is causal, standing-affecting and responds through the
  community tool.
- Tillage policy multipliers reach the erosion rate, and `set_tillage_system`
  / till work orders are registered tools.
