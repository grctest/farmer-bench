# Beef cow-calf herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-03-beef-cow-calf.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page has breeding, grazing and health tabs with calving dates and a sale gate, but there is no calving watch, no colostrum timer card, no sire choice, and no cull or wean recommendation.

## What the prompt asks for

- Breeding as a real decision: sire choice, cow age and body condition, heat, and the calving date it implies.
- Calving as the emotional centerpiece: a calving watch, a colostrum timer and a dystocia prompt that matters.
- The herd rhythm: pasture rotation, hay and mineral through winter, weaning, culling open cows, replacement.
- Honest economics: a calf is worth money at weaning, a cull cow has a quote, a thin or open cow is a cost.
- Genetics pay off across generations, at least as a visible trait trend.
- A Cattle card on the map with head, BCS, calving countdown and alerts, a Herd detail screen and breeding suggestions.
- Grazing, Feed, Breeding, Calving, Calves, Sell and History tabs with per-cow eligibility rows, a sire picker with plain-language EPDs and a calving-watch countdown list.
- Calf mini-cards with colostrum status and a wean-ready chip; a sell tab with calf grade and cull quotes that state the reason.
- Calving and sale receipts, all losses named with a cause, and full keyboard access to the calving assist.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy 6-40 breeding cows at a published price | partial | yes | yes | `buy-livestock` `action-catalog.ts:380-386`; head min 1 default 1 `action-fields.ts:577-585`; price lines `action-summary.ts:227-272` |
| Cattle card with head, BCS, calving countdown | partial | n/a | n/a | herd tile shows head, health band, species only `farm-board.tsx:205-291` |
| Herd detail screen | yes | yes | partial | `HerdPage` `animals-desk.tsx:1780-2033`; beef tabs `herd-plan.ts:1097-1112` |
| Grazing tab with paddocks, rest, THI | partial | yes | partial | `GrazingPanel` THI/chill/forage `animals-desk.tsx:1655-1712`; rotation lives on the separate Pasture card 2241-2387 |
| Feed hay and mineral | yes | yes | partial | `RationCard` `animals-desk.tsx:464-563`; reserve meters 424-462 |
| Breed with sire choice and conception band | partial | partial | partial | breed verb `action-catalog.ts:446-454`; sireId/method accepted `registry-livestock-husbandry.ts:373-400`; no sire picker or band in the UI |
| Calving watch and assist | partial | yes | partial | calving-due row with days left `animals-desk.tsx:594-626`; assist verb `action-catalog.ts:467-476`; calving alert `observe-alerts.ts:1865` |
| Colostrum timer on calf cards | partial | partial | no | colostrum alert with `give_colostrum` `observe-alerts.ts:3160-3168`; no calf card or timer UI |
| Wean-ready calf cards | no | partial | no | weaned sale product handled `animal-care.ts:1198-1230`; no calf UI |
| Cull recommendation with a quote | partial | partial | partial | Sell tab linked sale records `animals-desk.tsx:2016-2020`; `cullQuote` `herd-plan.ts:692-698`; cull verb `action-catalog.ts:1213` |
| Routine procedures (dehorn, castrate, tag) | yes | yes | partial | `ROUTINE_PROCEDURE_VERBS` `action-catalog.ts:120-151,477-487` |
| Sale gate with withdrawal/quarantine | yes | yes | yes | `SaleGateBanner` `sale-gate-banner.tsx:35-99`; gate `herd-plan.ts:853-916` |
| THI as text ("heat stress - moderate") | partial | partial | no | bare number with a tone `animals-desk.tsx:1657-1663`; threshold published 1669-1672 |
| Genetics trend across generations | no | no | no | no genetics readout in `herd-plan.ts` or the herd page |
| Empty state with starter guidance | no | no | no | generic "No herds on the farm yet." `animals-desk.tsx:2945-2946` |
| Results in journal/inbox | yes | yes | yes | journal animal filter `journal-panel.tsx:108-111`; `explainCode` `language.ts:380-392` |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- No calving watch. A calving due date is one reproduction row with a days-left badge (`animals-desk.tsx:594-626`); the assist and colostrum verbs are generic catalog entries, and the colostrum window exists only as an alert message (`observe-alerts.ts:3160-3168`).
- No calf cards: `newborn` is computed as a herd flag (`entity-choices.ts:105`) but the beef herd page never renders newborns, colostrum status or a wean-ready chip.
- No sire picker or EPD copy. `breed` accepts `sireId` and `method` (`registry-livestock-husbandry.ts:373-400`) but the frontend maps no field for it (`action-fields.ts:810-820` covers only head/housing), so a sire can only be typed into "More arguments" (`action-dialog.tsx:623-692`).
- Breeding eligibility is learned from a rejected call (`BREEDING_NOT_READY`, `REBREEDING_TOO_SOON`, `language.ts:265-274`), not from disabled rows with reasons before the player tries.
- No wean or cull recommendation; the Sell tab is a list of linked records (`animals-desk.tsx:2016-2020`) and the map tile carries no calving countdown or BCS.
- THI is a bare number with a colour tone (`animals-desk.tsx:1657-1663`); there is no "heat stress - moderate" text band even though the herd publishes its threshold.
- Pasture rotation, hay reserve and the herd are split across three cards (`animals-desk.tsx:1655-1712,2241-2387,2462-2497`); "pasture days left" is never one number.
- The empty state is generic and mentions no pasture, hay or starter herd.

## Proposed UX

- Cattle tile: "Beef cattle · 12 head · BCS 3.0 · calving in 12 d" with a heat or colostrum alert; still one tile.
- Herd header: species label, head, average BCS with a word band ("thin / moderate / fleshy"), cows bred vs open, next calving countdown and health/welfare chips.
- Breeding tab: a calendar strip, one row per cow group with age, BCS, last calving, days open and an eligibility chip that states the reason in text; a sire picker grouped by eligibility showing plain-language EPDs ("easier calving", "heavier weaning weight") and a conception band labelled estimate.
- Calving tab: a due-within-10-days list, a single focusable "Assist calving" button when a calving starts, and a newborn calf card with a colostrum countdown and one "Give colostrum" action.
- Calves tab: mini-cards with weight, health, colostrum status and a wean-ready chip; weaning opens the sale with the calf grade and weight it assumes.
- Grazing tab: paddock cards with forage, rest days and rotation verdict pulled from the existing Pasture card, plus the THI text band.
- Sell tab: a cull recommendation card ("open 96 days, BCS 2.0 - cull quote X") above the quote table, with a confirm dialog.
- Losses are a quiet card: "dystocia, unassisted - assisting within the window would have helped", never a bare head-count drop.
- Empty state: "No herd yet. Buying 6-40 cows starts your breeding herd; you will also need pasture and winter hay."

## Data and server needs

- Publish per-cow breeding rows (age, BCS, last calving, days open, eligibility and reason) or at least herd aggregates; today the observation carries only `breeding.status` and `daysBred` (`herd-plan.ts:281-291,365-399`).
- Publish colostrum status (newborns, calves fed, window end) on the herd observation; the engine already computes it (`observe-alerts.ts:3160-3164`).
- Publish a conception chance band for the breed preview, from the same inputs the engine rolls (`registry-livestock-husbandry.ts:373-375`).
- Publish the calf list with weight, health, colostrum and wean readiness; the weaned sale product path exists (`animal-care.ts:1198-1230`).
- Populate `sireId` options from the genetics catalog so the picker can show EPDs instead of a text field.
- Publish cull reasons (open days, condition) beside the cull quote.
- Derive a THI band label from the published threshold rather than inventing one; the threshold is already on the row (`animals-desk.tsx:1669-1672`).

## Accessibility

- Tab focus already roves with arrows, Home and End (`animals-desk.tsx:1853-1871`); the calving-watch button must be reachable in one Tab stop and 44 px tall.
- Gestation countdowns are text ("12 days") with the ring as a secondary channel only.
- THI and BCS need words beside the numbers, not colour tones (`animals-desk.tsx:180-186`).
- Timers must not flash or play audio by default; sound stays opt-in.
- Reduced motion is already honoured for `fb-rise` (`global.css:216-236`); the calving animation must also be optional.
- 360 px: per-cow rows collapse to stacked cards with no horizontal overflow; the assist button stays in the alert.
- Axe-clean with the calving-assist dialog open; its accessible name matches "Assist calving".

## Player mental model and learnability

- **Prerequisites:** the student knows a herd is a group of animals with ages and a breeding cycle, and that a calf is worth money at weaning.
- **Likely misconception:** breeding is one click and a calf follows. The breeding tab must show the age/BCS gate and a conception band, not just a "Bred" stamp.
- **First success:** breed one eligible cow, follow the countdown to a live calf, and give colostrum inside the window.
- **Teaching order:** pasture and winter hay, breeding gates, calving watch and assist, colostrum, weaning and cull decisions.
- **Safe practice:** the guided chain "Buy cows -> Breed -> Calve -> Wean and sell" runs on a starter herd before genetics and multi-herd choices appear.

## Usability risks

- **Missing the colostrum window** - prevention: an urgent timer on every newborn card and a herd alert; recovery: the card names the health cost and the next best action.
- **Breeding an ineligible cow** - prevention: the row states the age/BCS reason and disables the action; recovery: the row links to feeding up or waiting.
- **Reading a conception band as guaranteed** - prevention: the band is labelled an estimate beside the sire EPDs; recovery: the calendar lists open cows for rebreed.
- **Assisting a calving too late** - prevention: a loud dystocia prompt with one focusable button; recovery: the event card names the cause and what would have helped.
- **A missing pasture or hay reserve rendered as zero** - prevention: "not measured" instead of 0; recovery: a walk-over estimate clearly labelled as one.
- **Typing a sire id into More arguments** - prevention: a grouped sire picker; recovery: the field stays optional and the herd's own sire is named in the receipt.

## Emotional experience and pacing

- **Before:** stewardship - a herd that needs grass, hay and patience.
- **During:** tension at calving watch, calm routine at pasture moves and feeding.
- **After:** pride when a healthy calf stands, and grief made honest when a calf is lost with a named cause.
- **Peak and ending:** a successful calving with colostrum given is the peak; the weaning sale is the ending. Remove any feeling of randomness - every loss shows its cause.

## Juice and feedback moments

- **Calving event** (level 3): the calf card appears with its weight and the colostrum timer starts; reduced motion: static card with the timer; sound: none by default.
- **Calf weaned and sold** (level 2): the calf card leaves the herd and the price posts by weight and grade; reduced motion: instant list update; sound: opt-in chime.
- **Dystocia assist** (level 1): the button resolves with an outcome line naming cow and calf; reduced motion: same; sound: none.

## Open questions

- How many cows can a first-year student track before the herd rows stop being readable?
- Should a lost calf get a short memorial beat, or is a plain journal line kinder?
- Does the genetics trend chart teach anything before the third generation, and is it worth showing earlier?

## Acceptance criteria

- [ ] A student can buy, feed, breed, calve, wean and sell without reading JSON or a tool name.
- [ ] Breeding, calving assist, colostrum and sale each have a preview and confirmation where irreversible.
- [ ] Calving and sale outcomes land in the journal/inbox and can be inspected.
- [ ] A cow's eligibility to breed shows the age/BCS reason when blocked.
- [ ] Sire choice shows plain-language EPD differences and a conception-risk band.
- [ ] The colostrum window is a visible, urgent timer with one action.
- [ ] Heat stress is shown before it silently reduces conception.
- [ ] Open or low-condition cows get a cull recommendation with a quote.
- [ ] A calf sale and a cull-cow sale show distinct grades and prices.
- [ ] Pasture rotation and hay reserve are visible and actionable.
- [ ] A failed action changes nothing and names the next step.
- [ ] Every number (head count, BCS, litres, days) is bounded, unit-labelled and defaulted; conception chance is an estimate, never a promise.
- [ ] The breed and sell dialogs show cash before -> after and the consequence (calving date, calf value) before commitment.
- [ ] Calving and sale results end on an in-dialog receipt and also land in the journal/inbox.
- [ ] Disabled rows each state their reason in text beside the control.
- [ ] A test would fail if the colostrum countdown disappeared or if a calf loss stopped naming its cause.

## Core dependencies (out of scope)

- Conception, gestation-loss, dystocia and growth curves are engine calibration.
- Calf and cull grading and buyer prices are catalog/engine truth.
- Pasture growth, THI weather and predation come from environmental systems.
- Genetics/EPD effects on offspring are engine rules; the UI only visualizes their direction.
