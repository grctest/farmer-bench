# Swine herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-06-swine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the swine herd shares the herd page with a ration completeness card, a litter panel and a sale-gate banner, but the four ration slots are plain text, the sow calendar and farrowing flow are absent, and the standstill has no radius or trace-back lock.

## What the prompt asks for

- Teach the four-part swine ration (grain, soy protein, roots, mineral); "grew corn but forgot soy" must be a visible, costly mistake.
- Make sows and litters the heartbeat: breeding, 114-day gestation, farrowing, 10-piglet litters, weaning at 7 kg, a 160-day interval.
- Make biosecurity concrete: a reportable disease triggers a movement standstill and a trace-back lock with a countdown.
- Show ventilation, water and stocking density as heat defences in a confinement barn.
- Keep the finish cycle clear: 120 days to 140 kg at a 3.0 FCR, then graded pork and piglet sales.
- A Swine barn card on the map, a Herd detail screen, and alerts for missing soy, heat and standstill.
- Home, Feed, Breeding, Nursery, Health, Sell and History tabs; a four-slot recipe card; sow rows; piglet lots; a standstill banner with radius; a pork grade quote.
- A ration dialog showing daily intake, cost and 4/4 completeness before commit; a sale dialog with cash before -> after.
- Receipts for farrowing, weaning and sale, and a persistent standstill banner on every swine screen.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy swine with price preview | partial | yes | yes | `buy-livestock` `action-catalog.ts:380-386`; head min 1 default 1 `action-fields.ts:577-585`; price lines `action-summary.ts:227-272` |
| Swine barn card with head, sows, kg, ration, heat | partial | n/a | n/a | herd tile `farm-board.tsx:205-291`; ration and sale-block badges on the desk card `animals-desk.tsx:2985-3033` |
| Herd detail screen | yes | yes | partial | `HerdPage` `animals-desk.tsx:1780-2033`; swine tabs `herd-plan.ts:1113-1120` |
| Header with sow count and 4/4 chip | partial | partial | no | species header newborns/bedding/cold-wet `herd-plan.ts:1904-1921`; no sow count |
| Tabs with hints | yes | yes | partial | `herd-plan.ts:955-1026`; hint `animals-desk.tsx:1926-1930` |
| Facility card: capacity, ventilation, temperature, water | partial | partial | no | capacity gauges `animals-desk.tsx:3070-3105`; reserve meters 424-462; ventilation only at creation `action-fields.ts:602-605` |
| Four-slot ration with stock and Shop shortcut | partial | yes | partial | `RationCard` missing text and progress `animals-desk.tsx:516-543`; components via "More arguments" `action-dialog.tsx:623-692`; feed components `registry-livestock.ts:589-640` |
| Refill water / check ventilation | partial | yes | partial | water verb `action-catalog.ts:398-406`; microclimate is a raw action `livestock.ts:97`, `registry-livestock-husbandry.ts:1233-1271` |
| Breed sow: 114-day gestation, 160-day interval | partial | yes | partial | breed verb `action-catalog.ts:446-454`; interval gate `registry-livestock-husbandry.ts:292-318`; gestation catalog `animals.json:101` |
| Farrowing and weaning flow | partial | partial | no | `LitterPanel` newborns only `animals-desk.tsx:1287-1329`; weaned sale product `animal-care.ts:1198-1230`; no nursery tab |
| Quarantine and treat | yes | yes | yes | quarantine `action-catalog.ts:437-444`; treat 408-416 |
| Sell pork and piglets by grade | partial | yes | partial | sale gate `herd-plan.ts:853-916`; no Sell button on the tab `animals-desk.tsx:2008-2021`; products `animals.json:102` |
| Standstill banner with radius and countdown | partial | partial | partial | banner has days `sale-gate-banner.tsx:53-97`; radius absent `herd-plan.ts:1302-1316`, `observe-alerts.ts:4324-4327` |
| Trace-back lock countdown | no | no | no | no lock state in `herd-plan.ts` or the protocol `HerdView` |
| Heat, water, ventilation warnings | partial | partial | partial | heat/cold flags `entity-choices.ts:106-107`; alerts `animals-desk.tsx:1723-1743`; no airflow readout |
| DON refusal warning | no | no | no | mycotoxin risk is a grain-lot concept `lot-quality.ts:149-154`; no swine screen line |
| Empty state | no | no | no | generic "No herds on the farm yet." `animals-desk.tsx:2945-2946` |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- The four-part ration is one text line, "Missing: soy-meal", under a generic progress bar (`animals-desk.tsx:535-543`), not four required slots; component entry is hidden in "More arguments" (`action-dialog.tsx:623-692`) although the feed tool takes a `components` list (`registry-livestock.ts:589-640`).
- `LitterPanel` admits it has no four-slot ration and no sow calendar (`animals-desk.tsx:1323-1326`); it shows newborns, bedding, cold-wet risk, heat danger and condition only.
- No sow rows or 160-day calendar. The interval gate exists only as a `REBREEDING_TOO_SOON` rejection (`registry-livestock-husbandry.ts:292-318`, `language.ts:273-274`).
- The standstill banner carries days but no radius, and there is no trace-back lock surface. The engine computes `standstillRadiusMiles` (`livestock-reportable.ts:240-251`) but the observation publishes only `daysRemaining` and `quarantined` (`observe-alerts.ts:4324-4327`).
- Ventilation is a create-housing text field (`action-fields.ts:602-605`) and a microclimate argument (`livestock.ts:97`); there is no fan control, airflow readout or temperature on the herd page.
- No DON refusal warning on the swine screen; mycotoxin risk lives on grain lots (`lot-quality.ts:149-154`).
- There is no facility assign/move verb for an existing herd, and the swine tab set uses Litter rather than the prompt's Nursery (`herd-plan.ts:1117`).
- The empty state is generic and never mentions confinement, water or the four-part ration.

## Proposed UX

- Swine tile: "Swine · 60 head · 4/4 ration · standstill 12 d" with a heat or missing-soy alert; one tile.
- Herd header: head, sows of 8, average kg, days on feed, a 4/4 ration chip, heat, welfare and a standstill chip.
- Home tab: facility card with capacity, ventilation setting, temperature, water level and stocking-density bar, plus a "Check ventilation" action and the heat-risk note.
- Feed tab: a four-slot recipe card. Each slot shows stock on hand or a red "missing" state with a Shop shortcut. The silage substitute is accepted for one slot only, with the protein/mineral warning. The 4/4 chip and daily cost sit above the commit button.
- Breeding tab: sow rows (age, BCS, last farrow, days open), a farrowing countdown, expected litter and the 160-day interval calendar.
- Nursery section (rename Litter): piglet lots by weight with a 7 kg wean-ready chip and the 140 kg market target.
- Health tab: disease cards including ASF and PRRS, a standstill banner with radius and days left, a trace-back lock countdown, the withdrawal list and a DON refusal warning.
- Sell tab: pork grade quote and piglet price, market-weight target and the FCR cost of holding.
- Receipts for farrowing (litter size), weaning (kg weaned) and the pork sale (grade, price per lb), each with money lines and "Do another".
- Empty state: "No pigs yet. Swine need a confinement facility, water and a four-part ration."

## Data and server needs

- Publish sow count, per-sow rows (age, BCS, last farrow, days open), farrowing due and expected litter on the herd observation.
- Publish the standstill radius and a trace-back lock state; the radius exists in the engine (`livestock-reportable.ts:240-251`), the lock is compliance state.
- Publish ventilation, barn temperature, airflow and water level for the herd.
- Publish the species ration slot list (grain, soy-meal, roots, mineral) plus stock on hand so the four slots can be required fields.
- Add a facility assign/move verb, or a prefillable facility field on `manage_livestock`.
- Publish wean-ready piglet lots, the 7 kg wean weight and the 140 kg market target (`livestock-growth.ts:75-86`).
- Surface the DON/feed-safety assay refusal on the swine screen, not only on the grain lot.
- Publish the FCR cost of holding beside the sale estimate.

## Accessibility

- Ration slots use text + icon + colour; "missing" is always written, never only a red border.
- Weights, prices and countdowns use tabular figures with units; a missing kg reads "not measured", never 0.
- The standstill banner is a `role="status"` region with stable text, not a flashing alert.
- Charts have text summaries; the sow calendar has a list alternative.
- Reduced motion removes the farrowing animation (`global.css:216-236`); no flashing for disease alerts.
- At 360 px the four ration slots and the standstill banner stack without horizontal overflow; slot buttons and the fan control are 44 px on touch.
- Axe-clean with the biosecurity banner and sale dialog open; "missing" is in the accessible name of an empty slot.

## Player mental model and learnability

- **Prerequisites:** the student knows pigs are housed in a barn, need feed and water, and are sold by weight.
- **Likely misconception:** a ration is one feed bag. Swine need four components, so the feed tab must render four required slots, not a single picker.
- **First success:** house pigs, fill all four ration slots and watch the 4/4 chip complete while the weight responds.
- **Teaching order:** facility and water, the four-part ration, sow breeding and farrowing, weaning, biosecurity, then graded sales.
- **Safe practice:** the "House -> Complete the ration -> Wean -> Sell" chain before a biosecurity standstill can occur.

## Usability risks

- **Forgetting soy-meal** - prevention: the missing slot is red with a Shop shortcut and the strip shows 3/4; recovery: "Buy soy-meal" restores the slot and intake.
- **Ignoring ventilation in heat** - prevention: a heat badge plus an airflow reading on Home; recovery: fan adjustment is one click and the mortality risk is explained.
- **Selling under withdrawal or standstill** - prevention: the Sell tab blocks with days remaining; recovery: the lock banner links to the withdrawal list.
- **Reading the standstill as a toast** - prevention: a persistent banner with radius and countdown on every swine screen; recovery: "View lock" explains trace-back.
- **A disabled sale under standstill that looks like a bug** - prevention: the Sell button states the lock, radius and days left on its face; recovery: "View lock" explains what clears it.
- **A missing ration component shown as a full slot** - prevention: an empty slot reads "missing" in text with stock 0 and a Shop shortcut; recovery: buying restocks the slot and the 4/4 chip completes.

## Emotional experience and pacing

- **Before:** puzzle curiosity - a barn to assemble and a recipe to complete.
- **During:** management pressure - the sow calendar, farrowing, heat and the biosecurity shadow.
- **After:** satisfaction at a weaned litter and a graded pork settlement; dread handled honestly when a lock lands.
- **Peak and ending:** farrowing is the peak; the pork sale is the ending. The standstill should feel serious, not punishing.

## Juice and feedback moments

- **Farrowing** (level 3): piglet cards spill from the sow card with a litter count; reduced motion: instant litter list; sound: none by default.
- **Ration slot filled** (level 2): the slot flips from missing to stocked and the 4/4 chip completes; reduced motion: instant flip; sound: none.
- **Weaning** (level 2): the litter moves to the nursery with a 7 kg chip; reduced motion: instant move; sound: none.
- **Standstill banner** (level 1): it appears in place with radius and countdown, steady rather than flashing; reduced motion: same; sound: none.

## Open questions

- Does the four-slot ration teach the recipe, or do players click every slot without thinking?
- How early should a biosecurity drill appear so the standstill is learned without ending a first run?
- Is a 114-day sow calendar too slow beside the 120-day finish cycle?

## Acceptance criteria

- [ ] A student can house, feed, breed, wean and sell without reading JSON or a tool name.
- [ ] Buying, breeding and selling have previews and confirmations.
- [ ] Farrowing and sale results land in the journal/inbox and are inspectable.
- [ ] The four ration components are shown as required, and a missing one is unmissable.
- [ ] The sow age/BCS gate and 114-day gestation are visible on the sow rows.
- [ ] A standstill/trace-back lock shows its radius and countdown and blocks sales.
- [ ] Heat, water and ventilation problems surface before mortality.
- [ ] Withdrawal blocks sales with the days remaining.
- [ ] Pork and piglet sales show distinct grades and prices.
- [ ] Manure is visible and usable and the mass balance is not double-counted.
- [ ] A second farrow-to-finish cycle is possible.
- [ ] Every number (head, kg, water litres, days) is bounded, unit-labelled and defaulted; the pork grade quote is an estimate until settlement.
- [ ] The ration and sale dialogs show current state (4/4 chip, cash before -> after) next to the choice before commitment.
- [ ] Farrowing, weaning and sale end on an in-dialog receipt and post to the journal/inbox.
- [ ] The standstill and trace-back lock are persistent text banners with radius and countdown on every swine screen, never a toast.
- [ ] A test would fail if a missing ration component stopped being marked missing or if the sale unlocked under standstill.

## Core dependencies (out of scope)

- Growth, FCR, heat, disease and reproduction probabilities are engine calibration.
- Pork grading and buyer prices are catalog/engine truth.
- ASF/PRRS radius and trace-back rules are engine compliance rules surfaced as events.
- Feed prices and the DON hazard model come from the input and disease systems.
