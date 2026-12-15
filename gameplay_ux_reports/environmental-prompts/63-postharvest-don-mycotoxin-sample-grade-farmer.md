# Post-harvest DON and sample grade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine computes the mycotoxin index from bin state, forces sample grade at every outlet, and prices the dockage once on the ticket, and the index reaches the lot passport and market quality detail, but the sale flow never shows it, there is no bin-climate card, and the field DON risk is not carried onto the lot view.

## What the prompt asks for

- A lot card with moisture, temperature, wet-holding hours, field DON risk as a band and the mycotoxin index on a meter with the sample-grade threshold marked.
- The index's three inputs listed beneath it, sourced from actual bin state with the read time.
- A sample-grade banner that says the lot is docked at every outlet until the index falls or the grain is blended, with the reason.
- Bin climate controls (fan, dryer) that preview the moisture and temperature trend and their cost.
- Holding weather beside the controls, with its uncertainty and how it feeds the index.
- An outlet comparison where every outlet applies the same grade and capacity is visible.
- A sale preview lining up grade, dockage estimate and net for the chosen outlet beside the best alternative; a receipt repeating them with the index at sale.
- Field Fusarium/DON risk persisting from the growing season onto the harvested lot.
- A cool, dry bin counterfactual so the lesson is visible.
- Honest stale/unavailable readouts labelled with source and time, never zero.
- Accessibility: meter as number and text band, grade as word plus chip, tabular units, reduced motion snap, plain-language DON/mycotoxin/sample grade, keyboard path, 360 px stacking, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot card with moisture, temp, wet hours, index | partial | partial | partial | Storage slice forwards moisture, temperature, wet hours/limit, index and sample-grade suspicion (`observe-views-slices.ts:244-250`); the passport lists them (`lot-quality.ts:424-427,470-505`) but there is no lot card, meter or threshold |
| Index meter with threshold and inputs | partial | partial | partial | Index appears as a plain `Mycotoxin risk` row (`lot-quality.ts:149-155,313-318,501-502`); the three inputs and the 50-point line are never shown together |
| Field DON risk carried onto the lot | no | no | no | `donRiskPct` is stamped at harvest (`crop-completion-harvest.ts:1105-1170,1454`) and used in the index (`observe-views.ts:1284-1296`), but it is not on `SaleableLotView` (`protocol.ts:1093-1125`) nor the storage slice |
| Sample-grade banner at every outlet | partial | partial | partial | The sale gate has a `Sample grade` warn block (`sale-estimate.ts:270-285`) via `SaleGateBanner` (`sale-gate-banner.tsx:39-108`); the storage desk shows only a `sample grade?` badge (`storage-desk.tsx:755-759`) |
| Grade gate enforced by the engine | yes | yes | yes | `effectiveGradeForLot` caps the grade at every outlet (`drying.ts:1383-1430,1468-1474`) against the 50 threshold (`drying.ts:1240`) |
| Bin climate controls with trend | no | partial | no | Only the generic `manage_storage` form (`action-fields.ts:715-730`); aeration exists in the tool (`storage.ts:1698-1740`) with a 120 c/h fan cost (`storage.ts:271`) |
| Holding weather beside controls | no | no | no | The weather strip has a forecast (`weather-strip.tsx:40-110`) but no bin card places it beside fan or dryer controls |
| Outlet comparison with capacity | partial | partial | partial | `BuyerBoard` compares net by buyer and shows the elevator queue (`market-depth.tsx:255-440`), but the sale wizard only lists counterparty badges (`grain-sale-wizard.tsx:264-281`) and no sample-grain capacity exists (`protocol.ts:1221-1231`) |
| Sale preview beside best alternative | no | no | no | The wizard shows one estimate (`grain-sale-wizard.tsx:119-165`); no alternative outlet is lined up beside it |
| Receipt with index at sale | partial | partial | partial | The generic receipt prints settlement lines and a ticket check (`action-dialog.tsx:997-1080`); the index at sale is not stamped |
| Dockage reaches cash once | yes | yes | yes | One ticket assembles `mycotoxin_dockage` and friends (`elevator.ts:930-1000`) |
| Cool, dry counterfactual | no | no | no | The readout computes the index but no history or comparison stores a counterfactual (`drying.ts:1758-1845`) |
| Unavailable/stale readout state | no | no | partial | A lot without moisture shows `null` and the index falls to 0 (`drying.ts:1780-1800`); no `stale` or `as of` label is rendered |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The sale wizard never prints the mycotoxin index, even though the lot row carries it (`protocol.ts:1112`) and the quality detail elsewhere does (`lot-quality.ts:149-155`).
- The index is shown as a bare number with no threshold, band, inputs or read time (`lot-quality.ts:313-318`), so it reads as a lab measurement.
- `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` cannot be displayed because it is an engine constant (`drying.ts:1240`) with no projection onto the lot view.
- Field DON risk is consumed by the engine (`crop-completion-harvest.ts:1454`) and dropped before the client (`protocol.ts:1093-1125`).
- There is no bin card: fan and dryer controls exist only as a generic `manage_storage` form (`action-fields.ts:715-730`) with no equilibrium moisture, fan hours, cost or index trend (`drying.ts:1193-1208`).
- Ambient temperature and humidity are not paired with a bin, so the holding-weather band never appears beside the controls.
- No outlet capacity for sample grain is modelled or shown; the elevator view has only a generic queue (`protocol.ts:1221-1231`).
- The sale wizard closes into the generic action dialog (`grain-sale-wizard.tsx:83-97`); no receipt stays in the flow with the index at sale or a `Sell another outlet` action.
- No lot history of the index over time exists, though the wet-holding clock advances each Night (`market-system.ts:536-548`).
- A null moisture read yields index 0 rather than `unavailable` (`drying.ts:1780-1800`); the passport would render nothing, which reads as clean.
- The `bin-heating` suggestion routes to `store-grain` rather than cooling or drying (`suggestions.ts:202-224`).

## Proposed UX

- **Grain lot card** on the Storage desk, identical order for every lot: crop and bushels; moisture with safe-storage band; temperature with source and time (`bin sensor, 06:00` or `not read`); wet-holding hours against the limit; field DON risk as a band with `from the field at harvest`; and the index as a 0-100 meter with the sample-grade line marked and a band word (`Low / Watch / Sample`).
- **Index inputs block** under the meter: `24% moisture · 27 °C · 96 wet hours · as of day 141 06:00`, each line carrying its source; a stale read is `as of yesterday 06:00 - stale` and a missing one is `not read`.
- **Sample-grade banner** at the top of the card when the index is over the line: `Sample grade: docked at every outlet until the index falls or the grain is blended`, with the index value and the inputs that moved it.
- **Bin climate strip** beside the banner: `Air 18 °C · 61% RH`, `Fan equilibrium 13.2%`, a fan-hours stepper, `Cost $2.90`, and a projected index `72 -> 58 (estimate)` with `Cool this bin` and `Dry this lot` verbs.
- **Sale flow inline comparison** (inside the existing grain sale wizard, not a new panel): the chosen outlet's row with grade, dockage estimate and net beside the best alternative outlet, both using the same grade, with `no sample-grain capacity today` as a disabled but visible reason.
- **Receipt in the wizard**: outlet, grade at sale, test weight, dockage, net and the index at sale stamped on it, with `Sell another outlet`.
- **History drawer** in the lot card: the index over the season with the holding week shaded and a labelled `if held cool and dry: 21 (estimate)` counterfactual only when the engine can compute it.
- **Empty state**: `No grain in the bin. Harvest fills the lot; the index appears with stored grain.`

## Data and server needs

- `donRiskPct` and its band on `SaleableLotView` (`protocol.ts:1093-1125`) and the storage slice, since the engine already stamps it (`crop-completion-harvest.ts:1454`).
- The sample-grade threshold and the index's input values with source and timestamp, so the meter can mark the line without recomputing it.
- A bin air read (temperature, humidity) and the aeration equilibrium projection with fan cost and projected index from `drying.ts:1193-1208` and `storage.ts:1698-1740`.
- Outlet rows with grade, sample-grain capacity and net per outlet; `ElevatorView` has capacity units but no sample concept (`protocol.ts:1221-1231`).
- A lot history series for the index, or an explicit `history not available`.
- A counterfactual readout only where the engine can compute a cool, dry holding path; otherwise the UI states it cannot.
- A settled index stamp on the sale result details so the receipt can print it.

## Accessibility

- The meter also reads as a number and a text band; grade is a word plus a chip, never colour alone.
- Moisture, temperature, hours and money carry units and tabular figures; the read time is in the same line as the value.
- Reduced motion: the meter snaps to its value with a 150 ms highlight.
- Plain language for `DON`, `mycotoxin` and `sample grade` via the existing glossary entries (`glossary.ts:151-163`).
- Keyboard path: lot row -> Sell -> outlet picker -> Review -> Confirm, with Escape closing and focus returning to the lot row; the meter is announced as `index 62 of 100, sample-grade threshold 70`.
- At 360 px the meter, input lines and comparison table stack per outlet with no horizontal scroll, and outlet rows and buttons are 44 px targets.
- Accessible names contain the visible grade word; axe is clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** wet warm grain grows mould, mould makes toxins, buyers discount suspect grain.
- **Likely misconception:** "The field was fine, so the bin is fine" - field risk is one input; warm wet holding can push a clean lot over the line, and the meter names all three inputs.
- **First success:** cooling a bin and watching the index trend flatten.
- **Teaching order:** lot -> three inputs -> threshold -> sample grade -> outlet comparison -> counterfactual.
- **Safe practice:** practice mode with a small lot and a forgiving threshold.

## Usability risks

- **The index is read as a lab test** - prevention: `estimate from bin conditions` with the inputs and read time; recovery: the grade at sale is the settled consequence.
- **Sample grade is blamed on the buyer** - prevention: the banner names the index and the threshold; recovery: the lot history shows the holding week.
- **A readout disagrees with the bin sensor** - prevention: show each number's source and timestamp; recovery: an unavailable state when the sensor is missing.
- **A spot price ignores the grade while the ticket shows one** - prevention: the comparison uses the same grade for every outlet and flags a mismatch; recovery: the ticket reconciles.
- **An outlet is disabled with an invisible reason** - prevention: it stays in the list, disabled, with `no sample-grain capacity today`; recovery: the refusal is journaled and the list names the outlets that took it.
- **Wet-holding hours stop updating and look like zero** - prevention: the stale age is shown and an unavailable chip appears when the sensor is down; recovery: the history shows the last good read.

## Emotional experience and pacing

- **Before:** wary confidence after a good harvest.
- **During:** slow dread as the wet hours climb, then agency while cooling.
- **After:** relief at a saved grade, or an honest lesson at the dock.
- **Peak and ending:** the peak is the sample-grade banner; the ending is the sale ticket. Remove the feeling that the number is arbitrary.

## Juice and feedback moments

- **Index crosses the watch band** (level 2): the meter shifts to amber with the input that moved named; reduced motion: static band; sound: one low note, opt-in.
- **Bin cools** (level 2): the temperature settles and the index trend flattens; reduced motion: final numbers; sound: a soft fan, opt-in.
- **Sale settles** (level 3, milestone): the ticket posts line by line and the net lands; reduced motion: all lines at once; sound: a ledger click, opt-in.

## Open questions

- Should the player be able to blend a sample lot with a clean one, and at what cost?
- How precise should the index be - a band, or a number with a confidence?
- Should the outlet comparison expose buyer-specific tolerances, or keep the gate uniform?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows moisture, temperature, wet-holding hours, field DON risk and the index with its threshold.
- [ ] Crossing the threshold forces sample grade at every outlet regardless of a caller label.
- [ ] The sale ticket shows the dockage and reaches cash once, with the index at sale on the receipt.
- [ ] A cool, dry bin counterfactual is visible in the history or comparison, or explicitly unavailable.
- [ ] Hardcoded or stale readouts are labelled with source and time, or shown unavailable.
- [ ] No raw tool name, JSON or outlet id appears on the sale surface; the outlet is a picker with name, distance and capacity.
- [ ] Target moisture and temperature are bounded, unit-labelled and defaulted, and the fan cost updates as they change.
- [ ] The sale preview shows grade, dockage and net beside the best alternative before Confirm.
- [ ] The index is labelled an estimate everywhere with its inputs and read time; a missing read is never zero.
- [ ] At 360 px the meter and comparison do not overflow horizontally, targets are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names the behaviour: a lot over the threshold is sample grade at every outlet and the dockage reaches cash exactly once.

## Core dependencies (out of scope)

- The mycotoxin index curve, the grade gate and the dockage are engine quality and settlement rules (`drying.ts`, `elevator.ts`); the UI displays them.
- Field Fusarium risk comes from the crop and disease model (`crop-completion-harvest.ts`); the UI carries it onto the lot.
- Outlet prices, grades and sample-grain capacity are market data; the UI compares them without recomputing.
- The cool, dry counterfactual needs an engine simulation of a holding path; the UI must not invent one.
