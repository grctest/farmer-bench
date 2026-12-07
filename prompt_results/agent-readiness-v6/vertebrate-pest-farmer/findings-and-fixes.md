# Findings and fixes

Ranked by severity. Evidence is source-verified unless labelled otherwise. Runtime is not re-probed.

## Medium

### IC-62-1 - Scouting activates hidden-pressure damage without a control

- **Severity:** Medium (hidden state / perverse paid action)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/wildlife.ts#recordWildlifeObservation`; `#wildlifeFieldFactor`
- **Why:** `wildlifeFieldFactor` returns 1 only when `field.wildlife` is absent (`506-514`). `recordWildlifeObservation` creates that seam on a paid scout (`748-805`), after which seeded hidden pressure applies damage regardless of whether the agent installs a control (`517-531`). The scout description and response disclose activation, but the pressure driving the loss remains hidden; only a noisy observation is shown. `installWildlifeControl` can also compute its payback from hidden pressure when the sighting is stale (`672-683`).
- **Exact fix:** Separate "observed" from "damage-active": let a scout create an observation record without enabling damage, and enable damage only when a control is installed or when the agent explicitly opts in. If activation on scout is intentional, publish the hidden pressure as a bounded range or require a control decision in the same action so scouting cannot leave the field worse.
- **Positive regression:** Scout a field with no control: no damage factor is applied, and the agent can decide whether to install. Installing a control activates the bounded damage/remaining model.
- **Negative regression:** A field that has never been scouted or controlled stays exactly at factor 1, and a field with a working control still has damage reduced by that control.

### IC-62-2 - Crop-damage complaints ignore installed controls

- **Severity:** Medium (materially misleading standing signal)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint`; `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`
- **Why:** The complaint triggers on `observedWildlifePressure >= 0.55` (`605-619`), which is the noisy sighting before any control efficacy. A field with a working deer fence can still generate the same neighbour complaint as an unprotected field, even though `wildlifeFieldFactor` and `wildlifeDamageRemainingForSpecies` say the damage is suppressed.
- **Exact fix:** Scale the complaint signal by the remaining damage share for the top species (or require no active target control). Keep the raw observed pressure in the notice as context.
- **Positive regression:** A high sighting on a field with a matched active control no longer creates a new crop-damage complaint.
- **Negative regression:** A high sighting with no control still creates the bounded Night complaint and notice.

## Low

### IC-62-3 - Published damage cap differs from the documented species sum

- **Severity:** Low (documentation/constant drift)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE`
- **Why:** The cap is 0.18 while the comment and `lat.md/precision-agronomy.md` describe the species sum as 0.185. The cap intentionally sits just under the sum, so this is only a wording mismatch, not a settlement bug.
- **Exact fix:** Reword the comment/doc to "0.18 cap, just under the 0.185 summed band" or set the cap to the calibrated 0.185 if that is intended.
- **Positive regression:** Documentation and constant agree on the maximum aggregate damage.
- **Negative regression:** Per-species damage bands and the bounded factor are unchanged.
