# Findings and fixes

Ranked by severity. Evidence is source-verified unless labelled otherwise. Runtime is not re-probed.

## Medium

### IC-62-1 - Scouting activates hidden-pressure damage without a control

- **Severity:** Medium (hidden state / perverse paid action)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/wildlife.ts#recordWildlifeObservation`; `#wildlifeFieldFactor`
- **Why:** `wildlifeFieldFactor` returns 1 only when `field.wildlife` is absent (`506-514`). `recordWildlifeObservation` creates that seam on a paid scout (`748-805`), after which seeded hidden pressure applies damage regardless of whether the agent installs a control (`517-531`). The scout description and response disclose activation, but the pressure driving the loss remains hidden; only a noisy observation is shown. `installWildlifeControl` can also compute its payback from hidden pressure when the sighting is stale (`672-683`).
- **Re-verified:** `src/farmbench/engine/wildlife.ts:506-532` (factor), `:752-805` (seam creation), `:672-683` (stale-sighting payback). The per-species threshold gate at `:524-525` delays but does not prevent damage with no control (source-verified).
- **Fix assessment:** Needs improvement. Fully separating observed from damage-active contradicts the documented opt-in design (`lat.md/precision-agronomy.md:73`: scouting is the opt-in that activates damage). Prefer the second option in the original fix: publish the hidden pressure as a bounded range and/or require a control decision in the same action.
- **Exact fix:** Separate "observed" from "damage-active": let a scout create an observation record without enabling damage, and enable damage only when a control is installed or when the agent explicitly opts in. If activation on scout is intentional, publish the hidden pressure as a bounded range or require a control decision in the same action so scouting cannot leave the field worse.
- **Improved fix:** keep scouting as the documented opt-in, but publish the hidden pressure as a bounded range in `get_wildlife_status` and make the install payback use a fresh observation only (never hidden pressure). Regression: after a scout with no control, status shows a bounded range and the damage factor; a stale-sighting install no longer quotes payback from hidden pressure; an unscouted field stays at factor 1.
- **Positive regression:** Scout a field with no control: no damage factor is applied, and the agent can decide whether to install. Installing a control activates the bounded damage/remaining model.
- **Negative regression:** A field that has never been scouted or controlled stays exactly at factor 1, and a field with a working control still has damage reduced by that control.

### IC-62-2 - Crop-damage complaints ignore installed controls

- **Severity:** Medium (materially misleading standing signal)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint`; `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`
- **Why:** The complaint triggers on `observedWildlifePressure >= 0.55` (`605-619`), which is the noisy sighting before any control efficacy. A field with a working deer fence can still generate the same neighbour complaint as an unprotected field, even though `wildlifeFieldFactor` and `wildlifeDamageRemainingForSpecies` say the damage is suppressed.
- **Re-verified:** `src/farmbench/engine/wildlife.ts:605-619`; Night conversion `src/farmbench/engine/community.ts:1085-1111`, `:1268-1315` (source-verified).
- **Fix assessment:** Valid as written. The same helper feeds both the observation alert and the Night signal, so scaling by remaining damage suppresses both; keep the raw observed pressure in the notice as context.
- **Exact fix:** Scale the complaint signal by the remaining damage share for the top species (or require no active target control). Keep the raw observed pressure in the notice as context.
- **Positive regression:** A high sighting on a field with a matched active control no longer creates a new crop-damage complaint.
- **Negative regression:** A high sighting with no control still creates the bounded Night complaint and notice.

## Low

### [INVALIDATED] IC-62-3 - Published damage cap differs from the documented species sum

- **Severity:** Low (documentation/constant drift)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE`
- **Invalidated:** no drift remains. `lat.md/precision-agronomy.md:81` already states "capped at 0.18, just under the 0.185 sum of per-species bands", and `src/farmbench/engine/wildlife.ts:150-154` documents the cap as intentional. The original wording mismatch is reconciled in the current docs (source-verified).
- **Historical Why:** The cap is 0.18 while the comment and `lat.md/precision-agronomy.md` describe the species sum as 0.185. The cap intentionally sits just under the sum, so this is only a wording mismatch, not a settlement bug.
- **Exact fix:** Reword the comment/doc to "0.18 cap, just under the 0.185 summed band" or set the cap to the calibrated 0.185 if that is intended.
- **Positive regression:** Documentation and constant agree on the maximum aggregate damage.
- **Negative regression:** Per-species damage bands and the bounded factor are unchanged.

## New findings (enhancement pass)

### NEW-01 - Scout response claims the damage model was activated when an all-zero sighting created no seam

- **Severity:** Low (materially misleading success response; paid action wasted)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (`:65-107`); `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (`:777-782`)
- **Why:** When a field has no wildlife seam and every observed value is zero (fallow field, or every species out of season), `recordWildlifeObservation` returns the unchanged state without creating the seam or appending a record. The tool still posts the scouting fee and returns `seamActive: true` and `damageModelActivated: true`, so the agent is told damage is now active when `wildlifeFieldFactor` still returns exactly 1. The observation/disclosure contract in `wildlifeObservation` (`:240-246`) keeps the all-zero draw exact, but the registry never reflects the no-op.
- **Exact fix:** Derive `seamActive` from the returned state (`recorded.state.fields.find((f) => f.id === fieldId)?.wildlife !== undefined`) and set `damageModelActivated` from that; either skip the fee or record a zero observation when nothing was persisted, and echo `recorded: false`.
- **Positive regression:** Scouting a fallow field with no seam charges nothing (or records a zero sighting) and returns `seamActive: false`, `damageModelActivated: false`.
- **Negative regression:** Scouting an in-season crop field with a non-zero sighting still creates the seam, charges the standard fee and returns `damageModelActivated: true`.

### NEW-02 - `install_wildlife_control` advertises `enforcePayback` but the handler ignores it

- **Severity:** Medium (silently ignored argument at a purchase gate; trust boundary)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (`install_wildlife_control`, `:115-120`); `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control` (`:127-143`)
- **Why:** The provider schema for `install_wildlife_control` includes `enforcePayback`/`enforce_payback` (via `fallbackArgKeysFor`) alongside `advisoryOnly`, but the handler reads only `input['advisoryOnly']` to set `requireEconomicPayback`. A caller sending `enforcePayback: false` expecting an advisory install is still refused with `BELOW_ECONOMIC_THRESHOLD`, and the response does not echo `ignoredArgs`. The README's reconciliation note ("accepts `enforcePayback` (implemented as `advisoryOnly` inversion)") is therefore not true of the code.
- **Exact fix:** Read both spellings, e.g. `const advisoryOnly = input['advisoryOnly'] === true || input['enforcePayback'] === false || input['enforce_payback'] === false;` and pass `requireEconomicPayback: !advisoryOnly`; or delete `enforcePayback`/`enforce_payback` from the tool's fallback key list and correct the README. Prefer the first so the published schema is honest.
- **Positive regression:** With a below-threshold sighting, `enforcePayback: false` installs the control (cash and record change) and reports `economicPaybackAdvisoryOnly: true`; `enforcePayback: true` still returns `BELOW_ECONOMIC_THRESHOLD` with no state change.
- **Negative regression:** `advisoryOnly: true` behaviour is unchanged, and a paying sighting installs under either spelling with a balanced ledger.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| IC-62-1 | Confirmed (Medium); fix assessed Needs improvement |
| IC-62-2 | Confirmed (Medium); fix Valid as written |
| IC-62-3 | Invalidated (docs already reconcile 0.18 vs 0.185) |
| NEW-01 | New (Low) |
| NEW-02 | New (Medium) |

Totals: 2 confirmed, 0 corrected, 1 invalidated, 2 new. Runtime not re-probed; all dispositions are source-verified.
