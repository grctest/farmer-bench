# Pasture and grazing-lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the only pasture surfaces are one generic Manage pasture action and generic paddock records; there is no pasture map, rotation board, stocking card, reserves card or lease sheet, even though the engine already publishes paddock rest, parasite and grazing-reserve readouts and the rotation tools exist.

## What the prompt asks for

- A Land desk with a Pasture map, Lease sheet, Rotation board, Stocking card, Reserves card and season summary.
- Herd forage demand, leased acres or AUMs, standing forage, paddock rest, residual, water, fence and stocking density seen before the herd moves.
- `lease_pasture` by acres plus per-acre rate or by AUM plus per-AUM rate, mutually exclusive, with the basis and rent schedule shown.
- Assigning pasture, checking rotation, grazing a paddock, rotating on, checking fence and heating water, without assuming a paddock-creation tool.
- Rest after the herd leaves, with parasite decay and degraded ceilings recovering, and no invented rest action.
- Animal-unit conversion, aggregate acres, sustainable density, and the condition penalty and mortality uplift when overstocked.
- Grazed feed sufficiency, reserve cover, condition, product outcomes and stored forage as a winter fallback without double counting.
- A year judgement: rent, feed, condition, mortality and terminal NAV, with technical support reported separately from economic viability.
- Manual tools for lease, assign, status, check, rotate, graze, fence, water and lease status; an AI view of lease/rotation calls and rejected codes.
- Preview before commitment, warnings, honesty about the AUM conversion and density band, and the F1 intake/density discrepancy shown rather than smoothed.
- Keyboard map navigation, non-color status, units with a toggle, a table view, reduced motion, opt-in sound, and first-use explanations of AUM, residual, rest and stocking density.
- Practice mode, and journal rejections with a plain code and the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pasture map with paddock tiles (grass, rest, water, fence, herd) | no | no | no | No map component; `field-desk.tsx:12-14,288-305` treats paddocks as generic field records |
| Lease sheet with acre/AUM tabs, rate, basis, rent schedule, annual preview | no | partial | no | `lease_pasture` is reachable from Land quick actions (`land-desk.tsx:218-225`); the generic dialog has no mode tabs or conversion |
| Rotation board sorted by rest with residual warning and next paddock | no | partial | no | `check_rotation` exists (`registry/housing.ts:1145`) but no board renders its verdict |
| Stocking card (AU, acres, density vs band, overstock penalty) | no | no | no | Only housing headroom is shown (`animals-desk.tsx:999-1030`); no pasture density view |
| Reserves card (intake, stored feed, cover days, condition) | partial | partial | no | Herd page shows reserve meters and condition (`animals-desk.tsx:690-691`; `herd-plan.ts:352-420,469-522`) |
| Paddock card with Graze, Rotate on, Fix fence, Heat water | no | partial | no | Tools exist (`registry/housing.ts:1132,1298,1323`; fence/water nearby) but only appear as generic action buttons |
| Rest days and residual shown before grazing, penalty after | no | no | no | Engine gates at 21 days rest and 8 cm residual (`grazing.ts:80-85`); observation publishes `restDays` (`observe-views.ts:740-765`) but no UI shows it |
| Pasture lease status and rent schedule | partial | partial | no | Lease files show acres, rent, term end and notice (`land-desk.tsx:444-488`); no AUM basis or schedule |
| Season summary separating technical support from economic viability | no | no | no | `season-recap.ts:295` builds a generic recap with no pasture or grazing section |
| Empty state teaching the first pasture lease | no | no | no | No pasture-specific empty state exists |
| Journal rejection with plain code and next action | partial | partial | no | `language.ts:3-38` maps generic codes; no grazing codes such as `PASTURE_REST_REQUIRED` |
| AI view of lease/rotation calls and rejected codes | no | no | partial | `AIScreen.tsx:74,806-820` is a job log; `decision-trace.ts:29` maps `manage_pasture` to animals but has no rotation grouping |

## Gaps

- **No pasture surface at all.** The action catalog exposes a single `Manage pasture` entry (`action-catalog.ts:199-203`); there is no map, rotation board, stocking card or reserves card anywhere in the dashboard.
- **Rich observation is unprojected.** The engine publishes a `graze` readout per paddock - parasite load, days to clean, `restDays`, `restDaysRequired` (`observe-views.ts:507-515,740-765`) - and a `grazingReserve` (`housing-grazing.ts:178-183`, included at `observe-views.ts:850`), but `buildDesks` forwards neither (`sessions/observation.ts:610-652`).
- **Rotation tools are hidden in Manual.** `rotate_pasture`, `check_rotation`, `graze_paddock`, `assign_pasture`, `fence_check` and the water tool are specialist registry entries (`registry/housing.ts:1125-1330`), not guided chores with paddock pickers.
- **The lease basis is not taught.** `lease_pasture` accepts acres or AUM, clamps both rates and echoes ignored args (`registry/leases.ts:1331-1390`); `GRAZING_ACRES_PER_AUM = 1` (`lease-engine.ts:94`) appears nowhere in the UI.
- **The rest and residual gates are invisible.** A player can only learn 21-day rest and 8 cm residual (`grazing.ts:80-85`) by being refused, and the refusal has no glossary or recovery card.
- **Stocking pressure has no face.** Density, the sustainable band, condition penalty and mortality uplift are engine results with no card; overstocking is felt only later as poor condition.
- **Per-field intake is not shown.** When intake debits one field while density aggregates every acre (F1), the map cannot show the discrepancy because no intake readout is projected.
- **No season pasture summary** of rent, feed, condition, mortality and terminal NAV, let alone the technical-versus-economic split.
- **Glossary holes.** `animal-unit` exists (`glossary.ts:215-221`) but AUM, residual, rest and stocking density do not.
- **No guiding suggestion.** `suggestions.ts:97-341` has no rotation, residual or stocking suggestion.

## Proposed UX

- **Pasture map (Land desk tab, beside the lease list):** paddock tiles sized by acres, each with a grass-height bar, a rest ring (`12 / 21 d`), water and fence icons with words, and the herd's current paddock outlined. A `Map | Table` toggle switches to a sortable table. Cap the tile grid and show "N more paddocks" rather than rendering an unbounded map.
- **Lease sheet:** a two-tab segmented control `Per acre | Per AUM`; the inactive basis input is disabled; the active field shows the rate and the conversion line ("1 AUM = 1 acre of pasture"), then the annual cost preview, the rent schedule and a confirm.
- **Rotation board:** paddocks sorted by rest days descending, each row with residual cm, a gate verdict (`Ready`, `Rest 9d more`, `Fence down`, `Water frozen`), and a "Next: P-3 because 24 days rest and 12 cm residual" recommendation; one click opens the rotate preview.
- **Stocking card:** animal units, total pasture acres, density against the sustainable band as a marked meter, and the consequence line when over ("condition -X%, mortality +Y%") in plain words.
- **Reserves card:** grazed intake, stored forage, cover days and condition, with pasture never counted twice against stored feed.
- **Paddock card:** grass height, residual, rest, water, fence and herd; verbs `Graze`, `Rotate on`, `Fix fence`, `Heat water`; rotating both grazes the destination and starts rest on the vacated paddock, and the card says so.
- **Flow:** Land -> Pasture -> read the map -> lease acres or AUM -> assign a field -> check rotation -> graze or rotate -> watch rest and condition -> review the season summary.

## Data and server needs

- Add a typed `pasture` slice to `DeskViews` (`protocol.ts:931-962`) built in `buildDesks` (`sessions/observation.ts:610-652`): paddocks (acres, standing kg/ha, residual cm, rest days, water, fence, herd id), `grazingReserve`, per-field intake, animal units, density band and condition.
- Reuse `PaddockState` (`grazing.ts:40-61`), the `graze` readout (`observe-views.ts:740-765`) and `GrazingReserveView` (`housing-grazing.ts:178-183`) rather than inventing a second model.
- Expose the lease basis and rent schedule on the lease projection, and include `ignoredArgs` from `lease_pasture` in the preview.
- Extend `PreviewResult.details` for graze/rotate/lease with rent, expected grazing days, rest reset, density after the move and condition risk.
- Add paddock and herd as catalog targets for `rotate_pasture`, `graze_paddock` and `lease_pasture` so the dialog prefills from the map selection.
- Project fence, water and rest alerts into the deadline/alert surfaces with the enabling tool.
- Add grazing refusal codes to `language.ts` (`PASTURE_REST_REQUIRED`, `RESIDUAL_TOO_LOW`, `FENCE_DOWN`, `WATER_FROZEN`, `HOUSING_FULL`).
- Map rotation tools to a visible domain in `decision-trace.ts`.

## Accessibility

- Keyboard: map tiles are focusable with arrow-key navigation and a visible focus ring; the lease tabs use Home/End; the table toggle is a real control. The herd-page tablist is the existing pattern to copy (`animals-desk.tsx:608-626`).
- No colour-only status: rest, residual, water and fence each carry an icon and a word; the stocking band carries a number.
- Units: acres, AUM, kg, cm, days, $ with tabular figures and a unit toggle; hectares where the session reports them.
- The map has a table view with one row per paddock; the F1 discrepancy is a line in that table, not a smoothed tile.
- Reduced motion removes tile transitions but keeps the rest ring and numbers (`global.css:216-220`); sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** grass grows back when rested, cows eat a lot, and rented land has rent and terms.
- **Likely misconception:** "a paddock with green grass is ready." Rest days and residual height matter more than colour; the paddock card must show both before the graze button.
- **First success:** one full rotation where the herd gains condition and the first paddock starts recovering.
- **Teaching order:** the map, then a lease, then a graze, then a rotate, then rest, then stocking density.
- **Safe practice:** a practice herd; every grazing decision shows a preview; the lease is confirmed with its cost.

## Usability risks

- **The herd is grazed on an unrested paddock** - prevention: the rest bar and gate word sit on the tile and disable the verb; recovery: the board shows the regrowth penalty after.
- **AUM and acres are confused** - prevention: the lease sheet shows the conversion and total animal units before confirm; recovery: the stocking card explains both numbers.
- **Overstocking is not felt until condition falls** - prevention: density against the band is always shown; recovery: the condition penalty and mortality uplift are explained.
- **Trust mismatch: all acres count for density but only one field is eaten** - prevention: the map shows actual intake per field and names the density basis; recovery: the season summary names the engine gap rather than smoothing it.

## Emotional experience and pacing

- **Before:** landless ambition - a herd and a map.
- **During:** attentive walking of the paddocks, a satisfied rotation, tension when grass is short.
- **After:** relief when the herd is fed and the pasture recovers; worry at a rent decision.
- **Peak and ending:** the first full rotation cycle is the peak; the year-end NAV with the herd in good condition is the ending. Remove vagueness: every decision shows what it costs in grass, money and days.

## Juice and feedback moments

- **Rotation complete** (level 2): the vacated tile fades to resting and the rest counter starts; reduced motion: static tile change; sound: soft grass, opt-in.
- **Lease signed** (level 3): the new field outline settles with its rent chip; reduced motion: static outline; sound: one warm stamp, opt-in.
- **Stocking warning** (level 2): a calm amber card with density and the consequence; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the unit be acres or hectares by default for a student?
- How much of the AUM math should be shown versus done for the player?
- Is the pasture map the primary teaching surface, or the rotation list?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Leasing accepts exactly one basis (acres or AUM) and shows the conversion and rent schedule before confirm.
- [ ] A leased field's path to grazable is explained without assuming a paddock-creation tool.
- [ ] Rest days and residual are shown before a paddock can be grazed, and the penalty is explained after.
- [ ] Rotating rests the vacated paddock and the rest is visible on the tile.
- [ ] Stocking density against the sustainable band is always visible, and overstocking consequences are explained.
- [ ] Grazed intake reaches sufficiency and reserves without double counting pasture.
- [ ] The UI shows actual per-field intake when density aggregates all acres.
- [ ] The season summary separates technical support from economic viability.
- [ ] Any value the engine does not publish - a future grass height, a rest forecast - shows an honest unavailable state.

## Core dependencies (out of scope)

- Lease calculation and rent settlement, paddock rest, residual, growth, parasite decay, animal-unit conversion, stocking penalties, pasture intake and condition drift are engine-owned (`grazing.ts`, `lease-engine.ts`); the UI displays their results.
- Intake debiting only the first eligible field while density aggregates all pasture acres (F1), honoured rate inputs being listed as ignored (F2), and a 65th paddock throwing a `TypeError` (F3) are engine issues; the UI must show the discrepancy and cap the paddock map gracefully rather than crash.
