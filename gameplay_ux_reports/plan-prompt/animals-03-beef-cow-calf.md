# Beef cow-calf herd - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/animals-03-beef-cow-calf.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the beef herd has Home, Feed, Grazing, Health, Breeding and Sell tabs with a reproduction timeline, THI rows, a ration card and an ordered sale gate, but the calving-centred loop the prompt describes is not built: there is no calving watch, no colostrum timer card, no sire or EPD picker, no calf cards, and no cull or wean recommendation. Relative to the previous report, the Farmstead herd card now prints a calving day (not a countdown) and the herd page Home tab carries a condition gauge with BCS detail, but the old gaps otherwise stand. Newly noted this run: the Breeding tab holds no action buttons at all (`animals-desk.tsx:2088-2095`), the curated Breed dialog exposes only the herd target so `sireId`/`method` are reachable only in the manual tool form (`action-catalog.ts:2656-2665`; `action-fields.ts:846-856`), `get_herd_status` already computes a calving date and gestation days that the page never shows (`foundation.ts:715-728`), and the sale-gate remedy button can bind to the wrong `manage_livestock` action (`herd-plan.ts:869,878`; `sale-gate-banner.tsx:59-65`).

## What the prompt asks for

- Breeding as a real decision: sire choice, cow age and body condition, heat, and the calving date it implies.
- Calving as the emotional centrepiece: a calving watch, a colostrum timer and a dystocia prompt that matters.
- The herd rhythm: pasture rotation, hay and mineral through winter, weaning, culling open cows, replacement.
- Honest economics: a calf is worth money at weaning, a cull cow has a quote, a thin or open cow is a cost.
- Genetics paying off across generations, at least as a visible trait trend.
- A Cattle card on the map with head, BCS, calving countdown and alerts; a Herd detail screen; breeding suggestions.
- Grazing, Feed, Breeding, Calving, Calves, Sell and History tabs with per-cow eligibility rows, a sire picker with plain-language EPDs and a calving-watch countdown list.
- Calf mini-cards with colostrum status and a wean-ready chip; a Sell tab with calf-grade and cull quotes that state the reason.
- Calving and sale receipts, every loss named with its cause, and full keyboard access to calving assist.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy 6-40 breeding cows at a published price | partial | yes | yes | `buy-livestock` `action-catalog.ts:384-390`; head min 1 default 1 `action-fields.ts:598-606`; engine minimum 1 `livestock.ts:120-123`; band "6-40" only in the shop `shop-dialog.tsx:350-363`, `animals.json:41-58`; deal lines `action-summary.ts:230-274` |
| Cattle card with head, BCS, calving countdown | partial | n/a | n/a | herd card shows head, health band, species, welfare band, product units and a calving day only `farm-board.tsx:206-290` (extras `219-227`); no BCS or countdown |
| Herd detail screen | yes | yes | partial | `HerdPage` `animals-desk.tsx:1888-2141`; beef tabs `herd-plan.ts:1099-1114` |
| Grazing tab with paddocks, rest, THI | partial | yes | partial | `GrazingPanel` THI/chill/forage `animals-desk.tsx:1763-1820`; paddock rest is explicitly not on the herd row `1814-1817`; rotation lives on the Pasture card `2849-2949` (`RotationBoard` `2349-2495`) |
| Feed hay and mineral | partial | yes | partial | `RationCard` `animals-desk.tsx:567-666`; reserve meters `527-565`; the guided Feed dialog renders only the herd target (`action-catalog.ts:2656-2665`; `action-fields.ts:846-856` has no feed fields), so kg/components are manual |
| Breed with sire choice and conception band | partial | partial | partial | breed verb `action-catalog.ts:449-458`; `sireId`/`method` accepted `registry-livestock-husbandry.ts:378-397`; no sire picker or band in the dialog (no `EXTRA_FIELDS['breed']`; `action-fields.ts:315-496`) |
| Breeding eligibility shown before the attempt | no | no | no | engine publishes reasons (`registry-livestock-husbandry.ts:279-296,337-360`), the page shows only `breeding.status`/`daysBred` `herd-plan.ts:282-294` |
| Calving watch and assist | partial | yes | partial | calving-due row with days left `animals-desk.tsx:695-727`, lifecycle rows `729-769`; assist verb `action-catalog.ts:470-480`; calving-soon alert `observe-alerts.ts:1901-1905`; no watch list or dystocia prompt (the word exists only as an explanation, `language.ts:281`) |
| Colostrum timer on calf cards | partial | partial | no | colostrum verb `action-catalog.ts:459-469`; colostrum alert `observe-alerts.ts:3158-3166` shown only in the Health tab alert block `animals-desk.tsx:2086`; no calf card or timer; newborn flag `entity-choices.ts:106` |
| Wean-ready calf cards | no | partial | no | wean follow-up engine path `registry-livestock-followups.ts:1494-1626`; no frontend catalog entry (`action-catalog.ts` has no `wean`) |
| Cull recommendation with a quote | partial | partial | partial | cull verb `action-catalog.ts:1216-1224`; linked sale records `herd-plan.ts:695-700`, `animals-desk.tsx:2124-2128`; cull-advice follow-up `registry-livestock-followups.ts:1245`; no recommendation card |
| Routine procedures (dehorn, castrate, tag) | yes | yes | partial | `ROUTINE_PROCEDURE_VERBS` `action-catalog.ts:120-155,481-491` |
| Sale gate with standstill/quarantine/withdrawal | yes | yes | yes | `SaleGateBanner` `sale-gate-banner.tsx:48-141`; gate `herd-plan.ts:855-918` |
| THI as text ("heat stress - moderate") | partial | partial | no | bare THI number with a tone `animals-desk.tsx:1765-1772` and a bare "Heat threshold" row `1777-1780`; no band words |
| Genetics trend across generations | no | no | no | no genetics readout in `herd-plan.ts` or the herd page; genetics only engine-side |
| Empty state with starter guidance | no | no | no | generic "No herds on the farm yet." `animals-desk.tsx:3261-3263` |
| Results in journal/inbox | yes | yes | yes | journal animals filter `journal-panel.tsx:40,117-126`; `explainCode` copy `language.ts:271-285` |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- (still open) No calving watch. A due date is one reproduction row with a days-left badge (`animals-desk.tsx:695-727`); `assist-birth` and `colostrum` are catalog verbs (`action-catalog.ts:459-480`) reachable from Guided care or the three-verb herd card slice, not from a watch card. The colostrum window exists only as an alert message (`observe-alerts.ts:3158-3166`), shown only if the player is on the Health tab (`animals-desk.tsx:2086`).
- (still open) No calf cards: `newborn` is a herd flag (`entity-choices.ts:106`), and the beef page never renders newborns, colostrum status or a wean-ready chip. The wean follow-up has no frontend catalog entry (`registry-livestock-followups.ts:1494-1626`).
- (still open) No sire picker or EPD copy. `breed` accepts `sireId` and `method` (`registry-livestock-husbandry.ts:378-397`), but the guided Breed dialog renders only the herd target (`action-catalog.ts:2656-2665`; no `EXTRA_FIELDS['breed']` in `action-fields.ts:315-496`). The previous report's "typed into More arguments" path no longer applies: "More arguments" exists only for uncurated specialist tools (`action-dialog.tsx:672-750`; `action-catalog.ts:2710-2712`), so sire data is manual-tool-form only.
- (still open) Breeding eligibility is learned from a rejected call (engine reasons at `registry-livestock-husbandry.ts:279-296,337-360`; frontend codes `language.ts:271-285`), not from disabled rows with reasons before the player tries.
- (still open) No wean or cull recommendation: the Sell tab is a gate, minerals and a linked-record list (`animals-desk.tsx:2116-2129`), and the cull-advice follow-up has no UI (`registry-livestock-followups.ts:1245`).
- (still open) THI is a bare number with a colour tone (`animals-desk.tsx:1765-1772`) plus an unexplained threshold row (`1777-1780`); there is no "heat stress - moderate" text band.
- (still open) Pasture rotation, hay reserve and the herd are split across cards: `GrazingPanel` says the herd row carries no paddock id (`animals-desk.tsx:1814-1817`), while rotation, stocking, reserves and leases sit in `PastureCard` (`2849-2949`, panels `2349-2605,2644-2847`). "Pasture days left" is never one number; the reserves card explicitly says cover days are not computed (`2599-2602`).
- (still open) The empty state is generic and mentions no pasture, hay or starter herd (`animals-desk.tsx:3261-3263`).
- (partly fixed) The herd card now prints a calving day (`farm-board.tsx:223-226,280-284`), so "the map tile carries no calving date" no longer holds - but it is a day number, not a countdown, and BCS is still absent.
- (new) The Breeding tab has no action buttons: breed, assist, colostrum and routines are only in Guided care (`animal-care-wizard.tsx:32-34,139-152`) or the herd card's three-verb slice (`animals-desk.tsx:2190-2196`).
- (new) `get_herd_status` already returns `gestationDays` and a computed `calvingDate` (`foundation.ts:715-728`), but the page shows only the scheduled due day (`animals-desk.tsx:695-727`).
- (new) The sale-gate remedy for standstill/quarantine is `manage_livestock action:standstill_status` (`herd-plan.ts:869,878`), but the banner matches remedies by tool name (`sale-gate-banner.tsx:59-65`), so the button can open "Feed a herd" (`action-catalog.ts:391-400`) instead.
- (new) The sale gate is duplicated on the Sell tab (`animals-desk.tsx:1998-2002,2118-2122`), and a blocked sale verb is removed from the herd card rather than shown disabled (`2190-2196`), with the reason only in a separate badge (`3107-3115`).

## Proposed UX

- Cattle tile: "Beef cattle · 12 head · BCS 3.0 · calving in 12 d" with a heat or colostrum alert; still one tile.
- Herd header: species label, head, average BCS with a word band ("thin / moderate / fleshy"), cows bred vs open, next calving countdown and health/welfare chips.
- Breeding tab: a calendar strip; one row per cow group with age, BCS, last calving, days open and an eligibility chip that states the reason in text; a sire picker grouped by eligibility with plain-language EPDs ("easier calving", "heavier weaning weight") and a conception band labelled estimate.
- Calving tab: a due-within-10-days list, one focusable "Assist calving" button when a calving starts, and a newborn calf card with a colostrum countdown and one "Give colostrum" action.
- Calves tab: mini-cards with weight, health, colostrum status and a wean-ready chip; weaning opens the sale with the calf grade and weight it assumes.
- Grazing tab: paddock cards with forage, rest days and a rotation verdict pulled from `PastureCard`, plus the THI text band.
- Sell tab: a cull recommendation card ("open 96 days, BCS 2.0 - cull quote X") above the quote table, with a confirm dialog.
- Losses are a quiet card: "dystocia, unassisted - assisting within the window would have helped", never a bare head-count drop.
- Empty state: "No herd yet. Buying 6-40 cows starts your breeding herd; you will also need pasture and winter hay."

## Data and server needs

- Publish per-cow breeding rows (age, BCS, last calving, days open, eligibility and reason) or at least herd aggregates; the observation carries only `breeding.status`/`daysBred` (`herd-plan.ts:282-294`, `observe-views.ts:4113-4114`).
- Publish colostrum status (newborns, calves fed, window end) on the herd row; the engine already computes it (`observe-alerts.ts:3158-3164`).
- Publish a conception-chance band for the breed preview from the same inputs the engine rolls (`registry-livestock-husbandry.ts:378-397`).
- Publish the calf list with weight, health, colostrum and wean readiness; the weaned sale path exists (`registry-livestock-followups.ts:1494-1626`).
- Populate `sireId` options from the genetics catalog so the picker can show EPDs instead of a text field.
- Publish cull reasons (days open, condition) beside the cull quote; `cull_advice` already computes advice engine-side (`registry-livestock-followups.ts:1245`).
- Derive a THI band label from the published threshold rather than inventing one (`animals-desk.tsx:1777-1780`).

## Accessibility

- Tab focus roves with arrows, Home and End (`animals-desk.tsx:1961-1979`); the calving-watch button must be reachable in one Tab stop and 44 px tall - the current tab buttons are below that (`2025`).
- Gestation countdowns are text ("12 days") with any ring as a secondary channel only.
- THI and BCS need words beside the numbers, not colour tones alone (`animals-desk.tsx:1765-1772`).
- Timers must not flash or play audio by default; sound stays opt-in.
- Reduced motion is honoured for `fb-rise` (`global.css:216-236`); a calving animation must be optional too.
- 360 px: per-cow rows collapse to stacked cards with no horizontal overflow; the assist button stays inside the alert.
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
- **A missing pasture or hay reserve rendered as zero** - prevention: "not measured" instead of 0; recovery: a walk-over estimate clearly labelled as one (`animals-desk.tsx:2570-2605`).
- **A blocked sale that looks like a missing feature** - prevention: keep the sale verb disabled with the reason on its face; recovery: the "Sale blocked" badge (`animals-desk.tsx:3107-3115`) currently carries the reason while the verb disappears (`2190-2196`).

## Emotional experience and pacing

- **Before:** stewardship - a herd that needs grass, hay and patience.
- **During:** tension at calving watch, calm routine at pasture moves and feeding, with multi-day sleep available (`day-clock.tsx:128-199`).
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
- [ ] Every number (head count, BCS, litres, days) is bounded, unit-labelled and defaulted; conception chance is labelled an estimate, never a promise.
- [ ] The breed and sell dialogs show cash before -> after and the consequence (calving date, calf value) before commitment.
- [ ] Calving and sale results end on an in-dialog receipt and also land in the journal/inbox.
- [ ] Disabled rows (ineligible cow, overgrazed paddock, closing colostrum window) each state their reason in text beside the control.
- [ ] A test would fail if the colostrum countdown disappeared or if a calf loss stopped naming its cause.

## Core dependencies (out of scope)

- Conception, gestation-loss, dystocia and growth curves are engine calibration.
- Calf and cull grading and buyer prices are catalog/engine truth.
- Pasture growth, THI weather and predation come from environmental systems.
- Genetics/EPD effects on offspring are engine rules; the UI only visualizes their direction.
