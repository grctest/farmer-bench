# Custom baling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-05-custom-baling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine has real hay curing, moisture and bale-quality math plus a `manage_forage` tool and stored forage lots, and a `baling` crew can be booked, but the dashboard has no swath panel, no baling quote, no bale-quality report and no visible link between a booked crew and usable feed.

## What the prompt asks for

- A cut field shows a swath, moisture reading and curing progress; the field card carries a "Hay ready to bale?" state with a moisture badge.
- The baling crew appears on the Contractor Board with a promise that curing stays with the farmer, a price range and capacity.
- The quote strip compares 8 weeks with rate, booked share, crew-days and weather; a peak week is expensive because many farms are baling, never because the player paid more.
- The wizard books field and week, previews rate, total, crew-days, moisture risk and the cancellation penalty, and warns plainly that the crew bales what is there.
- Delay is a first-class choice: waiting warns about rain and over-curing.
- A bale-quality report shows bales stored, average moisture, grade, estimated herd value and what moved the grade.
- Stored bales appear in Holdings with quality and location, and a cancelled hire leaves no phantom bales.
- Rain during curing flips the field to "Rain-damaged swath" with re-curing or bale-anyway choices and an honest value estimate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Swath and curing on the field card | no | no | no | The field card summarises crop, stage and acres only (`selected-entity.tsx:13-27`); curing data lives in the engine (`forage.ts` curing/quality math) and is exposed only by `manage_forage action:status` (`registry-work-order-forage.ts:261-330`). |
| Baling crew on the board | partial | partial | partial | The row exists (`contractor-desk.tsx:44`), but Book is disabled because the shared hire action is claimed by the first service match (`contractor-desk.tsx:246-259`); `baling` is valid for `hire_contractor` (`hire-contractor.ts:222-232`). |
| Baling quote strip | no | partial | no | The desk projection has no baling quote (`observation.ts:572-575`, `protocol.ts:914-919`); only the raw `get_contractor_market` result carries it (`machinery.ts:1957-1987`). |
| Peak-week scarcity explained | no | no | no | The quote table shows rate and capacity for four services only (`crew-plan.ts:8-13`); `PEAK_WEEK.baling = 24` (`contractor-capacity.ts:73-83`) is never surfaced. |
| Booking wizard with moisture risk | partial | partial | no | The wizard offers only quoted services (`contractor-booking-wizard.tsx:37-40`) and its preview has cost and capacity but no moisture risk or rain forecast (`:106-134`). |
| "Crew bales what's there" warning | no | no | no | No copy anywhere distinguishes the crew's work from hay quality; the tool description says baling is recorded-only (`hire-contractor.ts:60-64`). |
| Bale work order (mow/rake/bale) | partial | partial | partial | `manage_forage` schedules the real operation (`registry-work-order-forage.ts:38-50`, `52-200`) but appears only as a specialist action in the tool index (`action-catalog.ts:1250-1263`). |
| Bale-quality report | no | no | partial | Forage lots show moisture, quality and heating risk in the Equipment desk (`equipment-desk.tsx:1488-1520`; `ForageLotView` at `protocol.ts:1138-1146`), but there is no report tied to a booking or a grade word. |
| Feed link from bales | partial | partial | no | Forage lots are listed with value in Equipment (`equipment-desk.tsx:1488-1520`); there is no herd feed-gap or ration link in the same view. |
| Rain-damaged swath choices | no | no | no | Weather is visible only as a forecast line (`farm-summary.tsx:83-89`); no field state flips to rain-damaged and no re-cure/bale-anyway choice exists. |
| Cancellation preview and no phantom bales | partial | partial | no | Penalty is projected (`protocol.ts:908`) but unrendered; cancel is the raw tool (`machinery.ts:1992-2055`); bales only exist after a real forage work order, so the engine cannot leave phantom bales - the UI never says so. |
| Wet-swath warning with the moisture value | no | no | no | The wizard has no moisture row (`contractor-plan.ts:55-68`); the safe band text exists only in the raw `manage_forage status` payload (`registry-work-order-forage.ts:280-320`). |

Legend: yes = a dedicated, reachable surface; partial = only through a generic form, raw tool result or text line; no = absent.

## Gaps

- `contractor-booking-wizard.tsx:16-21`: the service list is hard-coded to combine, spraying, tillage and drilling - baling is not even a disabled option, so the guided path silently omits it.
- `contractor-desk.tsx:246-259`: the baling row has no bookable action, and the shared hire form never prefills `service: baling`.
- `registry-work-order-forage.ts:261-330`: the richest curing readout (moisture, quality, rain hits, target band, cure advice, cut window) exists but has no visual home; a player must know the tool and parse its result.
- `equipment-desk.tsx:1488-1520`: bale lots show a quality percentage without a grade word, origin field, storage location or "what moved it" explanation.
- `farm-summary.tsx:83-89`: weather is one line for today; the swath panel's rain-risk ribbon over the drying window is missing.
- `contractor-plan.ts:48-69`: the estimate is pure acres x rate; it cannot show a moisture-risk line because the wizard never reads the swath.
- `suggestions.ts:97-341`: nothing suggests "hay ready in 2 days, peak week filling" or "rain coming, bale now or re-cure".
- `onboarding.ts:6-23` and `glossary.ts`: no hay, silage, bale or curing term is taught; the glossary's only forage mention is inside the TMR entry (`glossary.ts:200-205`).

## Proposed UX

- **Swath panel on the field card.** A slim field strip with windrow rows, a moisture dial (number + safe-band label), a curing bar with "2 more dry days", a rain-risk ribbon over that window, and a two-column "Bale now" / "Wait" comparison with an honest value range for each. A "Rain-damaged" state replaces it with "Re-cure (2 dry days)" and "Bale anyway - estimated feed value $X".
- **Baling board card.** "Custom baling - bales your cut hay, curing stays with you", the $14-$35/acre range, the next available week and a crew-day pill. Its drawer carries the quote strip with a weather glyph per week, and a plain line: "The crew bales what's there. If the swath is wet, the bales will be wet."
- **Booking wizard.** Field (prefilled with cut fields, annotated "swath 24% - curing"), Week (quote strip, crew-days, rain risk), Review (acres, crew-days, rate, total, moisture band, "curing risk: yours" and the 25% penalty). The offer is optional and never adds crew-days.
- **Bale-quality report.** After the bale work order completes: bales stored, average moisture, grade as a word (good / feed / mouldy), estimated herd value as a labelled range, and one sentence naming what moved the grade ("rained 9 mm while curing, moisture 12% -> 31%").
- **Feed hand-off.** The report links to the bale lots in Equipment and to the herd's feed gap, so the player sees where the bales went and what they are worth.
- **Delay as a verb.** "Delay baling" keeps the swath and shows the over-curing and rain warnings; the field card keeps the decision visible until it is made.
- **Contract card.** "Crew booked Week 24 - 3 crew-days - $X. Bales: none yet. Curing risk: yours." with a cancel action that previews the penalty and standing.

## Data and server needs

- Project the forage windrow state into `TurnContext`: field id, crop, moisture %, quality %, rain hits, status (curing / ready / baled), safe band, target moisture and cure advice - the exact values `manage_forage status` already returns (`registry-work-order-forage.ts:261-330`).
- Add `baling` to `ContractorDeskView.quotes` or a shared contractor-market projection (`protocol.ts:914-919`; `machinery.ts:459-509`).
- Include the weather forecast band for the drying window as a labelled estimate, not a point promise; the context already carries daily weather (`farm-summary.tsx:83-89`).
- The bale report needs the settled lot fields already in `ForageLotView` (`protocol.ts:1138-1146`) plus a grade word and the cause line from the engine, rather than a UI-invented grade.
- Keep the quote and moisture risk labelled estimate; only the locked cost and the lot's settled moisture/quality are settled values.

## Accessibility

- Moisture and grade are a label plus number plus band word, never colour alone; the dial has a text alternative.
- The quote strip is a keyboard table with per-week text summaries; weather glyphs have labels.
- Confirmation announces total and penalty through a live region.
- Money is dollars with cents, bale counts and acres integers, moisture a percentage with a unit.
- Reduced motion removes drifting clouds and shimmer; the curing bar stays readable as text.
- The bale report is reachable from both the journal and the Equipment lot, so nobody has to hunt.

## Player mental model and learnability

- **Prerequisites:** the student has cut hay (a swath exists) and knows stored bales feed the herd; `Seedbed` and `Moisture` are glossary terms (`glossary.ts:21-24`, `86-91`).
- **Likely misconception:** "paying the crew guarantees good hay." The crew bales what is there; moisture and weather decide the grade, and the wizard must say so before booking.
- **First success:** bale one field inside the safe moisture band and find the bales in Equipment with a quality grade and a value.
- **Teaching order:** curing and moisture, rain risk, the crew quote, then reading the bale report.
- **Safe practice:** the "Bale now vs Wait" comparison lets a student weigh a wet swath before committing, and the wizard previews the penalty.

## Usability risks

- **Booking on a wet swath** - prevention: the wizard shows the moisture value and band ("28% - above the 14-20% safe band; bales may spoil"); recovery: the choice is explicit - wait, book anyway or cancel - and the report later explains the grade.
- **Assuming rain-damaged hay is ruined** - prevention: the field card offers re-curing or baling anyway with value estimates; recovery: the honest range keeps the decision in the player's hands.
- **Raising the offer to conjure crew-days** - prevention: the strip says popular weeks are expensive, not more available; recovery: the capacity column shows remaining crew-days.
- **Trust risk: expecting a cancelled hire to leave bales** - prevention: the cancel dialog states the penalty and that no bales exist yet; recovery: the contract card and Equipment lots agree after cancellation.

## Emotional experience and pacing

- **Before:** weather-watch tension - the hay is down and the sky is deciding.
- **During:** a real gamble made legible by the moisture dial, curing bar and rain ribbon, not a blind wait.
- **After:** satisfaction with good bales, or an honest explanation when the grade drops.
- **Peak and ending:** the bale-quality report is the peak; the feed lot in Equipment with its value is the ending. Remove any false comfort that a paid crew equals perfect feed.

## Juice and feedback moments

- **Curing bar advances** (Guided Farm 2 / Manual 1 / AI 0): the moisture dial and "dry days remaining" update; reduced motion: static bar; sound: none.
- **Booking confirmed** (Guided Farm 2 / Manual 1 / AI 0): the contract card shows the week and the "curing risk: yours" reminder; reduced motion: static card; sound: calendar stamp, opt-in.
- **Bale report** (Guided Farm 3 at the first successful baling / Manual 1 / AI 0): the bale count counts up and the grade stamp settles with the value range; reduced motion: final values with a highlight; sound: twine snap, opt-in.
- **Rain during curing** (Guided Farm 2 / Manual 1 / AI 0): the field card flips to rain-damaged in amber, not alarm red; reduced motion: instant flip; sound: none.

## Open questions

- Does the moisture band mean anything to a student before they have seen a spoiled bale, or only after?
- Should the wizard block a clearly wet swath or always allow the mistake with a warning?
- Is the feed-value estimate in the bale report trustworthy enough to show as a number, or should it stay a range?

## Acceptance criteria

- [ ] A student can bale a cut field and find the stored bales without reading a tool name.
- [ ] The booking preview states that curing and hay quality remain the farmer's risk.
- [ ] A wet-swath booking produces an explained quality outcome, never perfect feed for free.
- [ ] The result appears in the journal, the bale report and Equipment, and can be inspected.
- [ ] A full week offers the next available week instead of a dead end.
- [ ] Cancelling previews penalty and standing, then leaves no phantom bales or charge.
- [ ] The crew quote cannot be raised to manufacture crew-days.
- [ ] Rain during curing offers re-curing or baling anyway with an honest value estimate.

## Core dependencies (out of scope)

- Hay-curing, moisture and spoilage math, and whether a baling hire produces real feed inventory, are engine-owned (`forage.ts`); the UX can only promise that whatever happens is shown honestly.
- Detailed hay-quality grading and its effect on livestock performance need core forage work; this prompt asks for a readable report, not a new nutrition model.
- Weather forecast precision is a simulation dependency; the UI must show uncertainty rather than pretend to certainty.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `contractor-booking-wizard.tsx:16-21`: the service list is hard-coded to combine, spraying, tillage and drilling - baling is not even a disabled option, so the guided path silently omits it. - still open
  - `contractor-desk.tsx:246-259`: the baling row has no bookable action, and the shared hire form never prefills `service: baling`. - still open
  - `registry-work-order-forage.ts:261-330`: the richest curing readout (moisture, quality, rain hits, target band, cure advice, cut window) exists but has no visual home; a player must know the tool and parse its result. - still open
  - `equipment-desk.tsx:1488-1520`: bale lots show a quality percentage without a grade word, origin field, storage location or "what moved it" explanation. - still open
  - `farm-summary.tsx:83-89`: weather is one line for today; the swath panel's rain-risk ribbon over the drying window is missing. - still open
  - `contractor-plan.ts:48-69`: the estimate is pure acres x rate; it cannot show a moisture-risk line because the wizard never reads the swath. - still open
  - `suggestions.ts:97-341`: nothing suggests "hay ready in 2 days, peak week filling" or "rain coming, bale now or re-cure". - still open
  - `onboarding.ts:6-23` and `glossary.ts`: no hay, silage, bale or curing term is taught; the glossary's only forage mention is inside the TMR entry (`glossary.ts:200-205`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
