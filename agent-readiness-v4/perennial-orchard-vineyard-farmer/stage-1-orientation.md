# Stage 1 — Orientation

**Current state: works; disclosure is strong, push is not.**

`get_perennial_status`, `get_field_status`, `get_crop_guide` and `get_perennial_profiles` are public reads. `get_perennial_profiles` publishes bearing ages, care windows, costs, price/yield bands and `noMonetizationPath: profile.bearingAgeYears > 1` (`src/farmbench/tools/registry/perennial-blocks.ts:268`), so an agent can decline the over-horizon block **before** committing capital. `get_perennial_status` computes a cost-aware `paybackBeyondHorizon` (`:339`) and care-window data (`:33-58`).

**Gap (V3-03):** `buildObservation` carries care alerts but no perennial/payback field, so a text-only agent that never calls the two tools does not see the verdict. **Fix:** add a `paybackBeyondHorizon` observation alert sourced from `:339`. Source-verified, runtime not re-probed.
