# Mycotoxin and PHI downgrade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/15-mycotoxin-phi-downgrade-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - PHI, wet holding, mycotoxin risk, sample-grade suspicion and a sale gate are all published and the residue lab is a real tool, but there is no PHI countdown on the field, harvest or calendar, no wet-bin risk card with a time component and two costed actions, no traceability document checklist, and no rejection or appeal letter; the compliance story stops at a red flag.

## What the prompt asks for

- The pre-harvest interval as a visible clock on the field, the harvest dialog and the calendar.
- Wet holding taught as a mold risk with a time component, not a vague warning.
- A visible path from a compromised lot to a real consequence: sample grade, residue failure, buyer rejection or a price penalty.
- Prevention levers: wait to harvest, aerate or dry, divert to feed, test before selling.
- Traceability as a checklist that matters at the buyer gate, with missing documents named.
- A recovery route: retest, clean, appeal, insurance claim or a different buyer.
- Guided Farm: a Compliance card in the Field drawer and harvest banner, a PHI countdown chip, a wet-bin risk card and rejection notices in the Inbox.
- Manual: the spray log, the harvest form's PHI warning, the residue test request, the traceability checklist and Records → Compliance.
- AI cockpit: a decision card showing the model check PHI, delay harvest or divert, and the buyer outcome in replay.
- A wait dialog with a field picker, the earliest harvest date, and a day stepper bounded to the remaining interval and defaulted to all of it.
- A residue test request with the lab, cost and lead time on each option; an appeal with evidence from a document picker.
- Screens: PHI clock, wet-holding risk card, compliance panel, residue result, traceability checklist, rejection letter, empty state.
- Feedback: the harvest window in the spray dialog, the consequence of harvesting anyway, buyer rules and penalties before selling, attributed downgrades, receipts for test, rejection and appeal.
- Progression, failure and recovery, consultant/lab workers and automation, accessibility, and the five lens sections.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| PHI clock on field, harvest or calendar | partial | partial | no | PHI days appear only in the spray label check (`crop-desk.tsx:1197-1199`; `pest-plan.ts:485-564`; `protocol.ts:2801-2823` at `phiDays` 2811); the field desk has no PHI and the harvest form is generic. |
| PHI warning before spraying | partial | partial | no | Label table and stage window (`pest-desk.tsx:1976`; `pest-desk.tsx:1851`); no harvest-window collision warning. |
| PHI warning before harvesting | no | no | no | The engine enforces it at harvest and stamps grade `sample` (`crop-completion-harvest.ts:866-887`, `crop-completion-harvest.ts:1462`), but no frontend dialog warns or offers Wait. |
| Wet-bin risk card with mold meter and two actions | partial | partial | no | Mycotoxin index gauge (`lot-quality.ts:313-322`), wet holding hours (`lot-quality.ts:157-171`), heating flags (`storage-desk.tsx:296-305`); no time-to-risk sentence and no side-by-side sell/divert. |
| Per-lot compliance checklist | partial | partial | no | Sale gate rows for PHI, traceability, moisture, sample grade, buyer test (`sale-estimate.ts:188-299`; `sale-gate-banner.tsx:35-98`); not a per-lot compliance panel. |
| Residue test request with cost, wait, result | partial | partial | no | `run_residue_test` action (`action-catalog.ts:904-909`; `food-safety-residue-lab.ts:48-140`); a generic form, and no result card with measured value against limit. |
| Traceability document checklist | no | no | no | Only a `traceable` boolean (`protocol.ts:1088`; `sale-estimate.ts:214-234`); no documents or where to file them. |
| Rejection letter with next steps | no | no | no | No rejection-letter surface; refusals come back as action outcome codes in the generic receipt (`action-dialog.tsx:883-1005`). |
| Recovery routes (retest, clean, appeal, insurance, alternate buyer) | partial | partial | no | Retest is possible by rerunning the tool; the crop-insurance claim path exists (`action-catalog.ts:1343-1361`) but is not wired to a buyer rejection, and there is no appeal or feed-diversion tool. |
| PHI chip on the field map | no | no | no | No PHI marker in the field desk or map. |
| Downgrade attributed on the ticket | partial | partial | no | `settlementPreview` labels damage/discount lines (`settlement-preview.ts:62-92`, `settlement-preview.ts:349-398`); the PHI cause is not carried to the ticket. |
| Receipts for test, rejection, appeal | partial | partial | no | The generic receipt keeps cents lines (`action-dialog.tsx:904-912`); no value-versus-limit receipt and no appeal surface. |
| Moldy-bin cost comparison | partial | partial | no | Storage guidance gives risks and a text action hint (`lot-quality.ts:785-831`); no costed dry/divert/discard comparison. |
| Empty state | no | no | no | No compliance empty state; the gate only appears inside a sale dialog. |

## Gaps

- The PHI is a catalog number, not a clock: the field card, harvest form and calendar never show `opens in 3 days` or the earliest harvest date (`protocol.ts:2811`; `field-desk.tsx` has no PHI read).
- The harvest dialog has no PHI consequence and no Wait option, although the engine already knows how to test `harvestAllowed` and compute `phiUntilDay` (`application-constraints.ts:305-321`, `application-constraints.ts:632-636`).
- The sale gate says `the pre-harvest interval is still running` but gives no days remaining, no product and no next step (`sale-estimate.ts:201-213`).
- Wet holding is a number, not a risk story: no time-to-mold sentence, no temperature, no two costed actions (`lot-quality.ts:157-171`; `storage-desk.tsx:296-305`).
- Mycotoxin is an index on a 0-100 display scale with no words and no link to sample grade (`lot-quality.ts:149-156`, `lot-quality.ts:313-322`).
- Traceability is one boolean; the sale gate cannot name a missing document, and there is no checklist or filing path (`sale-estimate.ts:214-234`).
- The residue lab is one action among hundreds in the tool index, with no risk preview before it and no structured result after it (`action-catalog.ts:904-909`).
- No rejection-letter surface and no recovery routes for a rejected load: crop-insurance claims exist for crop loss (`action-catalog.ts:1343-1361`) but an appeal or feed-diversion tool does not.
- No compliance empty state or per-lot compliance card; the information is scattered across the sale dialog, the storage passport and the sprayer card (`sprayer-hygiene-card.tsx:161-225`).
- PHI is only visible where a spray is being planned, not where the harvest decision happens (`crop-desk.tsx:1197-1199`).
- The AI trace shows the tool name and error code, never the PHI check or the buyer outcome (`decision-trace-panel.tsx:134-147`, `decision-trace-panel.tsx:277-285`).

## Proposed UX

- **One PHI chip** on the field card and the harvest form: `PHI · opens in 3 days (day 214)` with a product name on hover; it is text and a date, never a colour-only bar.
- **Harvest dialog PHI block** before the fields: days remaining, what harvesting anyway means (`grade S · violation recorded · expected fine`), and a `Wait` option whose stepper is bounded to the remaining days and defaults to all of them, with the earliest harvest date beside it.
- **Compliance section** in the existing lot drawer, not a new desk: a checklist with PHI clear, moisture safe, traceability complete and residue test current; each row is `pass`, `blocked`, `not published` or `stale`, with a one-line reason and a link to the fix.
- **Traceability checklist** as a nested list of required documents with status and a `File it` path for each; missing items are named individually, never `incomplete`.
- **Wet-bin card** on the storage desk: moisture, temperature, days held, a mold-risk word plus number plus meter, and exactly two actions side by side with costs (`Dry/aerate · $X` and `Sell/divert now · net $Y`).
- **Residue test** in the same drawer: lab picker with cost and lead time, a risk line before the test, then a receipt with measured value, limit, pass/fail, lab and date. A failure names the likely cause and offers retest, alternate buyer or feed diversion where the engine allows it.
- **Rejection letter** as one Inbox template: buyer, lot, reason, the four next steps, and the date; each step opens the relevant action.
- **PHI chip on the map** is a small tag, not a new layer.
- **Primary flow:** field card → PHI chip → harvest block → wait or harvest → lot compliance → wet-bin card → test → receipt → rejection letter (if any) → recovery.

## Data and server needs

- Project per-field PHI remaining and earliest harvest day (`phiUntilDay`, `application-constraints.ts:305-321`) into the field and harvest views, not just the label catalog.
- Project the applied spray (product, day, interval) behind a lot's PHI flag, so the chip and gate can name it.
- Publish traceability documents and their status from the engine's `traceabilityComplete` source instead of one boolean (`observe-views.ts:1347`).
- Project residue test results (measured value, limit, pass/fail, lab, day) on the lot and into the receipt.
- Publish the buyer's acceptance rule and the penalty on failure, so the sale dialog can show them before the rejection.
- Project mold risk with its time basis (mycotoxin index already computed at `observe-views.ts:1286-1297`), plus the spoilage/price consequence.
- Recovery tools (appeal, feed diversion, insurance claim) or explicit unavailable reasons.

## Accessibility

- The countdown is text plus a date (`opens in 3 days on day 214`), never a colour-coded bar alone.
- Mold risk is a word, a number and a meter; the accessible name carries all three.
- Document checklists are keyboard navigable with status as text, and each item's fix is reachable from the item.
- Rejection letters are prose with headings and an ordered next-action list, not a table of codes.
- Reduced motion disables the meter pulse; the numbers stay.
- Keyboard path: field → PHI → Wait/Test → Review → receipt; the checklist is reachable item by item and Escape returns focus to the compliance card.
- At 360 px the checklist and letter wrap with no horizontal overflow, checkboxes and next-step buttons are 44 px, and axe is clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has sprayed a field and knows a product has a label.
- **Likely misconception:** the PHI is a suggestion, or wet grain is fine if it is cool. The PHI clock must sit on the harvest dialog, and the wet-bin card must show mold risk with a time component.
- **First success:** see the PHI countdown, harvest after it clears, then run a residue test and read a pass with the limit shown.
- **Teaching order:** PHI in the spray lesson, harvest timing, wet-holding risk, the traceability checklist, then the test and the rejection or appeal path.
- **Safe practice:** the compliance panel is read-only, and waiting or aerating are reversible choices with a risk note.

## Usability risks

- **Harvesting inside the PHI window** - prevention: the harvest dialog states the remaining interval and the consequence; recovery: Wait keeps the field standing with the risk note.
- **Selling without traceability complete** - prevention: the checklist names each missing document and where to file it; recovery: the buyer gate lists what is missing before the sale.
- **Treating a failed test as the end** - prevention: the rejection letter lists retest, clean, appeal, alternate buyer and insurance; recovery: each route starts from the letter.
- **A disabled Sell with an invisible reason** - prevention: the buyer gate lists each missing item by name (`sale-gate-banner.tsx:57-90`); recovery: every item links to its fix and the test request sits in the same gate.
- **A missing date read as no restriction** - prevention: an unpublished interval or test date reads `not published`, never `clear`; recovery: the PHI clock says what is known and offers the consultant service.

## Emotional experience and pacing

- **Before:** caution - the sprayer was out last week.
- **During:** responsibility, with the clock and the checklist doing the worrying.
- **After:** either a clean pass or a fair path back from a failure.
- **Peak and ending:** the residue test result is the peak; the buyer's response on the settlement is the ending. Remove shame - a failure is attributed to a cause, not to the player.

## Juice and feedback moments

- **PHI countdown** (level 1): the chip counts days and shows a date; reduced motion: text only; sound: none.
- **Mold-risk meter** (level 1): the word, number and meter move as days held rise; reduced motion: text and number; sound: none.
- **Residue test result** (level 3, milestone only): pass or fail lands with the measured value and the limit; reduced motion: final result; sound: none - a failure is never celebratory.

## Open questions

- Do students plan spraying around harvest, or is the PHI only noticed at the combine?
- Is a wet-bin risk card enough to prompt aeration, or does it need the full cost comparison?
- Should an appeal ever succeed? A deterministic outcome may teach more than a random one.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The PHI clock is visible before spraying and before harvesting, as text and a date.
- [ ] A wet-held lot shows a mold-risk estimate and two concrete, costed next actions.
- [ ] A residue failure or grade downgrade changes the buyer's response and the settlement visibly.
- [ ] Traceability gaps are named individually with a fix for each.
- [ ] No raw tool name, JSON or lot id appears on the PHI clock, checklist or rejection letter; the product is named as the label reads.
- [ ] The wait control is bounded by the remaining interval and shows the earliest harvest date before commitment.
- [ ] A blocked sale names each missing document and links to the fix; no disabled control lacks a visible reason.
- [ ] The test result and the sale end in a receipt with value versus limit, penalty and next actions, not a toast.
- [ ] At 360 px the checklist and letter have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.

## Core dependencies (out of scope)

- The mold and mycotoxin risk model, and whether it changes grade or payment (`drying.ts:1238-1274`; `observe-views.ts:1286-1297`).
- PHI enforcement at harvest and the residue-test outcome model (`crop-completion-harvest.ts:866-887`; `food-safety-residue-lab.ts:48-140`).
- Whether traceability completeness gates buyer acceptance or is advisory (`observe-views.ts:1347`).
- Grade discount tables and buyer acceptance rules (`grade-discounts.ts:21-73`).
