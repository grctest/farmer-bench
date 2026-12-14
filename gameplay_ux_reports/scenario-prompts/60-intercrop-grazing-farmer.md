# Intercrop-grazing farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/60-intercrop-grazing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field desk now shows a companion ribbon with one-click entry into the intercrop tools, but the companion card, grazing dialog, termination N-credit preview and settlement, herd-reserve split, rest/parasite readout and empty state are still missing, so the plant-graze-rest-terminate arc is still mostly a generic action form.

## What the prompt asks for

- A field ribbon per field carrying companion identity, age, forage kg, rest days, residual, parasite load and a readiness badge.
- A companion card with planted date, grazing history, minimum termination age and an N-credit estimate with its basis.
- A herd-reserves card that separates grazed feed from purchased feed and shows condition and mortality risk.
- Plant one companion per field (clover, vetch or cereal rye) with seed cost and initial forage shown before confirm.
- Graze an existing ruminant herd for 1-30 days through a dialog with herd, days, expected intake, residual before and after, labor cost and the paddock-rest warning.
- A termination preview showing N credit, residue and forage removed, plus a reason and next valid action when refused.
- A cash-crop interplay card: the competition window while growing, then N available versus cereal-rye immobilization after termination.
- An honest comparison of a grazed companion with a standard cover crop when the credits do not compose.
- Warnings for overgrazing, below-floor residual, un-rested paddock, high parasite load, early termination and immobilization.
- Never hide that the credit is an estimate until termination, which path consumed it, or the rest days remaining.
- A full keyboard path, non-colour readiness, units (kg forage, days, cm residual, kg N/ha, head, AU/ha), chart summaries, reduced motion and 8th-grade copy.
- Plain-language journal and inbox lines, and an empty state explaining what to plant.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Companion ribbon in the Field desk | partial | no | no | `CompanionRibbon` `field-desk.tsx:252-300`, rendered `:370-374`; chip only `:276-278` |
| Field-map companion layer with forage, rest, residual, parasite, readiness | no | no | no | no companion reference in `_astro/src` outside `field-desk.tsx`; only `intercropCompanion` is projected `observe-views.ts:2852-2854` |
| Companion card with N-credit estimate and basis | no | partial | no | `get_intercrop_status` `intercropping.ts:132-192`; profile credit `:173`, age `:171`, rest `:174`, parasite `:175-182`, min age `:183`, eligible `:184`, quality `:185`; inbox shows text and code only `journal-panel.tsx:335-339` |
| Plant companion with seed cost and initial forage | partial | partial | partial | `plant_intercrop` `intercropping.ts:22-45`; dry-run domain `registry.ts:218-224`; result carries only field and cost `engine/intercropping.ts:208-212` |
| Graze with herd, days, residual and rest checks | partial | partial | partial | `graze_cover_crop` `intercropping.ts:46-85`; gates `engine/intercropping.ts:284-336`; result omits residual after, rest days, manure `:417-428` |
| Herd reserves with the grazed-feed contribution | partial | partial | no | `feedReserveKg` `view-model.ts:163-164,211`; herd plan `herd-plan.ts:164-171`; season plan `season-plan.ts:137-139`; no source split |
| Rest and parasite-load readout | no | no | no | status fields `intercropping.ts:174-182`; `PaddockCleanReadout` `observe-views.ts:506-515,828`; no `_astro` component reads it |
| Termination preview with N credit and residue | no | partial | no | `terminate_intercrop` `intercropping.ts:86-131`; engine banks credit `engine/intercropping.ts:455-467` but returns only field and zero cost `:475-479` |
| Cash-crop competition and N credit versus immobilization | no | no | no | factor applied `agronomy.ts:1797`; `qualityFactor` in status `intercropping.ts:185`; no UI and no immobilization term |
| Compare companion with a standard cover crop | no | partial | no | `CoverMixRow` `field-pass-planner.tsx:173-199` from `coverMixCredit` `field-ops-plan.ts:190`; no side-by-side |
| Warnings and next valid action on refusal | partial | partial | partial | `OutcomeBanner` `outcome-banner.tsx:212-254`; engine reasons `engine/intercropping.ts:277-335`; alerts `:514-568` |
| Empty state | no | no | no | `CompanionRibbon` returns `null` when no field has a companion `field-desk.tsx:258` |
| Tutorial, hint or suggestion for the arc | partial | partial | no | generic alert card `suggestions.ts:291-305`; no intercrop hint `hints.ts:3-32`; no objective `tutorial.ts:70-107` |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The ribbon is a chip line, not a field ribbon: `field-desk.tsx:271-299` renders `fieldId · companionId` (`:276-278`), one static note (`:280-282`) and up to four buttons (`:283-296`); no age, forage, rest, residual, parasite load or readiness badge.
- It sits in the Field desk inside the farm office (`office-dialog.tsx:207-208,765-767`), not on the field map or the selected-field card, so the "two layers" never appear where the player looks at the farm.
- Terminated companions keep their chip: `observe-views.ts:2852-2854` projects `intercropCompanion` whenever `field.intercrop` exists, and `companionFields` (`field-desk.tsx:237-250`) never checks `terminatedYearIndex`, so the note promises a credit that is already banked.
- The note is wrong about grazing: "Nitrogen credit settles when the companion is terminated or grazed" (`field-desk.tsx:280-282`); termination banks `profile.nitrogenCreditKgHa` (`engine/intercropping.ts:455-466`), while grazing only returns manure N (`:383-385`) and feed (`:397-406`).
- Multi-field prefill: every action receives `field_id: rows[0]?.fieldId` (`field-desk.tsx:291`), so Graze or Terminate launched from the second chip targets the first field.
- The id fallback `field-${index + 1}` (`field-desk.tsx:242-247`) can be sent as a real `field_id` when an observation has no id.
- Planting cannot preview its forage: `plantIntercrop` returns only `fieldId` and `costCents` (`engine/intercropping.ts:208-212`), and the observation publishes `forageKgHa` only for a cover-mix stand (`observe-views.ts:2855-2859`), not for a companion field.
- Grazing cannot preview its cost to the paddock: the result carries cost, consumed forage, feed value, overgrazed and parasite load (`engine/intercropping.ts:417-428`), but not residual after, rest days or manure N, which live only in the stored record (`:367-379`).
- Termination cannot teach the payoff: `terminateIntercrop` returns `{ fieldId, costCents: 0 }` (`engine/intercropping.ts:475-479`); the N credit and residue (`:455-467`) never reach the inbox or the field observation.
- The only N-credit number in the UI path is the static profile value from `get_intercrop_status` (`intercropping.ts:173`), with no estimate-versus-settled distinction.
- No herd-reserve link: `feedReserveKg` is one total (`view-model.ts:163-164,211`) shown in the herd plan (`herd-plan.ts:164-171`) and season plan (`season-plan.ts:137-139`); the grazing increment (`engine/intercropping.ts:399-406`) is not separated from purchased feed and has no history.
- Rest and parasite data exist but are unrendered: `PaddockCleanReadout` (`observe-views.ts:506-515`) is projected at `:828`, and no `_astro` component reads `parasiteLoad`, `restDays` or `daysToClean`.
- The four tools remain specialist-only: absent from `DEFINITIONS` (`action-catalog.ts:42`), they are dropped from chores in `GameScreen.tsx:263-267` and reach the ribbon only because `buildGameActions` appends uncovered tools (`action-catalog.ts:1261-1277`) and the office dialog receives all actions (`GameScreen.tsx:1049-1057`).
- A disabled ribbon action explains itself only through `title` (`field-desk.tsx:288-289`), which keyboard and screen-reader users may never hear.
- `glossary.ts:64-69` defines Cover crop but not companion, intercrop, residual, N credit, immobilization, AU/ha or parasite load.
- No teaching layer: `ACTION_HINTS` (`hints.ts:3-32`) has no intercrop or grazing key, and the objective list (`tutorial.ts:70-107`) is plant/tend/harvest/sell/day 7 only.
- Suggestions surface the standing-companion alert as a raw "Handle terminate_intercrop" card (`suggestions.ts:291-305`); there is no "Clover is ready to graze" card and no residual or rest reasoning.

## Proposed UX

- **Companion ribbon on the field map and the selected-field card**, with the office Field desk keeping a compact copy: one row per companion field showing the profile label, age, forage kg, rest days and a readiness icon plus word (planted, grazing, resting, ready, terminated).
- **Companion card:** planted date, standing forage, grazing history (days, residual, parasite, overgrazed), minimum termination age with an eligibility date, the N-credit estimate labelled "profile estimate - settles at termination", and the competition factor while a cash crop grows.
- **Grazing dialog:** herd picker with species, head and reserve; days stepper 1-30; expected intake; residual before → after; labor cost; rest days it costs; the paddock-rest warning; and a confirm preview showing feed credited, manure N returned and the reserve delta.
- **Herd reserves card:** the total plus a "from grazing" share, a history line per grazing bout, and condition and mortality risk.
- **Termination preview:** N-credit estimate, residue and forage removed, with an explicit reason and next valid action when ineligible; after confirm, a settlement line that names the companion as the credit path.
- **Cash-crop interplay card:** competition window and factor while growing; after termination, N available versus the rye immobilization note, or an honest "not modelled".
- **Empty state:** "No companion crop. Plant clover, vetch or cereal rye under a cash crop to feed the herd and the soil." with a Plant companion button.
- **Primary flow:** plant a companion → the ribbon fills → graze within limits → rest → terminate → read the settled credit.
- **Per-chip actions:** each chip owns its Graze and Terminate buttons (prefilling that field), and Terminate becomes a "Terminated" state after the credit is banked.

## Data and server needs

- Extend the field observation (`observe.ts:1038`) with companion age, planted day, terminated flag, grazing bouts (days, residual, parasite, manure, overgrazed), rest days, termination eligibility, competition factor and settled N credit; today only `intercropCompanion` is projected (`observe-views.ts:2852-2854`).
- Publish the settled termination credit and residue in `terminateIntercrop`'s result (`engine/intercropping.ts:475-479`) and in the field observation, and label the profile estimate separately (`intercropping.ts:173`).
- Publish grazing consequences in the `graze_cover_crop` result: residual after, rest days, manure N and labor cost (they exist in the record at `engine/intercropping.ts:367-379` but are dropped at `:417-428`).
- Add a `CompanionDeskView` to `DeskViews` (`desk-views.ts:3`) fed by `get_intercrop_status` (`intercropping.ts:132-192`), so the status read is a card rather than a tool result.
- Split herd feed reserve by source in the herd projection (`view-model.ts:163-164,211`) and expose the grazing history.
- Surface `PaddockCleanReadout` (`observe-views.ts:506-515,828`) in a rest and parasite card, and place the cover-mix credit (`field-pass-planner.tsx:173-199`) beside the companion credit for the honest comparison.
- Keep the refusal reason and enabling tool on every path; `engine/intercropping.ts:277-335` does, but an already-terminated companion gets a bare `PRECONDITION_FAILED` (`:443-445`) with no next action.

## Accessibility

- Keyboard path: office → Fields tab → ribbon buttons → generic `ActionDialog`, which traps focus (`action-dialog.tsx:64`) and has a preview stage (`:65`); the ribbon uses native `Button`, so tab order works, but disabled buttons with title-only reasons (`field-desk.tsx:288-289`) are skipped and unexplained.
- No colour-only readiness is possible yet because there is no readiness encoding at all; when it lands, every state needs an icon and a word, not just the outline badge at `field-desk.tsx:276-278`.
- Units: the ribbon and note carry none, and the N credit appears only as the key `nitrogenCreditKgHa` in a tool result (`intercropping.ts:173`); the form's generated schema cannot be relied on for kg N/ha, cm or head labels.
- Charts: no forage or rest chart exists, so text summaries and table toggles are pending with the feature.
- Reduced motion: the ribbon has no motion; the proposed grazing and termination beats need static fallbacks before they ship.
- Copy: "intercrop", "companion" and "N credit" are jargon with no glossary entry (`glossary.ts:64-69`), so 8th-grade comprehension is not met.

## Player mental model and learnability

- **Prerequisites:** plants grow, animals eat forage, grazing returns manure, a rested paddock regrows, and legumes can add nitrogen.
- **Likely misconception:** the ribbon itself teaches that grazing settles the N credit (`field-desk.tsx:280-282`), when only termination banks the profile credit (`engine/intercropping.ts:455-467`) and grazing pays manure N (`:383-385`); "companion = cover crop" is also invited because Cover crop is the only related glossary term (`glossary.ts:64-69`).
- **First success:** the chip appearing after planting, then opening Graze cover crop from the ribbon.
- **Teaching order:** today it is ribbon → generic form; the prompt's plant → read forage → graze → rest → terminate → credit is not represented.
- **Safe practice:** dry-run preview (`registry.ts:218-224`) through the generic dialog is the only sandbox; there is no companion practice scenario.

## Usability risks

- **A graze is assumed free** - prevention: the preview shows cost (`engine/intercropping.ts:420-426`) but not residual after, rest days or manure; recovery: no field history exists to show regrowth lag.
- **The N credit is assumed settled after grazing** - prevention: the ribbon note currently says the opposite of the engine; recovery: no settlement card exists.
- **The companion credit is assumed to stack with a standard cover crop** - prevention: no path label on either credit; recovery: the field nutrient ledger cannot show which path paid.
- **Trust risk - the herd reserve jumps without explanation** - prevention: the reserve is one total (`view-model.ts:163-164,211`); recovery: no reserve history.
- **Terminating an already-terminated companion** - prevention: the chip persists (`observe-views.ts:2852-2854`) and the action stays enabled; recovery: a bare `PRECONDITION_FAILED` (`engine/intercropping.ts:443-445`) with no next step.
- **Acting on the wrong field** - prevention: none, the prefill is always the first chip (`field-desk.tsx:291`); recovery: the action form's field input is the only place to notice.

## Emotional experience and pacing

- **Before:** curiosity is muted - the ribbon is a text chip strip, so a field with two layers does not look like a puzzle.
- **During:** grazing is a form; there is no forage bar falling or reserve bar rising, so the pleasure of animals doing useful work is not staged.
- **After:** termination ends in "Done." with no N line, so the satisfaction of a credit landing never happens, and overgrazing has no visible setback beyond a number in the record.
- **Peak and ending:** the first settled N credit should be the peak but nothing displays it; the season recap has no grazed days, feed credited or N returned lines, so the ending is an anti-climax.

## Juice and feedback moments

- **Companion planted** (level 1): today the chip appears with no transition; make the chip and age counter settle in, with the forage number rolled once. Reduced motion: static chip. Sound: none.
- **Herd grazing** (level 2): the forage number falls while the reserve number rises, both with `tabular-nums` ending on the settled values. Reduced motion: final numbers. Sound: soft herd ambience, opt-in.
- **Termination credit** (level 3): the N credit line posts in the journal and the nutrient card counts up to the settled value exactly. Reduced motion: static card. Sound: one warm soil thump, opt-in. Keep level 3 for the first termination only; routine terminations drop to level 1 by the novelty budget.
- **Residual warning** (level 2): a calm amber inline card with the residual and the move-herd action, never a red flash. Reduced motion: static card. Sound: one low note, opt-in.
- None of these exist yet: the ribbon has no motion, and the only related event is the generic journal rise with no companion-specific line.

## Open questions

- Should the player see kg of forage or days of feed - which is more intuitive for a student?
- Is the N credit best taught as a number, a soil colour, or a next-crop yield comparison?
- How do we make the rest period feel active rather than empty?
- Should a companion ever be worth terminating early, and how is that tradeoff shown?
- Does grazing ever bank part of the N credit, or is manure N the only grazing return - the ribbon note and the engine disagreement must be resolved first.
- Should the ribbon live on the map before the office, and at how many companion fields does it need its own panel?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only one companion is active per field, and a second plant is refused with a reason.
- [ ] Grazing requires an existing ruminant herd and shows residual, rest and labor before confirm.
- [ ] A paddock below its rest requirement warns before grazing.
- [ ] The N credit and residue are estimated before termination and settled after it.
- [ ] The field shows which path consumed the N credit - companion or standard cover.
- [ ] Herd reserve changes from grazing are separated from purchased feed.
- [ ] Termination is one-time and year-boundary safe.
- [ ] An unavailable termination states its reason and next action.
- [ ] Each ribbon chip's actions prefill that chip's field, and a terminated companion shows a terminated state rather than a live action.
- [ ] The ribbon note never claims a grazing settles the N credit unless the engine does.

## Core dependencies (out of scope)

- Companion competition, forage growth, grazing intake, N credit, residue and immobilization are engine models; the UI displays their outputs.
- Seed and feed costs, cover-crop profiles and nutrient recommendations are catalog/engine truth.
- Paddock rest, grazing limits, herd ticks and work orders are engine rules; the UI surfaces the state and the reason.
- The settled N credit and any immobilization penalty must be engine-published before the UI can show them; the engine currently banks the flat profile credit (`engine/intercropping.ts:455-467`) with no immobilization term.
- If the engine cannot terminate a companion-only field, the UI shows the refusal with its reason rather than promising a credit it cannot pay.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`): complete herd projection; species module registry.
- **Still open:**
  - The ribbon is a chip line, not a field ribbon: `field-desk.tsx:271-299` renders `fieldId · companionId` (`:276-278`), one static note (`:280-282`) and up to four buttons (`:283-296`); no age, forage, rest, residual, parasite load or readiness badge.
  - It sits in the Field desk inside the farm office (`office-dialog.tsx:207-208,765-767`), not on the field map or the selected-field card, so the "two layers" never appear where the player looks at the farm.
  - Terminated companions keep their chip: `observe-views.ts:2852-2854` projects `intercropCompanion` whenever `field.intercrop` exists, and `companionFields` (`field-desk.tsx:237-250`) never checks `terminatedYearIndex`, so the note promises a credit that is already banked.
  - The note is wrong about grazing: "Nitrogen credit settles when the companion is terminated or grazed" (`field-desk.tsx:280-282`); termination banks `profile.nitrogenCreditKgHa` (`engine/intercropping.ts:455-466`), while grazing only returns manure N (`:383-385`) and feed (`:397-406`).
  - Multi-field prefill: every action receives `field_id: rows[0]?.fieldId` (`field-desk.tsx:291`), so Graze or Terminate launched from the second chip targets the first field.
  - The id fallback `field-${index + 1}` (`field-desk.tsx:242-247`) can be sent as a real `field_id` when an observation has no id.
  - Planting cannot preview its forage: `plantIntercrop` returns only `fieldId` and `costCents` (`engine/intercropping.ts:208-212`), and the observation publishes `forageKgHa` only for a cover-mix stand (`observe-views.ts:2855-2859`), not for a companion field.
  - Grazing cannot preview its cost to the paddock: the result carries cost, consumed forage, feed value, overgrazed and parasite load (`engine/intercropping.ts:417-428`), but not residual after, rest days or manure N, which live only in the stored record (`:367-379`).
  - Termination cannot teach the payoff: `terminateIntercrop` returns `{ fieldId, costCents: 0 }` (`engine/intercropping.ts:475-479`); the N credit and residue (`:455-467`) never reach the inbox or the field observation.
  - The only N-credit number in the UI path is the static profile value from `get_intercrop_status` (`intercropping.ts:173`), with no estimate-versus-settled distinction.
  - No herd-reserve link: `feedReserveKg` is one total (`view-model.ts:163-164,211`) shown in the herd plan (`herd-plan.ts:164-171`) and season plan (`season-plan.ts:137-139`); the grazing increment (`engine/intercropping.ts:399-406`) is not separated from purchased feed and has no history.
  - Rest and parasite data exist but are unrendered: `PaddockCleanReadout` (`observe-views.ts:506-515`) is projected at `:828`, and no `_astro` component reads `parasiteLoad`, `restDays` or `daysToClean`.
  - The four tools remain specialist-only: absent from `DEFINITIONS` (`action-catalog.ts:42`), they are dropped from chores in `GameScreen.tsx:263-267` and reach the ribbon only because `buildGameActions` appends uncovered tools (`action-catalog.ts:1261-1277`) and the office dialog receives all actions (`GameScreen.tsx:1049-1057`).
  - A disabled ribbon action explains itself only through `title` (`field-desk.tsx:288-289`), which keyboard and screen-reader users may never hear.
  - `glossary.ts:64-69` defines Cover crop but not companion, intercrop, residual, N credit, immobilization, AU/ha or parasite load.
  - No teaching layer: `ACTION_HINTS` (`hints.ts:3-32`) has no intercrop or grazing key, and the objective list (`tutorial.ts:70-107`) is plant/tend/harvest/sell/day 7 only.
  - Suggestions surface the standing-companion alert as a raw "Handle terminate_intercrop" card (`suggestions.ts:291-305`); there is no "Clover is ready to graze" card and no residual or rest reasoning.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
