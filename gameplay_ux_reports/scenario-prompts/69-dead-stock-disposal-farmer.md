# Dead-stock and disposal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/69-dead-stock-disposal-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported for disposal itself, partially supported at the edges. The engine still publishes a bounded `disposal` slice — `herdId`, `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` (`src/farmbench/engine/observe-views.ts:1589-1620`) — and the dashboard renders it as a raw `EngineSlice` titled "Disposal" under the Market desk (`src/_astro/src/components/game/market-desk.tsx:1339-1343`). The engine also refuses deadstock sales in plain language (`src/_astro/src/game/language.ts:40`) and shows that refusal in `OutcomeBanner` (`src/_astro/src/components/game/outcome-banner.tsx:46`). There is, however, no mortality tab, no disposal verb with a method comparison, no deadline clock, no compounding ledger, no inspection response flow and no disposal receipt. The only curated "Dispose or compost waste" action is `collect_waste` for manure (`src/_astro/src/game/action-catalog.ts:826-830`), not deadstock. A player who loses an animal has no guided path to dispose of it.

## What the prompt asks for

- **See every death:** species, head, severity, deadline clock and days since death in one card.
- **Choose a method honestly:** renderer, compost or burial with cost, availability and pathogen risk shown.
- **Beat the deadline:** dispose within a severity-scaled 24-72 hour window and avoid late fines.
- **Understand compounding:** fines, a cap, complaints and outbreak risk, and whether compounding is active in this ruleset.
- **Protect the herd:** disposal and hygiene feed disease introduction; deadstock must never reach a sale.
- **Pass inspection:** waste duties, sampling, notices, fines and a clear next action.
- **Deadline clock:** a ring or bar with remaining hours, source and warning bands at 24 and 6 hours.
- **Receipt:** a confirmed disposal stays in the dialog with seal, method, head, cost, clock cleared and fine avoided/posted.
- **Deal on one screen:** review shows cost, hours, risk, resource need and fine avoided; Back keeps the method.
- **Bounded head:** whole number 1 to undisposed head, default all, with cost and hours beside it.
- **Honest unavailable states:** an unpublished deadline reads "not published", never "0 h"; a hidden inspection result is not estimated.
- **Accessibility:** keyboard path, text-first countdown, units, 360 px stacked layout, 44 px targets, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mortality card with species/head/severity/hours/days | no | partial | partial | Disposal slice fields in `observe-views.ts:1589-1620`; raw `EngineSlice` at `market-desk.tsx:1339-1343` |
| Guided disposal verb with method choice | no | partial | no | `action-catalog.ts:826-830` is `collect_waste` (manure); no deadstock verb exists |
| Method comparison with cost and availability reasons | no | partial | no | `language.ts:498` explains a cold compost pile only after refusal; no rows exist |
| Burial method | no | no | no | No burial path is projected anywhere in the current tree |
| Deadline clock with warning bands | no | no | no | `deadlineHours` is published (`observe-views.ts:1609`) but no clock renders it |
| Compounding ledger with "active in this ruleset" | no | partial | no | `language.ts:549` has compounding copy; no ledger surface |
| Waste duties, notices and fines | partial | partial | no | Manure desk `WasteBoard` filters notices (`manure-desk.tsx:892`, `:1171`, `:1230`) |
| Inspection notice and response | partial | partial | no | Manure desk responds only when a tool is available (`manure-desk.tsx:974-1013`) |
| Deadstock cannot reach a sale | yes | yes | partial | `language.ts:40` `DEADSTOCK_NOT_SALEABLE`; `outcome-banner.tsx:46` |
| Bounded head stepper for disposal | no | no | no | `action-fields.ts:846-856` has generic `head`, no disposal-specific max |
| In-dialog disposal receipt | no | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043-1112`) exists but no disposal action reaches it |
| Season waste summary | no | no | no | `season-recap.ts:210-213` has only 'Herd value' and NAV rows |
| Honest "not published" for a missing deadline | partial | partial | no | Pattern exists in `dairy-plan.ts:434-441` and `herd-plan.ts:855-880`; not applied to disposal |
| Keyboard/360 px dialog foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom-sheet `:307-316` |

## Gaps

- **The only mortality readout is a raw engine slice.** `market-desk.tsx:1339-1343` prints `sales?.disposal` via `EngineSlice`; a player in the Animals tab never sees it, and the keys are engine names, not player labels.
- **No guided disposal action.** The curated catalog's `dispose` verb is `collect_waste` (`action-catalog.ts:826-830`). Deadstock disposal is only reachable through the all-tools index as a `manage_livestock`/`husbandry_task` action with no method hints.
- **The clock is a number, not a clock.** `deadlineHours` (`observe-views.ts:1609`) is never compared to `daysSinceDeath` (`:1611-1614`); no warning band, text countdown or accessible name exists.
- **Compounding is invisible.** `language.ts:549` has the plain sentence "Disposal is compounding: the longer it waits, the more it costs", but no ledger shows the would-be charge, the cap or an "active in this ruleset" label.
- **Method availability reasons appear only after failure.** `language.ts:498` ("compost pile is too cold") is a post-refusal message; there is no pre-commit row naming the missing bedding or site.
- **Burial is absent from the player surface.** No burial method or site state is projected; the prompt asks it to be shown as "not available in this ruleset" rather than silently omitted.
- **No disposal receipt.** `ReceiptStage` (`action-dialog.tsx:1043-1112`) is generic and would show tool calls, not the method, clock cleared or fine avoided that the prompt requires.
- **Pathogen and herd risk are not beside the money.** The outbreak drivers are engine-owned and never appear on a desk.
- **Waste duties live on another desk.** `manure-desk.tsx:1171-1230` counts open waste duties, but there is no link from a death to a disposal clock and inspection readiness.
- **No season summary or empty state.** `season-recap.ts:210-213` reports herd value; nothing teaches a new player that deaths will appear with a clock.

## Proposed UX

Reuse the Office dialog shell (`office-dialog.tsx:264-293`), the action dialog/receipt (`action-dialog.tsx:1043-1112`), the Manure desk's waste board (`manure-desk.tsx:859-1013`) and `OutcomeBanner` (`outcome-banner.tsx:469`); add no new desk.

- **Mortality tab on the Animals desk:** a third herd tab (alongside the existing tabs from `herdTabsFor`, `animals-desk.tsx:1933-1934`) with a deadstock card per herd: species, head, severity word, hours remaining as text first, days since death, method availability and one enabling verb. Source from the `disposal` slice (`observe-views.ts:1589-1620`), typed instead of `unknown` (`protocol.ts:1520-1522`).
- **Deadstock strip:** always visible when a death is undisposed; a thin warning band under 24 h and a stronger one under 6 h, with a text equivalent and no colour-only meaning.
- **Disposal sheet:** method rows Renderer / Compost / Burial, each with cost, pathogen-risk word, what it needs (pickup slot, bedding, registered site) and a disabled reason on its face. Burial shows "not available in this ruleset" rather than being hidden. A head stepper (1 to undisposed head, default all) shows $/head and hours remaining beside it.
- **Deadline clock:** a text countdown plus a thin bar, the deadline source ("72 h for a severe death"), and the fine avoided as a labelled estimate; reduced motion shows only the text.
- **Compounding ledger:** each late day with its fine, cap, a plain driver sentence and a badge "active in this ruleset" or "not active here"; link to the ruleset explanation.
- **Waste panel:** link the Manure desk duties, notices and fines into a deadstock summary with the next inspection date and missing duty rows.
- **Receipt:** seal, method, head, total cost, clock cleared, fine avoided or posted, and the record reference in plain words; dismissed by the player, never a toast.
- **Empty state:** "No mortality recorded. Deaths appear here with their disposal clock as soon as they are logged."
- **Primary flow:** mortality card -> method -> head -> review -> confirm -> receipt -> waste panel if a fine posts.

## Data and server needs

- Type the `disposal`/`culls`/`auctions` slices in `src/_elysia/app/src/protocol.ts:1520-1522` instead of `unknown`: add severity, deadline hours, days since death, disposed state, per-method cost and availability, bedding age and compounding preview.
- Surface the disposal clock and compounding preview from the engine (`src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/animal-care.ts`) in the herd observation rather than only inside the tool response.
- Curate a deadstock `husbandry_task` disposal verb with `method` and `head`, and add field hints for `husbandry_task` in `action-fields.ts` (today only generic `head` at `:846-856` is defined).
- Extend `PreviewResult.details` with method, head, cost, hours remaining, fine avoided/posted and clock state. The server flattener `preview-details.ts:4-8` caps at 40 keys/4 depth/200-character strings and strips `seed`, so disposal detail must stay compact.
- Project the inspection outcome (sampled, missed, standing hit) and next collection day from `src/farmbench/engine/waste-system.ts`.
- Keep deadlines, severity, fines, compounding and outbreak seeding engine-owned; the UI must not estimate a pathogen roll or a hidden inspection result.
- Redaction: disposal records are farm-operator data; premises/counterparty IDs may appear in movement-linked views but should be name-first, and no seed/model/operator token may enter a preview.

## Accessibility

- Keyboard path: Office dialog -> Animals desk -> Mortality tab -> deadstock card -> disposal sheet -> method -> head -> review -> confirm; the action dialog traps focus (`action-dialog.tsx:166`) and handles dirty Escape (`:262-271`).
- Countdown is text first, never a ring alone; severity, deadline and method state carry an icon and a word.
- Units always: head, hours, days, $ and $/head, tabular figures.
- Reduced motion removes the ring animation while hours stay visible; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy: renderer, compost and compounding explained plainly on first use.
- At 360 px the method comparison stacks to one column with 44 px rows and a sticky confirm bar, no horizontal overflow.
- Axe serious/critical clean; the clock's accessible name states the remaining hours, not the ring geometry.

## Player mental model and learnability

- **Prerequisites:** animals die, carcasses can carry disease and rules govern disposal.
- **Likely misconception:** "A carcass can wait, and any method is fine anywhere." The clock, method availability and pathogen-risk words correct both.
- **First success:** clearing a deadline with hours to spare and watching the fine line stay at zero.
- **Teaching order:** see the clock -> choose a method -> clear it -> read compounding -> protect the herd -> pass inspection.
- **Safe practice:** practice herd with a single death; method is previewed; a late disposal is a cost, not a permanent loss.

## Usability risks

- **Deadline missed silently** - prevention: the card sits in the daily Animals view with warning bands; recovery: the fine and fastest method are one click away.
- **Compounding gate invisible** - prevention: the ledger says "active in this ruleset" or "not active here"; recovery: the ruleset explanation is linked.
- **Method looks available but needs a resource** - prevention: method row shows bedding/site state before the sheet opens; recovery: link to the missing resource.
- **Fine read as the only cost** - prevention: pathogen risk and herd health sit beside the money; recovery: the outbreak card explains the consequence.
- **Unavailable method disabled with no reason** - prevention: compost and burial rows name the missing pile or site on the row itself; recovery: the row links to the bedding task or site explanation.
- **Missing deadline reads as zero hours** - prevention: no published deadline shows "deadline not published", never "0 h", following the pattern in `dairy-plan.ts:434-441`; recovery: the waste panel explains the ruleset and next collection.
- **Trust risk: raw engine keys in the only readout** - prevention: replace `EngineSlice` at `market-desk.tsx:1339-1343` with named labels; recovery: an inspectable raw expander keeps the underlying record for the curious.

## Emotional experience and pacing

- **Before:** solemn attention - the least glamorous job on the farm.
- **During:** quiet urgency - choose well, act fast; decision surface at juice level 1 (`juice.ts:11-15`).
- **After:** relief when the clock clears; resolve when a fine posts.
- **Peak and ending:** the peak is an outbreak avoided because disposal was prompt; the ending is the season waste report. Remove shame: the game informs and helps, never scolds a player for a death.

## Juice and feedback moments

- **Clock cleared** (level 2): the countdown settles to "disposed" and the fine line stays at zero; reduced motion: static state; sound: one low clean tone, opt-in.
- **Late fine posts** (level 2): the ledger line lands with its day and cause; reduced motion: static line; sound: a dull thud, opt-in.
- **Outbreak risk falls** (level 1): the herd risk chip eases after disposal and hygiene; reduced motion: static chip; sound: none.
- **Inspection passes** (level 3, earned): the notice settles on a clean result with evidence rows; reduced motion: final notice; sound: a quiet stamp, opt-in.

## Open questions

- Should the player ever see the pathogen roll, or only the risk word?
- Is composting a meaningful choice, or always the cheap-but-fiddly option?
- How much of the waste-regulation text belongs in the game at all?

## Acceptance criteria

- [ ] A student can find and dispose of a death without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] Every death shows severity, deadline hours and days since death.
- [ ] Each method shows cost, availability and required resource.
- [ ] One disposal clears the clock and a second attempt is refused without a double charge.
- [ ] The compounding ledger states whether it is active in this ruleset and shows each fine.
- [ ] A dead animal cannot reach any sale outlet (`language.ts:40`, `outcome-banner.tsx:46`).
- [ ] An inspection shows its finding, fine and response action.
- [ ] An unpublished pathogen outcome or hidden inspection result shows an honest unavailable state.
- [ ] No raw tool name, JSON or disposal code appears on the sheet; the method is a labelled row.
- [ ] Head is a bounded whole number with unit and default; cost and hours update beside it.
- [ ] An unavailable method is disabled with its visible reason; an unpublished deadline reads "not published", never 0 hours.
- [ ] The review shows cost, hours, pathogen risk and resource need before confirm and ends in an in-dialog receipt.
- [ ] At 360 px the comparison has no horizontal overflow, axe is serious/critical clean, and Escape returns focus to the deadstock card.

## Core dependencies (out of scope)

- Deadstock deadlines, severity, late fines, compounding charges and caps are engine rules (`src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/animal-care.ts`); the UI displays their results.
- Disposal methods, pathogen introduction and disease progression are engine models; burial is not implemented and must be labelled unavailable rather than invented.
- Waste duties, inspection sampling and notice fines are engine authority (`src/farmbench/engine/waste-system.ts`).
- When the engine publishes no compounding state or inspection preview, the UI says so plainly instead of estimating one. No engine, scoring or catalog change is proposed.
