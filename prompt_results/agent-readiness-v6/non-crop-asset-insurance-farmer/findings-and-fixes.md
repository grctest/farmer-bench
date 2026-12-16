# Findings and fixes - non-crop-asset-insurance farmer

Source-only audit; no runtime probe. INS-01 is treated as resolved per the prompt and was not re-reported.

## INS-02 (Medium) - Underwriter inspection has no tool or Night caller

- Claim (source-verified): `underwriterInspection` (`src/farmbench/engine/non-crop-insurance.ts:272`) is only called by `inspectNonCropPolicy` (`:303`, call at `:323`), and a repo-wide search finds no caller for `inspectNonCropPolicy` - no entry in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, no Night import. The helper is re-exported publicly (`src/farmbench/public/engine-production.ts:33`), which is reachability without a game action.
- Effect: the inspection gate cannot be satisfied or even triggered by an agent, so the policy enterprise loses one of its intended stages; a policy is effectively never inspected.
- Fix: register an `inspect_non_crop_policy` action on `enroll_non_crop_policy`/`get_non_crop_insurance` (or a new tool entry) that calls `inspectNonCropPolicy` and persists `nonCropInspectionKey`; alternatively call it from the Night insurance pass for policies missing an inspection record and publish the enabling tool.
- Positive regression: an uninspected policy reports the requirement with the new enabling tool, and calling it writes a dated inspection record that clears the gate.
- Negative regression: an inspected policy keeps its status across the year boundary and a second inspection in the same year is refused.
