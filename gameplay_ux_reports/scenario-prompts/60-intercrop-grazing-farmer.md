# Intercrop and companion grazing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/60-intercrop-grazing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported for the companion layer - the engine has plant, graze, rest and terminate tools plus a status read, but the dashboard has no companion surface at all: no field ribbon, no companion card, no grazing dialog, no herd-reserve link and no N-credit readout, and the tools are hidden specialist actions.

## What the prompt asks for

- A Fields card and a Companion Layer panel with a field ribbon showing companion, age, forage, rest, residual and termination readiness.
- A Herd card with feed reserves, condition and mortality risk, marking the grazed-feed contribution.
- Plant one companion per field (clover, vetch or cereal rye) with seed cost and initial forage shown before confirm.
- Graze an existing ruminant herd for 1-30 days, respecting paddock rest, residual and forage floor.
- See the minimum age, the N credit and residue before terminating, and get the credit once.
- Show the cash-crop interplay: competition before termination, then N credit versus cereal-rye immobilization.
- Compare a grazed companion with a standard cover crop honestly, since credits may not compose.
- Warnings for overgrazing, residual below floor, un-rested paddock, high parasite load, early termination and immobilization risk.
- Never hide that the N credit is an estimate until termination, which path consumed it, or the rest days remaining.
- Full keyboard path, non-colour readiness, units (kg forage, days, cm residual, kg N/ha, head, AU/ha), chart summaries, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Companion field ribbon (companion, age, forage, rest, readiness) | no | no | no | zero `intercrop`/`companion` references in `src/_astro`; only `intercropCompanion` is published `observe-views.ts:2843` |
| Companion card with N-credit estimate and basis | no | partial | no | `get_intercrop_status` returns it `intercropping.ts:135-190`; specialist read only |
| Plant companion with seed cost and forage | no | yes | partial | `plant_intercrop` `intercropping.ts:26-44`; profile costs `engine/intercropping.ts:42-87` |
| Graze with herd, days, residual and rest checks | no | partial | partial | `graze_cover_crop` `intercropping.ts:49-84`; engine gates `engine/intercropping.ts:255-340` |
| Herd reserves with grazed-feed contribution | partial | partial | no | herd feed reserve in the map tile `view-model.ts:163-171`; no grazing split |
| Rest and parasite load readout | no | no | no | returned by `get_intercrop_status` `intercropping.ts:174-182`; no component |
| Termination preview with N credit and residue | no | partial | no | `terminate_intercrop` `intercropping.ts:89-129`; engine credit `engine/intercropping.ts:432-476` |
| Cash-crop competition and N credit versus immobilization | no | no | no | engine factor `agronomy.ts:1797`; no UI |
| Compare companion with a standard cover crop | no | no | no | cover-mix credit exists separately `field-pass-planner.tsx:173-199`; no comparison |
| Warnings and next valid action on refusal | partial | partial | partial | `OutcomeBanner` `outcome-banner.tsx:196-260` shows code and enabling tool |
| Empty state | no | no | no | no companion surface |
| Tutorial, hints or suggestion for the arc | no | no | no | `tutorial.ts:70-107`; `hints.ts:3-32`; `suggestions.ts:97-341` |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- No companion UI exists: searching `src/_astro` for `intercrop` or `companion` returns nothing, and the only projected datum is `intercropCompanion` (`observe-views.ts:2841-2843`).
- The four tools are specialist-only. `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` and `get_intercrop_status` are registered (`intercropping.ts:26`, `:49`, `:89`, `:135`) but absent from `DEFINITIONS` (`action-catalog.ts:42`), so `GameScreen` filters them out of the chores list (`GameScreen.tsx:261-265`) and they appear only in More tools and office quick actions.
- The rich status read (`ageDays`, `forageKgHa`, `nitrogenCreditKgHa`, `restDays`, `parasiteLoad`, `minimumTerminationAgeDays`, `terminationEligible`, `qualityFactor`, alert count; `intercropping.ts:168-190`) is a tool result whose details are not rendered: the inbox shows only text and code (`journal-panel.tsx:296-343`) and `OutcomeBanner` shows the code (`outcome-banner.tsx:196-260`).
- Grazing has no guided entry: herd and days are free typed args, and the engine's refusals (`PRECONDITION_FAILED` with reason and enabling tool, `engine/intercropping.ts:273-340`) arrive as an outcome code.
- Herd reserves show only a total (`view-model.ts:163-171`); the grazing response's `feedValueCents`, `forageConsumedKgHa`, `overgrazed` and `parasiteLoad` (`engine/intercropping.ts:418-425`) are never separated from purchased feed.
- There is no N-credit settlement view: the termination returns the credit, but no card shows the estimate before and the settled credit after, or which path consumed it.
- The cover-mix credit card (`field-pass-planner.tsx:173-199`) is the nearest analogue and proves the gap: it shows stage, biomass, service credit and a termination window for a `cover_mix` stand, not for a companion.
- The glossary defines Cover crop (`glossary.ts:64-69`) but not companion, residual, N credit, immobilization, AU/ha or parasite load.
- `hints.ts:3-32` has no grazing hint, `suggestions.ts:97-341` never suggests grazing a ready companion, and `tutorial.ts:70-107` has no companion objective.

## Proposed UX

- **Companion Layer panel (Fields tab):** a field selector and a ribbon per field - companion icon and name, age in days, standing forage kg, rest days, residual cm, parasite load and a readiness badge (planted, grazing, resting, ready to terminate, terminated) with a word and an icon.
- **Companion card:** identity, planted date, forage, grazing history, minimum termination age, N-credit estimate with its basis ("profile credit - not your field's measured credit") and a one-line cash-crop competition note.
- **Grazing dialog:** herd picker with head and species, days stepper 1-30, expected intake, residual before and after, labor cost, and the paddock-rest warning; the confirm previews the feed credited, the manure returned and the rest days it costs.
- **Herd reserves card:** feed days, reserve value, condition and mortality risk, with a "from grazing" share separated from purchased feed and a history line.
- **Termination preview:** N credit, residue, forage removed and an explicit refusal reason with the next valid action when ineligible.
- **Cash-crop interplay card:** competition window and factor while growing; after termination, the N available versus the rye immobilization penalty.
- **Primary flow:** plant a companion -> watch the ribbon -> graze within limits -> rest -> terminate -> read the settled credit.
- **Empty state:** "No companion crop. Plant clover, vetch or cereal rye under a cash crop to feed the herd and the soil."

## Data and server needs

- Project `intercrop` state per field into `TurnContext.fields`: companion id, planted year/day, grazing bouts, terminated year, forage kg, rest days, parasite load and termination eligibility. Today only `intercropCompanion` is projected (`observe-views.ts:2843`).
- Map `get_intercrop_status` into a catalog verb and a typed `CompanionDeskView` in `DeskViews` (`protocol.ts:931-962`).
- Surface `plant_intercrop`, `graze_cover_crop` and `terminate_intercrop` as Guided chores with field and herd pickers; they are specialist today (`action-catalog.ts:42`, `GameScreen.tsx:261-265`).
- Extend `PreviewResult.details` for grazing with feed credited, manure N returned, residual after, rest days, labor cost and overgrazing flag, and for termination with estimated versus settled N credit.
- Separate herd reserve sources (grazed versus purchased) in the herd projection (`view-model.ts:163-171`).
- Show the standard-cover path beside the companion path so the credit is not double counted; the engine has both (`engine/intercropping.ts:432-476`, `engine/crop-operations.ts:1622-1623`).
- Keep `redactSeeds` (`observation.ts:64-91`): forage and herd figures survive redaction.

## Accessibility

- Keyboard path: map -> Fields -> companion -> dialog -> confirm; focus is trapped and restored.
- No colour-only readiness: each state carries an icon and a word.
- Units everywhere: kg forage, days, cm residual, kg N/ha, head, AU/ha.
- The forage and rest charts have text summaries and table toggles.
- Reduced motion removes the field and herd animations; the numbers are final.
- Copy is 8th-grade; companion, residual, N credit, immobilization, AU/ha and parasite load open the Handbook on first use.

## Player mental model and learnability

- **Prerequisites:** plants grow and animals eat them; grazing removes forage but returns manure; a rested paddock regrows; legumes can add nitrogen.
- **Likely misconception:** grazing a companion is free feed, and any cover-crop credit is the same - the graze preview must show residual and rest cost, and the termination card must show the actual credit path.
- **First success:** planting a companion and watching forage appear on the ribbon.
- **Teaching order:** plant, read forage, graze within limits, rest, terminate, read the credit.
- **Safe practice:** practice mode with a forgiving field; grazing can be previewed; termination is one-time and previewed.

## Usability risks

- **A graze is assumed free** - prevention: the dialog shows labor cost, residual after and the rest days it will cost; recovery: the field history shows the regrowth lag.
- **The N credit is assumed paid at planting** - prevention: the credit is labelled estimate until termination and shown on the termination card; recovery: the soil nutrient panel after termination.
- **The companion credit is assumed to stack with a standard cover crop** - prevention: the interplay card shows which path consumed the credit; recovery: the field nutrient ledger lists one line, not two.
- **Trust risk - the herd reserve jumps without explanation** - prevention: the reserve card separates grazed feed from purchased feed; recovery: the reserve history shows the grazing entry.
- **A below-floor residual is grazed anyway** - prevention: the dialog warns and the engine refuses below the floor; recovery: the move-herd action.

## Emotional experience and pacing

- **Before:** curiosity - a field with two layers is a small puzzle.
- **During:** the pleasure of watching animals do useful work, tempered by rest and residual discipline.
- **After:** satisfaction when the termination credit lands; a lesson when overgrazing sets the field back.
- **Peak and ending:** the first termination with a visible N credit is the peak; the season recap is the ending with grazed days, feed credited, N returned and cash-crop yield. Remove the feeling that the companion is a checkbox: every graze should change something visible.

## Juice and feedback moments

- **Companion planted** (level 1): the field ribbon fills with the companion colour and the age counter starts; reduced motion: static ribbon; sound: none.
- **Herd grazing** (level 2): the forage bar falls while the reserve bar rises; reduced motion: final numbers; sound: a soft herd ambience, opt-in.
- **Termination credit** (level 3): the N credit line posts and the field nutrient card updates; reduced motion: static card; sound: one warm soil thump, opt-in.
- **Residual warning** (level 2): a calm amber card with the residual and the move action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player see kg of forage or days of feed - which is more intuitive for a student?
- Is the N credit best taught as a number, a soil colour, or a next-crop yield comparison?
- How do we make the rest period feel active rather than empty?
- Should a companion ever be worth terminating early, and how is that tradeoff shown?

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

## Core dependencies (out of scope)

- Companion competition, forage growth, grazing intake, N credit, residue and immobilization are engine models; the UI displays their outputs.
- Seed and feed costs, cover-crop profiles and nutrient recommendations are catalog/engine truth.
- Paddock rest, grazing limits, herd ticks and work orders are engine rules; the UI surfaces the state and the reason.
- If the engine cannot terminate a companion-only field, the UI shows the refusal with its reason rather than promising a credit it cannot pay.
