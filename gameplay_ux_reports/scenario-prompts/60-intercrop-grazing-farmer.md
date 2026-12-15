# Intercrop grazing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/60-intercrop-grazing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a companion cover ribbon names each companion field and links its raw actions, and the pasture board already teaches rest, residual and parasite load for paddocks, but there is no companion state card, no grazing preview, no N-credit estimate or termination eligibility, no herd-reserve attribution and no cash-crop interplay.

## What the prompt asks for

- A Fields card and a Companion Layer panel with a field ribbon: companion identity, age, standing forage, rest days, residual, parasite load and a readiness badge.
- A companion card with planted date, grazing history, minimum age and the N-credit estimate with its basis.
- A grazing dialog: herd, days 1-30, expected intake, residual before and after, labour cost, rest days owed, herd reserve after, and a paddock-rest warning.
- Deliberate planting: one companion per field, chosen from clover, vetch or cereal rye, with seed cost and initial forage shown before Confirm.
- Termination for payoff: minimum age, N credit, residue and forage removed, with the exact refusal reason and eligibility date when it is not available.
- Herd reserves: feed days, reserve value, condition and mortality risk, with the grazed-feed contribution marked separately from purchased feed.
- Cash-crop interplay: the competition window, the intercrop factor, and after termination the N available versus cereal-rye immobilization.
- An honest comparison of a grazed companion against a standard cover crop, since the credits may not compose the same way.
- A receipt in the dialog after graze or termination, with "rest this paddock" as the next step.
- Keyboard path, non-colour readiness, units (kg forage, days, cm residual, kg N/ha, head, AU/ha), chart text summaries, reduced motion, 8th-grade copy and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field ribbon with companion, age, forage, rest, residual, parasite, readiness | partial | partial | no | `CompanionRibbon` shows `fieldId · companionId` only and one sentence about the N credit (`field-desk.tsx:439-508`, rendered at `1420-1425`). |
| Companion card with history, minimum age, N-credit estimate and basis | no | partial | no | Raw `get_intercrop_status` exists in the Manual registry (`src/farmbench/tools/registry/intercropping.ts:135-137`); nothing on the dashboard surfaces it as a card. |
| Grazing dialog with bounded days and residual before/after | no | partial | no | `graze_cover_crop` exists as a raw tool (`intercropping.ts:49-51`); the ribbon only opens the generic action dialog (`field-desk.tsx:491-504`). |
| Plant one companion per field with seed cost and initial forage | partial | yes | no | `plant_intercrop` in Manual (`intercropping.ts:26-28`); no guided preview or one-companion-per-field explanation. |
| Termination preview: N credit, residue, forage removed, refusal reason | no | partial | no | `terminate_intercrop` is a raw tool (`intercropping.ts:89-91`); no preview card and no eligibility date. |
| Herd reserves with grazed feed separated from purchased feed | partial | partial | no | Reserve meters per herd (`herd-plan.ts:497`, `animals-desk.tsx:1942`); pasture reserves (`animals-desk.tsx:2462-2495`). No companion contribution is marked. |
| Cash-crop interplay: competition, intercrop factor, N vs immobilization | no | no | no | Nothing in the dashboard reads these; the ribbon states only that the credit settles at termination or grazing (`field-desk.tsx:488-490`). |
| Compare grazed companion with a standard cover crop | partial | partial | no | Cover-mix biomass, service credit and termination window (`field-pass-planner.tsx:173-199`); no side-by-side with the companion path. |
| Receipt with kg credited, manure N, cost and next step | partial | partial | no | Generic receipt stage (`action-dialog.tsx:883-980`); no companion-specific lines. |
| Rest and paddock discipline | partial | partial | no | Rotation board with rest, residual and parasites for pasture paddocks (`animals-desk.tsx:2250-2455`, `protocol.ts:1783-1804`); companions are not paddocks, so the lesson does not transfer visibly. |
| Empty state, suggestions, glossary | no | no | no | No companion suggestion in `suggestions.ts`, no companion glossary term, and no empty state; a field without a companion simply shows no ribbon (`field-desk.tsx:465-466`). |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The ribbon is identity-only: no age, forage, rest, residual, parasite load or readiness badge, so it cannot answer "can I graze or terminate?" (`field-desk.tsx:482-490`).
- The companion actions are generic tools filtered by name (`field-desk.tsx:467-478`); there is no grazing dialog that bounds days by forage floor and herd intake.
- No N-credit estimate with a basis, and no statement that the credit is an estimate until termination.
- No termination eligibility: no minimum age, no eligibility date, and no exact refusal reason on a disabled control.
- Herd reserves are shown per herd, but the grazed-feed contribution is not separated from purchased feed, so a reserve jump has no explanation.
- The cash-crop side is absent: competition window, intercrop factor and post-termination N versus immobilization are never displayed.
- The cover-mix credit card is the closest comparison, but it never says which path consumed the credit.
- No glossary term for companion, residual, N credit, immobilization, AU/ha or parasite load, and no suggestion card teaches the plant -> graze -> rest -> terminate arc.
- An unmeasured forage value has no "not measured" state because forage is not shown at all.

## Proposed UX

- **Companion Layer** section on the Field desk under the field selector, with a ribbon row per companion field and one Companion card for the selected field.
- **Ribbon row:** companion icon and name, age in days, standing forage in kg/ha, rest days, residual in cm, parasite band, and a readiness badge (graze, rest, terminate-ready, terminated) with a word and icon.
- **Companion card:** planted date, grazing history in compact lines, minimum age for termination with the eligibility date, and the N-credit estimate with its basis and an "estimate until termination" label.
- **Grazing dialog:** herd picker filtered to ruminants with a reason on each excluded herd, days as a whole-number stepper bounded by the forage floor and herd intake, expected intake, residual before and after, labour cost, rest days owed and herd reserve after. A paddock-rest warning appears before Confirm.
- **Termination preview:** N credit, residue, forage removed, and either a Confirm or the exact refusal reason with the next action (view eligibility date, plant first, terminate the active companion).
- **Herd reserves card:** feed days, reserve value, condition and mortality risk, with a grazed-feed line separated from purchased feed and a history entry.
- **Cash-crop interplay card:** competition window, intercrop factor, and after termination the N available versus cereal-rye immobilization, with one line naming which path consumed the credit.
- **Plan queue arc:** plant -> graze -> rest -> terminate per field, showing what each step waits on.
- **Empty state:** "No companion crop. Plant clover, vetch or cereal rye under a cash crop to feed the herd and the soil."
- **Primary flow:** plant a companion -> ribbon shows forage -> open graze -> preview residual and rest -> Confirm -> reserve rises -> rest -> terminate when eligible -> N credit posts once.

## Data and server needs

- An intercrop status projection per field: companion id, age, forage, rest, residual, parasite load, minimum age, eligibility date, N-credit estimate and its basis.
- Competition window, intercrop factor, and post-termination N versus immobilization lines for the cash crop.
- Herd reserve split into grazed and purchased contributions, with the grazing entry in reserve history.
- Graze preview values: expected intake, residual before/after, labour, rest days consumed, reserve after.
- Termination refusal codes mapped to plain language and a next action.
- Credit-path attribution so the companion and the standard cover path cannot both claim the same N.

## Accessibility

- Full keyboard path: map -> Field desk -> companion ribbon -> dialog -> Confirm; focus trapped and restored (`action-dialog.tsx:137`, `216-235`).
- No colour-only readiness: grazed, resting, ready and terminated each carry an icon and a word.
- Units everywhere: kg forage, days, cm residual, kg N/ha, head, AU/ha.
- Forage and rest charts have text summaries and table toggles.
- Reduced motion removes field and herd animations; the numbers are final.
- 8th-grade copy; companion, residual, N credit, immobilization, AU/ha and parasite load are explained on first use.
- At 360 px the grazing dialog stacks herd, days and residual as full-width rows with no horizontal scroll, and the day stepper meets 44 px.
- Axe serious/critical clean on the companion panel and the grazing dialog; readiness badges read "ready - residual 9 cm", matching the visible badge.

## Player mental model and learnability

- **Prerequisites:** plants grow and animals eat them; grazing removes forage but returns manure; a rested paddock regrows; legumes can add nitrogen.
- **Likely misconception:** grazing a companion is free feed, and any cover-crop credit is the same. The graze preview must show the residual and rest cost, and the termination card must show the actual credit path for this companion.
- **First success:** planting a companion and watching the forage appear on the ribbon.
- **Teaching order:** plant -> read forage -> graze within limits -> rest -> terminate -> read the credit.
- **Safe practice:** practice mode with a forgiving field; grazing can be previewed, and termination is one-time and previewed.

## Usability risks

- **A graze is assumed free** - prevention: the dialog shows labour cost, residual after and the rest days it will cost; recovery: field history shows the regrowth lag.
- **The N credit is assumed paid at planting** - prevention: the credit is labelled estimate until termination and shown on the termination card; recovery: the soil nutrient panel after termination.
- **The companion credit is assumed to stack with a standard cover crop** - prevention: the interplay card shows which path consumed the credit; recovery: the field nutrient ledger lists one line, not two.
- **Trust risk - the herd reserve jumps without explanation** - prevention: the reserve card separates grazed feed from purchased feed; recovery: reserve history shows the grazing entry.
- **A disabled Terminate with no visible reason** - prevention: the exact reason (minimum age not reached, no companion, already terminated) is written on the control with the eligibility date; recovery: the card offers the next action.
- **A missing forage count read as zero** - prevention: when the engine has not measured forage, the ribbon says "forage not measured" with the last reading's date; recovery: the next field read updates it.

## Emotional experience and pacing

- **Before:** curiosity - a field with two layers is a small puzzle.
- **During:** the pleasure of watching animals do useful work, tempered by rest and residual discipline.
- **After:** satisfaction when the termination credit lands; a lesson when overgrazing sets the field back.
- **Peak and ending:** the first termination with a visible N credit is the peak; the season recap is the ending, showing grazed days, feed credited, N returned and cash-crop yield. Remove the feeling that the companion is a checkbox: every graze should change something visible.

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
- [ ] The result is visible in the journal/inbox and is inspectable.
- [ ] Only one companion is active per field, and a second plant is refused with a reason.
- [ ] Grazing requires an existing ruminant herd and shows residual, rest and labour before Confirm.
- [ ] A paddock below its rest requirement warns before grazing.
- [ ] The N credit and residue are estimated before termination and settled after it.
- [ ] The field shows which path consumed the N credit - companion or standard cover.
- [ ] Herd reserve changes from grazing are separated from purchased feed.
- [ ] Termination is one-time and year-boundary safe.
- [ ] An unavailable termination states its reason and next action.
- [ ] Grazing days are a bounded whole-number stepper (1-30) with the forage floor and rest shown next to it; the herd is a picker of ruminants with a reason on each excluded herd.
- [ ] The grazing dialog keeps its receipt - days, kg credited, N returned, cost - until dismissed.
- [ ] An unmeasured forage value shows "not measured", never zero.
- [ ] At 360 px the grazing dialog has no horizontal overflow and the day stepper is a 44 px target.
- [ ] Axe reports no serious or critical violation on the companion panel or the grazing dialog.

## Core dependencies (out of scope)

- Companion competition, forage growth, grazing intake, N credit, residue and immobilization are engine models; the UI displays their outputs.
- Seed and feed costs, cover-crop profiles and nutrient recommendations are catalog/engine truth.
- Paddock rest, grazing limits, herd ticks and work orders are engine rules; the UI surfaces the state and the reason.
- If the engine cannot terminate a companion-only field, the UI shows the refusal with its reason rather than promising a credit it cannot pay.
