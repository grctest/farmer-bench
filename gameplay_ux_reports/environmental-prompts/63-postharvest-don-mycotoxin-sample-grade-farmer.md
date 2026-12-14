# Post-harvest DON and sample grade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the storage desk and sale surfaces show mycotoxin risk, wet-holding hours and a sample-grade flag with a real settlement gate behind them, but there is no index meter with its inputs, no bin climate controls in the guided path, no outlet comparison, no counterfactual and no dockage attribution on the ticket.

## What the prompt asks for

- Read the lot: moisture, temperature, wet-holding hours and field DON risk before a sale decision.
- Carry field risk onto the lot so the player sees the field's mark.
- See the index compose from moisture, temperature and hours, bounded, from actual bin state.
- Respect the grade gate: crossing the threshold forces sample grade at every outlet, whatever label a player or buyer applies.
- Settle the dockage once: the sample discount reaches cash exactly once across outlets.
- Compare the counterfactual: what a cool, dry bin would have been worth.
- Learn the window: the recap connects a warm wet holding week to a grade outcome.
- Accessibility: index as number and text band, grade as word + chip, units and tabular figures, reduced motion, plain DON/mycotoxin/sample grade.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot card: moisture, temperature, wet hours, field DON, index | partial | partial | no | `StorageLotView` carries `moisturePct`, `wetHoldingHours`, `mycotoxinRiskIndex` and `sampleGradeSuspected` (`protocol.ts:838-858`); the desk renders a passport and risk table (`storage-desk.tsx:375-445`), but `donRiskPct` and grain temperature are not in the view |
| Index meter with threshold line | no | no | no | The index is a number/row only (`lot-quality.ts:292-307`); the threshold 50 lives in the engine (`drying.ts:1240`) and is never drawn |
| Three inputs listed beneath the index | no | no | no | `mycotoxinRiskIndex` composes moisture, temperature and wet hours (`crop-quality.ts:1871-1900`); no surface itemizes them |
| Field DON risk carried to the lot | partial | partial | no | Harvest stamps `donRiskPct` (`crop-completion-harvest.ts:882,974,1326`; `crop-zone-commit.ts:1092-1094`), and the index folds it in (`crop-quality.ts:1877-1889`); no UI reads `donRiskPct` |
| Sample-grade gate at every outlet | partial | partial | no | `settlementGradeCapForLot` forces `sample` when suspect (`crop-quality.ts:2636-2680`); the lobby ladder and discounts are in `elevator.ts:313,838-867`; the desk shows a "sample grade?" badge (`storage-desk.tsx:355`), not the gate |
| Dockage settles once on the ticket | partial | partial | no | `SaleableLotView` carries `dockagePct`, `crackedGrainPct`, `binMixingDockagePct` (`protocol.ts:647-677`); the sale wizard shows a single haircut (`sale-estimate.ts:11-42`, `grain-sale-wizard.tsx:52-90`) with no dockage breakdown |
| Bin climate controls (cool / dry) | no | partial | no | `manage_storage` supports `aerate` and `dry_batch` (`storage.ts:2377-2382`); the action catalog exposes only "Dry stored grain" (`action-catalog.ts:582-587`) |
| Outlet comparison with the same grade | no | no | no | `market-depth.tsx:254-373` shows buyer standing and elevator queue slots; there is no per-outlet grade/net table |
| Counterfactual (cool, dry bin) | no | no | no | No projection or history computes an alternative |
| History of index over time | no | no | no | No component reads the lot's quality over time |
| Accessibility: meter number + text band, grade chip | partial | partial | no | Grade is text in the table (`storage-desk.tsx:375-445`) and a chip in `lot-quality.ts:394-399`; there is no meter |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The index is not legible as a composition: the inputs are listed nowhere, and the field mark `donRiskPct` never reaches the dashboard (`protocol.ts:838-858`).
- The threshold line is invisible; a player cannot see how close the lot is to sample grade (`drying.ts:1240`).
- The sample-grade banner is only a badge, with no reason, no "at every outlet" statement and no link to the gate (`storage-desk.tsx:355`, `crop-quality.ts:2636-2680`).
- Bin climate actions exist in the tool but not the guided catalog (`action-catalog.ts:582-587` versus `storage.ts:2377-2382`), so cooling is not a player verb.
- The sale estimate collapses everything into one "Grade / standing haircut" row (`sale-estimate.ts:11-42`), so dockage, moisture and mycotoxin cannot be told apart.
- No outlet comparison exists; elevator slots are capacity and queue, not grade and net.
- No counterfactual and no index history, so the warm wet week is never connected to the outcome.
- The storage risk table only lists lots that already trip a flag (`storage-desk.tsx:375-408`), hiding the near-threshold lot that could still be saved.

## Proposed UX

- **Lot card** at the top of the grain store desk: moisture, temperature, wet-holding hours, field DON band and the index as a meter with the threshold line; the three inputs listed under it ("24% moisture · 27 °C · 96 wet hours · field DON 12%").
- **Index meter:** a bounded bar, the current value, the threshold mark and a band word ("low", "watch", "sample"), with the input that moved highlighted since the last read.
- **Sample-grade banner:** "Sample grade: this lot is docked at every outlet until the index falls or the grain is blended", with the reason and the gate source.
- **Bin climate card:** Fan (target temperature) and Dry (target moisture) with the index trend preview, fuel or power cost and the heat-damage trade-off.
- **Holding weather strip:** the week's temperature and humidity band beside the controls, marked as a forecast, and how it feeds the index.
- **Sale flow:** lot -> outlet -> a ticket preview with grade, test weight, moisture shrink, dockage, mycotoxin band and net; the sample discount appears as its own debit line.
- **Outlet comparison:** a small table with the same grade for every outlet and different net prices, plus freight and queue, so no outlet appears to escape the gate.
- **Counterfactual card:** only if the engine supplies it - otherwise "A cool, dry comparison is not available for this lot."
- **Empty state:** "No grain in the bin. Harvest fills the lot; the index appears with stored grain."
- **Primary flow:** notice index and wet clock -> cool or dry with a cost preview -> or sell now with the dockage shown -> see the ticket and the journal line -> plan the next bin before the warm spell.

## Data and server needs

- Add `donRiskPct`, `grainTemperatureC`, `grainHumidityPct`, `wetHoldingLimitHours` and `mycotoxinThreshold` to `StorageLotView` (`protocol.ts:838-858`).
- Publish the three index inputs and the band from the engine's `grainStorageRiskReadout` (`observe-views-slices.ts:196-210`) rather than recomputing in the UI.
- Surface the sample-grade gate result from `settlementGradeCapForLot` (`crop-quality.ts:2636-2680`) with the outlet-invariant flag.
- Extend the sale ticket projection with dockage, moisture shrink and the sample debit as separate lines (the fields already exist on `SaleableLotView`, `protocol.ts:647-677`).
- Add aeration and drying to `action-catalog.ts` (`storage.ts:2377-2382`), with cost and trend inputs.
- Provide an outlet comparison projection: outlet id, grade under the gate, net cents per unit, freight and queue.
- Add an index history series per lot, and a counterfactual field only when the engine can run it.

## Accessibility

- The index meter reads as a number and a text band, with the threshold named in words ("sample grade at 50").
- Grade is a word plus a chip, never colour alone; the sample banner pairs its icon with text.
- Moisture, temperature, hours and money use units and tabular figures; the wet clock shows `h` and the limit.
- Reduced motion: the meter snaps to its value and the trend line does not animate.
- Plain-language tooltips for "DON", "mycotoxin" and "sample grade", linked from first use.

## Player mental model and learnability

- **Prerequisites:** wet warm grain can grow mould, mould can produce toxins, and buyers discount suspect grain.
- **Likely misconception:** "the field was fine, so the bin is fine" - warm wet holding can push a clean lot over the line.
- **First success:** cooling a bin and watching the index trend flatten.
- **Teaching order:** lot -> index inputs -> threshold -> sample grade -> outlet comparison -> counterfactual.
- **Safe practice:** practice mode with a small lot and a forgiving threshold.

## Usability risks

- **The index read as a lab test** - prevention: label it an estimate from bin conditions, not a measurement; recovery: the grade at sale is the settled consequence.
- **Sample grade blamed on the buyer** - prevention: the banner names the index and the threshold; recovery: the lot history shows the holding week.
- **A readout disagreeing with the bin sensor** - prevention: show the source and timestamp of each number; recovery: an unavailable state when the sensor is missing.
- **Trust risk: a spot price ignoring the grade profile** - prevention: the comparison uses the same grade for every outlet and flags a mismatch; recovery: the ticket reconciles.

## Emotional experience and pacing

- **Before:** wary confidence about a good harvest.
- **During:** slow dread as the wet-holding hours climb, then agency while cooling the bin.
- **After:** relief at a saved grade, or an honest lesson at the dock.
- **Peak and ending:** the peak is the sample-grade banner; the ending is the sale ticket. Remove the feeling that the number is arbitrary.

## Juice and feedback moments

- **Index crosses the watch band** (level 2): the meter shifts to amber and highlights the input that moved; reduced motion: static band; sound: one low note, opt-in.
- **Bin cools** (level 2): the temperature settles and the index trend flattens; reduced motion: final numbers; sound: a soft fan, opt-in.
- **Sale settles** (level 3, milestone): the ticket posts line by line and the net lands; reduced motion: all lines at once; sound: a ledger click, opt-in.

## Open questions

- Should a sample lot be blendable with a clean one, and at what cost?
- How precise should the index be - a band, or a number with a confidence?
- Should the outlet comparison expose buyer-specific tolerances, or keep the gate uniform?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows moisture, temperature, wet-holding hours, field DON risk and the index.
- [ ] Crossing the threshold forces sample grade at every outlet, regardless of a caller label.
- [ ] The sale ticket shows the dockage and reaches cash once.
- [ ] A cool, dry bin counterfactual is visible in the history or comparison, or honestly unavailable.
- [ ] Hardcoded or stale readouts are labelled with their source and time, or shown as unavailable.

## Core dependencies (out of scope)

- The mycotoxin index, the grade gate and the dockage are engine quality and settlement rules (`crop-quality.ts`, `drying.ts`).
- Field Fusarium risk comes from the engine's crop and pest model; the UI carries it onto the lot.
- Outlet prices and grades are engine market data; the UI compares them without recomputing.
- The counterfactual is only possible if the engine exposes an alternative bin state.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The index is not legible as a composition: the inputs are listed nowhere, and the field mark `donRiskPct` never reaches the dashboard (`protocol.ts:838-858`).
  - The threshold line is invisible; a player cannot see how close the lot is to sample grade (`drying.ts:1240`).
  - The sample-grade banner is only a badge, with no reason, no "at every outlet" statement and no link to the gate (`storage-desk.tsx:355`, `crop-quality.ts:2636-2680`).
  - Bin climate actions exist in the tool but not the guided catalog (`action-catalog.ts:582-587` versus `storage.ts:2377-2382`), so cooling is not a player verb.
  - The sale estimate collapses everything into one "Grade / standing haircut" row (`sale-estimate.ts:11-42`), so dockage, moisture and mycotoxin cannot be told apart.
  - No outlet comparison exists; elevator slots are capacity and queue, not grade and net.
  - No counterfactual and no index history, so the warm wet week is never connected to the outcome.
  - The storage risk table only lists lots that already trip a flag (`storage-desk.tsx:375-408`), hiding the near-threshold lot that could still be saved.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
