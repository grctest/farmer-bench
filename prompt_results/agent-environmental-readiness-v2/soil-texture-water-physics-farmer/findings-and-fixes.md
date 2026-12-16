# Findings and fixes - soil texture water physics

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. Texture-derived observation fields carry no evidence flag

- Evidence: `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`)
  publishes field capacity, wilting point and derived values without a
  provisional/evidence label, although `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`
  contains `soil-silt-loam-field-capacity-mm` (200 mm, +-15%) and other
  low-confidence soil rows. The prompt's Medium caveat records this.
- Impact: an agent cannot tell calibrated physics from a provisional estimate.
- Fix: attach `evidenceStatus` and `provisionalConstantId` to texture-derived
  fields in the field water projection (`src/farmbench/engine/observe-views.ts`),
  sourced from `PROVISIONAL_REGISTER`, and mark them advisory where no band
  exists.

### M2. Opening texture is always loam regardless of parcel soil class

- Evidence: `src/farmbench/engine/scenario.ts` line 99 `createSoil('loam')`;
  parcel soil classes in `src/farmbench/catalog/data/parcels.json` range A+ to C.
- Impact: texture and class are independent axes, so the opening farm exercises
  one texture; a C-class parcel still gets loam water physics. The texture lens
  is not reachable across textures without other seams.
- Fix: derive the opening texture from the parcel's soil class (e.g. a
  published class-to-texture table) or stamp a `textureSource` and document the
  fixed choice.

### M3. Two coexisting stress notions with one ambiguous name

- Evidence: `src/farmbench/engine/soil.ts#waterStress` (available-fraction
  index, live callers in agronomy/automation/observability) versus the
  settlement path `src/farmbench/engine/yield.ts#etDeficitYieldFactor` /
  `#WATER_STRESS_KY`; `lat.md/crops.md` separately calls
  `yield.ts#waterStressFactor` advisory.
- Impact: an agent reading "water stress" cannot know which authority a number
  comes from, and the two can disagree.
- Fix: rename the soil helper (e.g. `availableWaterDeficitIndex`) and label each
  observation field with its authority (`settlement` vs `advisory`), pointing
  the stress chip at `waterStressKyDiagnostics`.

## Low

### L1. Infiltration ignores surface seal/crust and residue

- Evidence: `infiltrationCapacityMm` depends only on texture and organic
  matter, while crusting (`timing-curves.ts#crustingEmergenceLossFraction`) and
  residue exist elsewhere.
- Fix: multiply infiltration capacity by a persisted crust/residue factor when
  available, or document the omission.

### L2. No ex-ante infiltration/runoff readout

- Evidence: the field observation publishes water state but not
  `infiltrationCapacityMmPerHour` or expected runoff for the forecast rain.
- Fix: add both to the field water outlook with a clearly labelled estimate.

## Checked and working

- `createSoil`, `fieldCapacityMmForTexture` and `wiltingPointMmForTexture` are
  real per-texture authorities used across the engine.
- Infiltration is texture- and OM-limited and, with `hours: 6`, reaches live
  soil water (resolved F1).
- `waterStress` has real consumers (automation irrigation, ET channel input,
  status readout).
- `soilClassYieldMultiplier` is applied at harvest settlement and in reads.
- Irrigation feasibility, well capacity and energy cost gate real orders.
