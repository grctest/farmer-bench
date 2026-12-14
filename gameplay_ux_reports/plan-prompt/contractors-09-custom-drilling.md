# Custom drilling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-09-custom-drilling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: drilling has a real quote strip and a wizard entry, and the shared `plant_field` action completes the seeding, but nothing distinguishes drilling from row-crop planting beyond the service name, the smaller pool is not called out, and the hand-off from booking to drilling is left to the player to remember.

## What the prompt asks for

- A small-grain or cover-crop field shows a short "Drill window" state, with seed, soil temperature, residue and the planting window.
- The Contractor Board offers "Custom drilling" with a promise for small-grain and cover-crop seeding, a price range, next week and a capacity pill that notes the small pool.
- A service comparison drawer sets drilling beside planting: best crops, base price, typical pool size and what each is for.
- The booking wizard carries a seed and soil-temperature checklist, and the quote strip shows that drilling is cheaper but may have no room in the best week.
- A hand-off card opens `plant_field` with the chosen seed, a soil thermometer, a "Drill field" button and the note that the crew does not supply seed.
- The stand report shows drilled population, emergence outlook, a residue note and seed used, with two cost lines.
- A full week offers the next available week across the full 9-week scan, because the pool is tight.
- Rejections (no seed, cold soil, immediate use, wrong phase) are announced and keep the contract, seed and cash intact.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drilling crew on the board | partial | partial | partial | The row exists (`contractor-desk.tsx:47`), but the shared hire action is claimed elsewhere (`contractor-desk.tsx:246-259`); drilling is a valid service (`hire-contractor.ts:222-232`). |
| Drill quote strip | yes | partial | no | Drilling is one of the four projected quotes (`observation.ts:572-575`, `protocol.ts:914-919`) and appears in the desk table (`contractor-desk.tsx:387-471`). |
| Small-pool note | no | no | no | `BASE_POOL_CREW_DAYS.drill = 20` versus 30 for planting (`contractor-capacity.ts:89-99`) is never explained; the capacity pill is a plain percentage. |
| Wizard with drilling service | yes | partial | no | Drilling is listed (`contractor-booking-wizard.tsx:20`) with week choices (`:49`) and an estimate (`:51-58`). |
| Service comparison drawer | no | no | no | The service step is a row of buttons with a one-line "Next step" (`contractor-booking-wizard.tsx:164-196`); no two-column comparison exists. |
| Seed and soil-temperature checklist | partial | partial | no | The review is cost plus capacity (`contractor-plan.ts:48-69`); soil temperature is shown in the crop guide (`crop-plan.ts:121-129`), not in the wizard. |
| Hand-off card / "Drill field" | no | no | no | No card exists; `plant_field` is a separate action (`action-catalog.ts:44-52`) and the plan tray holds generic entries (`plan-tray.tsx:35-118`). |
| Booking is not drilling | partial | partial | partial | The engine rejects immediate `drill` hire with `ENABLING_TOOL_REQUIRED` (`hire-contractor.ts:254-276`), but the UI never states it; the journal keeps only the code (`GameScreen.tsx:484-496`). |
| Stand report | partial | partial | no | `FieldStandCard` shows emerged plants/ac, crust loss and forecast (`field-stand-card.tsx:156-266`), not drilled population versus target or seed used at planting. |
| Two cost lines | partial | partial | no | Each turn is journaled separately (`GameScreen.tsx:470-507`); no paired crew + seed line exists. |
| Full 9-week scan on a full week | partial | partial | no | The quote table shows 8 weeks (`contractor-desk.tsx:419-456`) and a next-week-with-capacity line for four services (`:461-468`); the wizard shows up to 8 weeks (`contractor-plan.ts:16-40`). |
| Cancellation preview | partial | partial | no | Penalty is projected (`protocol.ts:908`) but unrendered; cancel is the raw tool (`machinery.ts:1992-2055`). |

Legend: yes = a dedicated, reachable surface; partial = only through a generic form, raw tool result or text line; no = absent.

## Gaps

- `contractor-booking-wizard.tsx:164-196`: drilling and planting are adjacent buttons with no explanation - a student cannot see the different crop fit, price or pool size.
- `contractor-desk.tsx:246-259`: the Drilling row cannot book, and the wizard's week strip does not mark low crew-days.
- `crew-plan.ts:79-115`: the cheapest-week badge is the only emphasis; the small pool and spring peak (`PEAK_WEEK.drill = 6`, `contractor-capacity.ts:82`) are invisible.
- `crop-desk.tsx:186-251`: the Plant button is crop-generic; no cover-crop or small-grain phrasing tells the player this is the drill path.
- `field-stand-card.tsx:156-266`: the stand card does not name the seeding method or residue handling, and there is no report immediately after drilling.
- `plan-tray.tsx:35-118`: booking and drilling are separate entries with no hand-off chip.
- `suggestions.ts:97-341`: no suggestion mentions the closing cover-crop window or the tight drill pool.
- `glossary.ts:65-71`: `Cover crop` exists, but drill versus planter, seed units and the crew pool are not explained.

## Proposed UX

- **Field card drill window.** For a small-grain or cover field: a "Drill window" chip with days left, soil temperature (number, unit, band), seed status and residue cover. One primary verb: "Book a drill crew" or, when booked, "Drill field".
- **Drilling board card.** "Custom drilling - small-grain and cover-crop seeding crew", $28-$70/acre, next week, and a capacity pill that says "small pool" beside the number.
- **Service comparison drawer.** Two columns - Drilling vs Planting - with rows for best crops, base price/acre, typical pool size, stand type and what each is for. The current service's row is highlighted by a text "Selected" tag, not colour alone.
- **Wizard.** Field -> Week -> Review. The week step marks crew-days left and a "tight pool" note when below a threshold; the review carries the seed and soil-temperature checklist and the note that the crew supplies no seed.
- **Hand-off card.** "Crew booked Week 8 - 4 crew-days - $X. Drilling: not done." with a seed picker, thermometer, "Drill field" button and a Shop link when seed is short.
- **Stand report.** Drilled population versus target, emergence outlook as a band, residue note and seed used; two ledger lines for the crew and the seed.
- **No-service case.** If no drill quote is published, the card says so with the next action instead of an empty panel.

## Data and server needs

- Drilling is already in `ContractorDeskView.quotes`; add a per-week `availableCrewDays` display and a next-week-with-capacity line for the drill row (`protocol.ts:875-891`).
- Expose the pool size and the plant-vs-drill distinction as published catalog values (`contractor-capacity.ts:45-99`) rather than a UI constant.
- Return the stand outcome (population, seed used, residue note) from the shared `plant_field` call (`field-work.ts:290-300`) so the report is settled, not re-derived.
- The hand-off needs the crop seed lots and rates already in `context.products` and `context.crops` (`crop-desk.tsx:274`, `279-300`).
- Quote, emergence outlook and soil gate remain estimates; the locked crew cost and the stand are settled.

## Accessibility

- The drilling-versus-planting comparison is a proper two-column table with row headers, not a colour-coded diagram.
- Soil temperature and seed quantities have units and text bands.
- The hand-off card receives focus after booking; confirmations announce both costs.
- Money is dollars, rates per acre, seed in bags and plants/acre.
- Reduced motion removes seed-row animation; the stand report carries the result.
- Long quote strips scroll with the keyboard and have a text summary per row.

## Player mental model and learnability

- **Prerequisites:** the student knows what a seedbed is and has seen the planting crew, or can compare the two from the board; `Seedbed`, `Stand` and `Cover crop` are glossary terms (`glossary.ts:21-24`, `27-32`, `65-71`).
- **Likely misconception:** "drilling is just cheaper planting." The comparison drawer must show a different crop fit, a smaller pool and the same field action.
- **First success:** book a drill week for a cover-crop field, drill it with seed, and read the stand report.
- **Teaching order:** drilling versus planting, the tight spring pool, seed and soil temperature, then the drill action.
- **Safe practice:** the comparison drawer and quote strip are read-only, so the choice between crews can be studied before booking.

## Usability risks

- **Choosing drilling for a row crop** - prevention: the comparison lists best crops and the field card shows the crop fit; recovery: the wizard explains the mismatch and points to planting.
- **Missing the small pool in a peak week** - prevention: the pill says "small pool" and the strip shows crew-days left; recovery: the scan shows the next week with room, however far.
- **Treating the booking as drilling done** - prevention: the hand-off card stays with the "Drill field" button; recovery: an immediate-use attempt is redirected to the drill action.
- **Drilling without seed or into cold soil** - prevention: the hand-off shows seed status and the thermometer; recovery: an inline "Buy seed" keeps the booking.
- **Trust risk: reading the crew cost as the total** - prevention: the report pairs the crew line with the seed line; recovery: the journal reconciles both.

## Emotional experience and pacing

- **Before:** a short window and a smaller crew than planting - mild scarcity.
- **During:** deliberate comparison, since the cheaper service may be the tighter one.
- **After:** confidence in the stand report, with both cost lines clear.
- **Peak and ending:** the choice justified by price and capacity is the peak; the stand report is the ending. Remove any feeling that the two services are interchangeable.

## Juice and feedback moments

- **Service comparison** (Guided Farm 1 / Manual 1 / AI 0): the chosen service's row is marked with a text tag and a subtle highlight; reduced motion: same; sound: none.
- **Booking confirmed** (Guided Farm 2 / Manual 1 / AI 0): the hand-off card takes focus and shows the drill window; reduced motion: instant focus; sound: none.
- **Drilling** (Guided Farm 3 at the first drilled stand / Manual 1 / AI 0): drill rows appear and the population count settles; reduced motion: final stand values; sound: seed metering tick, opt-in.
- **Pool-low warning** (Guided Farm 1 / Manual 1 / AI 0): the remaining crew-days chip turns amber with a book-now hint; reduced motion: static chip; sound: none.

## Open questions

- Can a student articulate why drilling is cheaper yet may be the wrong choice in the best week?
- Should the comparison drawer open automatically the first time both services are visible?
- Is the smaller pool always a fair trade for the lower price, or should the UI say so explicitly?

## Acceptance criteria

- [ ] A student can tell drilling from planting and justify the cheaper service.
- [ ] Booking then drilling is two clear steps, with the hand-off never lost.
- [ ] The smaller crew pool is visible as remaining crew-days before booking.
- [ ] Seed and soil temperature gate the drilling action with plain-language messages.
- [ ] The stand report and both cost lines are inspectable in the journal.
- [ ] A full week offers the next available week across the full scan.
- [ ] Cancelling previews penalty and standing and leaves seed intact.
- [ ] The comparison drawer names best crops, price and pool size for both services.

## Core dependencies (out of scope)

- Drilling-versus-planting agronomy, emergence and residue handling are engine-owned; the UI translates their outcomes.
- Cover-crop benefits (erosion, nutrients, grazing) are separate core systems; this prompt only shows what exists.
- Whether drilling and planting share one crew pool or two is a simulation design question; the UX reflects the configured pool.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `contractor-booking-wizard.tsx:164-196`: drilling and planting are adjacent buttons with no explanation - a student cannot see the different crop fit, price or pool size. - still open
  - `contractor-desk.tsx:246-259`: the Drilling row cannot book, and the wizard's week strip does not mark low crew-days. - still open
  - `crew-plan.ts:79-115`: the cheapest-week badge is the only emphasis; the small pool and spring peak (`PEAK_WEEK.drill = 6`, `contractor-capacity.ts:82`) are invisible. - still open
  - `crop-desk.tsx:186-251`: the Plant button is crop-generic; no cover-crop or small-grain phrasing tells the player this is the drill path. - still open
  - `field-stand-card.tsx:156-266`: the stand card does not name the seeding method or residue handling, and there is no report immediately after drilling. - still open
  - `plan-tray.tsx:35-118`: booking and drilling are separate entries with no hand-off chip. - still open
  - `suggestions.ts:97-341`: no suggestion mentions the closing cover-crop window or the tight drill pool. - still open
  - `glossary.ts:65-71`: `Cover crop` exists, but drill versus planter, seed units and the crew pool are not explained. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
