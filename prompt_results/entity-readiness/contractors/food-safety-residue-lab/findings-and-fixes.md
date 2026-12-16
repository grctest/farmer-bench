# Findings and fixes - `food_safety_residue_lab`

## FSL-A1 - One screen per lot is the only evidence path (Medium)

- Evidence: The lab tool is once-only (`foodSafetyResidueLabToolEntries`, `src/farmbench/tools/registry/food-safety-residue-lab.ts`), so a refreshed withdrawal period cannot be re-tested on the same lot without a new lot id.
- Fix: Allow a re-test after a withdrawal window changes, keyed by lot + withdrawal end, or document why one screen is final.
- Positive regression: A lot re-tested after the withdrawal ends can clear.
- Negative regression: A duplicate screen on the same day is refused.
