# Beef cow-calf herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-03-beef-cow-calf.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Herd page already has a Breeding tab with a reproduction timeline and a lifecycle list, but there is no calving watch, assist flow, colostrum timer, per-cow breeding rows, sire choice, grazing view or cull recommendation, and the calving countdown is wrong across a year boundary.

## What the prompt asks for

- Breeding as a real decision: cow age and body condition gates, heat, sire choice with plain-language EPDs and the calving date it implies.
- Calving as the emotional centerpiece: a calving watch for cows due within 10 days, a dystocia prompt with a single Assist button, and a 2-day colostrum timer per newborn.
- The herd rhythm taught: pasture rotation, hay and mineral through winter, weaning, culling open cows and keeping replacements.
- Honest economics: a calf is worth money at weaning, a cull cow has a quote, and a thin or open cow is a cost.
- Genetics visible across generations, at least as a trait trend.
- A Herd detail screen with header (head, average BCS, cows bred/open, calving countdown, health/welfare) and Grazing, Feed, Breeding, Calving, Calves, Sell and History tabs.
- Warnings before harm (heat lowering conception, low BCS, dystocia, colostrum window, overgrazing, low hay) and losses that name their cause.
- Chores and vet contractor coverage, AI cockpit reasoning for breeding and culling, and a full keyboard/accessibility path.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy breeding stock at per-head price with facility | partial | partial | partial | `shop-dialog.tsx:114-123`; `action-catalog.ts:207-213`; `livestock.ts:115-160` |
| Herd header with BCS, bred/open, calving countdown | partial | partial | no | Header `animals-desk.tsx:630-644` shows id + species; condition gauge `355-382`; reproduction rows `herd-plan.ts:181-204` |
| Tabs Grazing/Feed/Breeding/Calving/Calves/Sell | partial | partial | no | `animals-desk.tsx:517-548` has Home/Feed/Health/Breeding/Sell/History - no Grazing, Calving or Calves |
| Pasture moves, rotation, THI | partial | partial | partial | `manage_pasture` is a field action `action-catalog.ts:199-206`; `thi`/`heatDanger` exist on the herd (`observe.ts:1276-1278`) but are unsurfaced |
| Hay and mineral feeding | partial | partial | partial | Feed tab `animals-desk.tsx:701-710`; generic `manage_livestock` feed fields `livestock.ts:92` |
| Breed with eligibility gate and conception band | partial | partial | partial | `action-catalog.ts:272-281`; engine gate is not shown in the form |
| Sire picker with EPDs | no | partial | partial | Genetics counts only `observe-alerts.ts:3654-3659`; EPD mating tool `advanced-systems.ts:2692`; no picker |
| Calving watch and dystocia assist | partial | partial | partial | Calving due rows `herd-plan.ts:194-197`; parturition assist documented `livestock.ts:92`; no watch card |
| Colostrum timer and action | partial | partial | partial | `give_colostrum` tool `foundation.ts:181`; alert `observe-alerts.ts:2943-2951`; no calf card |
| Per-cow rows and sow-style calendars | no | no | no | Herds are aggregate `HerdObservation` (`observe.ts:1254`); `ANIMAL_PAGE_LIMIT` 50 (`livestock-cohorts.ts:71`) |
| Wean and sell calf, cull cow quotes | partial | partial | partial | Generic sell `action-catalog.ts:282-291`; `get_calf_quote` `quotes.ts:487-520`; `get_cull_quote` `quotes.ts:427`; no quote card |
| Genetics trait trend | no | no | no | Only counts in the projection; no chart or history |
| Warnings and loss causes | partial | partial | no | `suggestions.ts:222-258`; journal alerts `journal-panel.tsx:55-60`; no calving/dystocia card |
| Chores, vet contractor, crew coverage | partial | partial | no | `workforce-panel.tsx:36-147`; no coverage or contractor booking link in the herd page |
| AI breeding/culling reasoning | no | partial | partial | `decision-trace.ts:25-41` groups animal tools; no reasoning summary |
| Tutorial: buy -> breed -> calve -> wean/sell | partial | no | no | `tutorial.ts:70-107` has only "Tend an animal" |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The calving countdown ignores the year index: `reproTimeline` computes `daysLeft: dueDay - currentDay` (`herd-plan.ts:260-266`) although `calvingDue.dueYearIndex` is observed (`observe.ts:1270-1273`). The dairy desk already guards this (`dairy-desk.tsx:97-103`), so the cow-calf page can show a negative or inflated countdown across a year boundary.
- No calving watch or assist UI: the due alert exists in the engine (`observe-alerts.ts:1772-1780`) and `manage_livestock` documents `parturition (assist)` (`livestock.ts:92`), but the herd page shows only a timeline row (`animals-desk.tsx:722-729`).
- No colostrum surface: the `give_colostrum` tool (`foundation.ts:181`) and the window alert (`observe-alerts.ts:2943-2951`) have no calf card or countdown.
- No per-cow breeding rows or sire choice: `HerdObservation` is aggregate and `genetics` is three counts (`observe-alerts.ts:3654-3659`); the EPD mating tool is only in More tools (`advanced-systems.ts:2692`).
- No grazing tab: pasture is a field-scoped action (`action-catalog.ts:199-206`) and the herd's `thi`/`heatDanger` (`observe.ts:1276-1278`) never appears.
- No cull recommendation or quote card: `cullClassForHerd` marks an open cow (`livestock-cohorts.ts:1698`) and `get_cull_quote` exists (`quotes.ts:427`), but the Sell tab only lists linked records (`animals-desk.tsx:730-744`).
- Calf and cull sales are one generic form; `get_calf_quote`'s state-derived grade and price are not shown before confirm.
- Genetics has no visible payoff: no trait trend, no generation view.
- The vet contractor is not callable from the herd page; the crew panel has no chore coverage (`workforce-panel.tsx:36-147`).
- AI animal reasoning is a domain bucket (`decision-trace.ts:25-41`), not a per-decision summary.

## Proposed UX

- **Cattle card (farm board herd row):** species glyph `COW`, head, average BCS or condition band, calving countdown ("next calving 12 d"), hay/feed days and an alert line.
- **Herd header:** head, average BCS, cows bred / open, calving countdown with year-aware days, health and welfare chips, THI badge with a text band.
- **Tabs:** Grazing, Feed, Breeding, Calving, Calves, Sell, History.
- **Grazing:** paddock cards with forage level, rest days, a rotation timeline and a THI badge; Move herd primary.
- **Breeding:** a calendar strip, per-cow rows (id, age, BCS, last calving, days open, eligible or not with the age/BCS reason), and a sire picker whose EPDs read "easier calving", "heavier weaning weight"; the conception band is labelled an estimate.
- **Calving watch:** cows due within 10 days as a countdown list; when a calving starts, one large "Assist calving" button with a confirm dialog; each newborn calf card carries a live colostrum timer ("1 day 6 h left") and a Give colostrum action.
- **Calves:** mini-cards with weight, health, colostrum status and a wean-ready chip; wean-and-sell opens the quote.
- **Sell:** a calf grade quote and a cull-cow quote side by side, each with the reason ("open 96 days", "condition 2") and a confirm dialog.
- **History:** calving events, losses with cause ("dystocia, unassisted") and sale records in one timeline.
- **Empty state:** "No herd yet. Buying 6-40 cows starts your breeding herd; you will also need pasture and winter hay."
- **Flow:** check the herd strip -> calving watch -> assist or give colostrum -> wean -> quote -> confirm -> read the event card and journal line -> rebreed from the calendar.

## Data and server needs

- A `calvingWatch` projection per herd: cows due within N days with due day, year index, days left, dystocia state and colostrum window per newborn (the engine has `colostrumStatus`, `observe-alerts.ts:2943-2951`).
- A `sireChoices` list with plain-language EPDs (calving ease, weaning weight, marbling) sourced from `state.genetics.records`; `get_calf_quote` already reads marbling EPDs (`quotes.ts:493`).
- Paddock/forage state linked to the herd, and THI/heat band in the typed herd view.
- Expose `get_cull_quote` and `get_calf_quote` as read-only quote cards before sale; both are engine-derived and caller prices are ignored (`quotes.ts:427,487`).
- Type `TurnContext.herds` (`protocol.ts:1200`) and extend `HerdDetailView` (`observe.ts:1367-1382`) with `calvingDue` year index, `welfare`, `breeding`, `genetics`, `thi`, `heatDanger` and `withdrawalClocks`.
- Add `GET /api/sessions/:sessionId/herds/:herdId` or embed herd detail in `SessionDetail` (`protocol.ts:1250-1254`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) with conception band, expected calving date, hay needed and quote for breeding/sale calls.
- Record calving, loss and sale results in `SessionDetail.inbox`; keep `redactSeeds` (`observation.ts:1028`) so due dates and quotes survive.

## Accessibility

- Keyboard path: herd card -> tablist (arrows/Home/End already implemented, `animals-desk.tsx:608-626`) -> action dialog (focus trap `action-dialog.tsx:64`).
- Calving assist is one focusable button with a confirm dialog, reachable without a mouse.
- Gestation countdowns are text ("12 days"), never only a progress ring; THI and BCS carry text descriptions beside numbers.
- Timers do not flash or play audio by default; reduced motion disables the calving card animation.
- Units and tabular figures for kg, days and cents; the genetics trend needs a text summary and table.
- Glossary chips for BCS, EPD, dystocia and colostrum (`glossary.ts:157-172`).

## Player mental model and learnability

- **Prerequisites:** a herd is a group of animals with ages and a breeding cycle, and a calf is worth money at weaning.
- **Likely misconception:** breeding is one click and a calf follows. The breeding tab must show the age/BCS gate and the conception band, not a "Bred" stamp.
- **First success:** breed one eligible cow, follow the countdown to a live calf and give colostrum inside the 2-day window.
- **Teaching order:** pasture and winter hay, breeding gates, calving watch and assist, colostrum, weaning and cull decisions.
- **Safe practice:** the guided chain "Buy cows -> Breed -> Calve -> Wean and sell" on a starter herd before genetics and multi-herd choices appear.

## Usability risks

- **Missing the colostrum window** - prevention: an urgent timer on every newborn calf card and a herd alert; recovery: the calf card shows the health cost and the next best action.
- **Breeding an ineligible cow** - prevention: the cow row states the age/BCS reason and disables the action; recovery: the row links to feeding up or waiting.
- **Reading a conception band as guaranteed** - prevention: the band is labelled an estimate beside the sire EPDs; recovery: the breeding calendar lists open cows for rebreed.
- **Trusting the calving countdown across a year boundary** - prevention: compute days left with the year index as the dairy desk does (`dairy-desk.tsx:97-103`); recovery: show the absolute due date beside the countdown.

## Emotional experience and pacing

- **Before:** stewardship - a herd that needs grass, hay and patience.
- **During:** tension at calving watch, calm routine at pasture moves and feeding.
- **After:** pride when a healthy calf stands; grief made honest when a calf is lost with a named cause.
- **Peak and ending:** a successful calving with colostrum given is the peak; the weaning sale is the ending. Remove randomness by always showing the cause.

## Juice and feedback moments

- **Calving event** (level 3): the calf card appears with its weight and the colostrum timer starts; reduced motion: static card with the timer; sound: none by default.
- **Calf weaned and sold** (level 2): the calf card leaves the herd and the price posts by weight and grade; reduced motion: instant list update; sound: an opt-in chime.
- **Dystocia assist** (level 1): the button resolves to an outcome line naming cow and calf; reduced motion: same; sound: none.

## Open questions

- How many cows can a first-year student track before the herd rows stop being readable?
- Should a lost calf get a short memorial beat, or is a plain journal line kinder?
- Does the genetics trend chart teach anything before the third generation, and is it worth showing earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A cow's breeding eligibility shows the age/BCS reason when blocked.
- [ ] Sire choice shows plain-language EPD differences and a conception-risk band.
- [ ] The colostrum window is a visible, urgent timer with one action.
- [ ] Heat stress is shown before it silently reduces conception.
- [ ] Open or low-condition cows get a cull recommendation with a quote.
- [ ] Calf and cull-cow sales show distinct grades and prices.
- [ ] Pasture rotation and hay reserve are visible and actionable.
- [ ] A failed action changes nothing and names the next step.

## Core dependencies (out of scope)

- Conception, gestation-loss, dystocia and growth curves are engine calibration.
- Calf and cull grading and buyer prices are catalog/engine truth.
- Pasture growth, THI weather and predation come from environmental systems.
- Genetics/EPD effects on offspring are engine rules; the UI only visualizes their direction.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - shop species cards
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - The calving countdown ignores the year index: `reproTimeline` computes `daysLeft: dueDay - currentDay` (`herd-plan.ts:260-266`) although `calvingDue.dueYearIndex` is observed (`observe.ts:1270-1273`). The dairy desk already guards this (`dairy-desk.tsx:97-103`), so the cow-calf page can show a negative or inflated countdown across a year boundary. - still open
  - No calving watch or assist UI: the due alert exists in the engine (`observe-alerts.ts:1772-1780`) and `manage_livestock` documents `parturition (assist)` (`livestock.ts:92`), but the herd page shows only a timeline row (`animals-desk.tsx:722-729`). - still open
  - No colostrum surface: the `give_colostrum` tool (`foundation.ts:181`) and the window alert (`observe-alerts.ts:2943-2951`) have no calf card or countdown. - still open
  - No per-cow breeding rows or sire choice: `HerdObservation` is aggregate and `genetics` is three counts (`observe-alerts.ts:3654-3659`); the EPD mating tool is only in More tools (`advanced-systems.ts:2692`). - still open
  - No grazing tab: pasture is a field-scoped action (`action-catalog.ts:199-206`) and the herd's `thi`/`heatDanger` (`observe.ts:1276-1278`) never appears. - still open
  - No cull recommendation or quote card: `cullClassForHerd` marks an open cow (`livestock-cohorts.ts:1698`) and `get_cull_quote` exists (`quotes.ts:427`), but the Sell tab only lists linked records (`animals-desk.tsx:730-744`). - still open
  - Calf and cull sales are one generic form; `get_calf_quote`'s state-derived grade and price are not shown before confirm. - still open
  - Genetics has no visible payoff: no trait trend, no generation view. - still open
  - The vet contractor is not callable from the herd page; the crew panel has no chore coverage (`workforce-panel.tsx:36-147`). - still open
  - AI animal reasoning is a domain bucket (`decision-trace.ts:25-41`), not a per-decision summary. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
