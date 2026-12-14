# Honey farmer (apiary only) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/06-honey-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine and the observation are apiary-rich (colony strength, mites, split gates, bloom calendar, winter risk, storage grade, holds), but the dashboard exposes the apiary only as generic specialist tool forms, generic records in the Animals desk and a read-only contract preview in the Neighbours desk; there is no Apiary card or Apiary screen.

## What the prompt asks for

- Read the apiary: colony strength, queen status, mite load, treatment withdrawal, split readiness, winter risk, bloom calendar, buyer standing and the next enabling action on one screen.
- Establish and place colonies with forage, drift, water and contract terms visible before moving hives.
- Keep colonies alive: feed, water, treat, requeen, split, reposition - with the cost, honey risk and winter consequence of each.
- Pollinate: see offers, compare hive counts and required hives per acre, accept a contract, and know what happens if delivery is missed.
- Harvest honestly: distinguish planning an extraction from the Evening harvest that mints a lot, with grade, moisture and storage capacity first.
- Sell well: oversupply, carryover, buyer standing and holds visible, then a ticket that explains every deduction.
- Close the year: honey, contract revenue, treatment cost and winter losses.
- An Apiary card, an Apiary screen with Hives, Colonies, Bloom, Contracts, Honey, Sell and History tabs, plus a hive card with strength and mite chips.
- Suggestion cards, journal and inbox results, and a daily chore list.
- Full keyboard path, non-colour status, units, bloom-calendar alternatives, reduced motion, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary card on the farmstead map | no | no | no | `farm-board.tsx:70-71` maps bee/honey species to a `BEE` badge, but apiary colonies are not herds (`livestock.ts:115` excludes bees from `buy_livestock`; the apiary is a separate observation at `observe-views.ts:3689-3855`), and the map header counts only fields, herds and buildings (`farm-board.tsx:145-150`) |
| Apiary screen with Hives/Colonies/Bloom/Contracts/Honey/Sell/History tabs | no | no | no | No Apiary desk in `office-dialog.tsx:191-215`; apiary records appear only in the generic Animals desk record list (`animals-desk.tsx:45-48,890-899`) |
| Hive card with strength and mite chips | partial | partial | no | `observe.ts:1384-1405` publishes healthPct, population, honeyKg, miteLevel, queenStatus, feedEta; no component reads them except `neighbours-desk.tsx:285-290`, which filters to price/supply/contract/hive/forage/honey scalars |
| Establish and place with forage, drift, water and terms | partial | partial | partial | `manage_bees` is reachable as a specialist action (`action-catalog.ts:1246-1264`); drift geometry and siting factors are observed (`observe-views.ts:3724-3737,3757-3762`) but unrendered; water stress carries an enabling tool (`:3809-3813`) |
| Keep colonies alive: feed, water, treat, requeen, split | partial | partial | partial | Same specialist form; `splitReady`/`splitBlockers` are observed (`observe-views.ts:3792-3793`), mite treatment window too (`3826-3834`); nothing shows the honey risk or winter consequence before confirming |
| Pollinate: offers, hives required, accept, miss delivery | partial | partial | partial | `neighbours-desk.tsx:630-680` lists contracts with hives, duration and pay and says "Preview only; accept contracts through the action desk"; field hive need is observed (`observe.ts:1132-1137`) but not shown |
| Harvest honestly: extraction vs Evening harvest, grade, moisture, storage | partial | partial | partial | The engine separates them (`registry-livestock-bees-actions.ts:1451-1466`), and `manage_bees` describes harvesting honey (`apiary.ts:38-45`); stored grade, loss, temperature and humidity are observed (`observe-views.ts:3763-3774`) but never shown |
| Sell with oversupply, carryover, standing, holds, itemized ticket | partial | partial | partial | Buyer standing is observed (`observe-views.ts:3749`); hold countdown and taint are observed (`observe.ts:1439-1445`) and surface as alerts (`observe-alerts.ts:2512-2554`); sale is the generic market desk with no honey-specific ticket |
| Warnings: mites, withdrawal, bloom closing, contract delivery, oversupply, storage full, queen failing, winter risk | partial | partial | no | Apiary taint and hold alerts (`observe-alerts.ts:2512-2554`); bloom-spray hive alert (`:1466-1485`); no UI for winterRisk, split readiness, queen failure or contract delivery |
| Workers and extraction labor preview | partial | partial | no | `workforce-panel.tsx:36-146`; no extraction hours or crew line before harvest |
| Journal/inbox results linked to the apiary | partial | partial | no | Alerts reach `journal-panel.tsx:55-60`; `InboxEntryView` (`protocol.ts:1160-1170`) has no entity reference |
| AI apiary view with calls, deltas and rejected codes | no | no | no | `AIScreen.tsx:806-825` raw logs; `decision-trace-panel.tsx` groups by tool |
| Empty state that teaches colonies | no | no | n/a | The Animals empty state says "No herds on the farm yet" (`animals-desk.tsx:934-936`); nothing mentions a starter colony |
| Glossary for Varroa, super, split, requeen, carryover | no | no | no | `glossary.ts:12-423` has Withdrawal and Quarantine but none of the apiary terms |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `protocol.ts:936` types `desks.apiary` as `unknown`, and `observation.ts:628-640` only bounds it; the sole consumer is `neighbours-desk.tsx:285-290`.
- `ApiaryObservation` (`observe.ts:1383-1460`) carries queen status, feed ETA, withdrawal, buyer standing, placement, bloom, smoke taint, siting and drift factors, stored grade, storage loss/temperature/humidity, spring survivors, starvation ticks, winter feed deficit, Varroa season factor, split readiness and blockers, winter risk, forage index, bloom calendar, mite dynamics, taint readout and hold countdown - with essentially no player-facing consumer.
- `farm-board.tsx` has no apiary presence at all; the BEE glyph can only appear if a herd happens to carry a bee species, which the purchase tool forbids.
- `action-catalog.ts:1246-1264` renders `manage_bees` as a humanized specialist action whose description is the registry's long sentence (`apiary.ts:38-45`), the same jargon wall the livestock prompt suffers from.
- The extraction-versus-harvest distinction lives only inside tool semantics (`registry-livestock-bees-actions.ts:1451-1466`); no screen tells the player which verb mints a lot.
- `neighbours-desk.tsx:677` offers contracts read-only with no reserved-colony or shortfall view.
- No honey lot card, no grade or moisture display, no oversupply or carryover readout, and no honey-specific sale ticket.
- `glossary.ts` has no apiary vocabulary, so even the tool form cannot teach Varroa or a super.

## Proposed UX

- **Apiary card:** a BEE-styled tile on the farm board with colonies, average strength, a mite chip, bloom state ("Bloom open"), supers and one alert; Enter opens the Apiary screen.
- **Apiary screen header:** colonies, average strength, queen status, mite chip, treatment-withdrawal chip, honey in store and a winter-risk badge, with an autonomy badge.
- **Hives tab:** a site card with forage factor, drift exposure, water distance and stand condition, plus one pin per colony group with strength and temperament.
- **Colonies tab:** per-hive cards with queen age, brood, mites per 100 bees, feed stores, split readiness and a care log; Treat names the product, the honey risk and the withdrawal days before confirm.
- **Bloom tab:** a calendar strip of blooming crops and wild forage with hives per seam and a "forage this week" band; a text summary doubles it.
- **Contracts tab:** offer cards with field, bloom window, required hives, fee, booking-fee fallback, reserved colonies and shortfall; Accept and Decline, with a standing chip after acceptance.
- **Honey tab:** supers, extraction plan and the Evening harvest as visually distinct actions; grade, moisture, storage bins, carryover and oversupply; the plan result says "no lot created".
- **Sell tab:** buyer channels with capacity and standing, lot holds for residue or traceability, and an itemized honey ticket.
- **After any action:** a journal line ("Extracted 84 kg from 6 colonies; 12 h labor booked; no lot created - harvest in the Evening to sell"), an inbox entry linking the apiary, and updated gauges.
- **Empty state:** "No colonies yet. The Shop sells a starter colony; a stand near a blooming field is the first step to honey and contracts."

## Data and server needs

- Replace `apiary?: unknown` (`protocol.ts:936`) with a typed `ApiaryDeskView` built in `observation.ts:628-640` from `projectApiaryBlocks` (`observe-views.ts:3689-3855`): colony rows, mite dynamics, winter risk, split gate, bloom calendar, forage index, water stress, storage grade and hold countdown.
- Type the pollination contract offers read by `neighbours-desk.tsx:285-290`; include reserved colonies, hives required, fee and booking-fee fallback.
- Project field pollination need (`requiredHivesPerAcre`, `bloomSprayHiveRisk`, `observe.ts:1132-1137`) into the field card and the spray preview.
- Expose honey lots from inventory/storage with grade, moisture, quantity, hold-until and taint so the Honey tab and the ticket read the same source.
- Extend `PreviewResult.details` for extraction versus harvest (lot id or "no lot", labor hours, storage check) so `action-dialog.tsx:264-289` can show the difference before confirm.
- Add an entity reference to `InboxEntryView` (`protocol.ts:1160-1170`) for apiary results.
- Keep `redactSeeds` in force; colony, grade and price fields must survive redaction.
- No new engine math: every value named above already exists in the observation or the catalog.

## Accessibility

- Keyboard path: farm map -> Apiary card (Enter) -> tablist (arrows, Home/End) -> hive or contract -> dialog -> confirm; focus trapped and restored, as `ActionDialog` already does (`action-dialog.tsx:64`).
- Never colour-only: mite, withdrawal, oversupply and winter risk each carry an icon and a word, matching the alert-word pattern (`farm-board.tsx:102-108`).
- Units with tabular figures: "84 kg honey", "3.2 mites per 100 bees", "8 hives", "cents/lb"; `fmt` (`animals-desk.tsx:89-98`) needs kg and per-100-bee cases.
- The bloom calendar and honey history need a text summary and a table toggle.
- Reduced motion removes bee and count-up animations; numbers end on the settled value (`juice.ts:14-21`).
- 8th-grade copy; Varroa, super, split, requeen and carryover explained on first use through new glossary entries.

## Player mental model and learnability

- **Prerequisites:** bees need food, water and a queen; honey comes from bloom; mites and winter kill colonies; a contract rents hives that a field also needs.
- **Likely misconception:** harvesting honey is one button and more hives always means more honey. The Honey tab must show that extraction is planning while the Evening harvest mints the lot, and the Bloom tab must show that forage is finite.
- **First success:** placing a colony near a bloom and selling the first honey lot.
- **Teaching order:** place -> inspect -> feed and water -> harvest and sell -> mites and treatment -> split and requeen -> contracts -> winter preparation.
- **Safe practice:** practice mode with a starter colony; extraction plans are reversible because they do not create a lot; sales are previewed.

## Usability risks

- **An extraction plan is read as a harvest** - prevention: the plan result says "no lot created" and the Evening harvest is the only minting button; recovery: the Honey tab shows both the reduced colony honey and the missing lot.
- **A treatment is applied without seeing the honey withdrawal** - prevention: the Treat dialog states withdrawal days and affected supers before confirm; recovery: the withdrawal chip and care log show the countdown.
- **A contract is accepted without enough hives** - prevention: the offer card shows required hives, reserved colonies and the shortfall; recovery: reassign hives or cancel before the window.
- **Trust risk - the sale price looks final while oversupply is still moving it** - prevention: the ticket marks the oversupply adjustment as an estimate until settlement; recovery: the settled ticket shows each line and its source.

## Emotional experience and pacing

- **Before:** curiosity and a little awe at a colony you cannot fully see inside.
- **During:** calm inspection work punctuated by a mite count, a swarm or a contract deadline that demands a decision.
- **After:** satisfaction when honey posts; tenderness and a lesson when a colony is lost to winter.
- **Peak and ending:** the first full honey sale is the peak; the winter-loss recap is the ending. Remove randomness: every loss names its cause (mites, stores, queen) and the choice that could have changed it.

## Juice and feedback moments

- **Honey harvest** (level 2): the super gauge fills and the lot card settles on kg, grade and moisture; reduced motion: final numbers with a 150 ms highlight; sound: a soft hum, opt-in.
- **Queen found during inspection** (level 1): the queen chip lights once with her age; reduced motion: static chip; sound: none.
- **Contract secured** (level 3, milestone): the field seam and reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Winter loss** (level 2): a quiet card with the cause and the stores left; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player see individual bees or only colony-level state - where is the line between wonder and noise?
- Is the bloom calendar best as a strip, a map or a weekly report?
- How much of the extraction-versus-harvest distinction should be taught by text versus by a failed attempt?
- Should contracts and honey compete for the same hives explicitly, or should the game quietly reserve them?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planning an extraction is visibly distinct from the Evening harvest that mints a lot.
- [ ] A treatment shows its honey withdrawal before it is applied.
- [ ] A contract offer shows field, bloom window, hives required and the booking-fee fallback before acceptance.
- [ ] Honey oversupply, carryover and buyer standing are visible before a lot is sold.
- [ ] A colony loss states its cause and the stores left.
- [ ] Storage capacity is checked before harvest, not after.

## Core dependencies (out of scope)

- Colony growth, Varroa cost and efficacy, bloom bonuses, forage factors, honey grade and oversupply are engine calibration; the UI displays their outputs.
- Honey, colony and pollination prices and buyer-channel rules are catalog/engine truth.
- The Evening harvest gate, honey holds and contract reservation are engine rules; the UI surfaces their state and reasons.
- If the engine cannot produce an apiary-only margin, the recap shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - `protocol.ts:936` types `desks.apiary` as `unknown`, and `observation.ts:628-640` only bounds it; the sole consumer is `neighbours-desk.tsx:285-290`.
  - `ApiaryObservation` (`observe.ts:1383-1460`) carries queen status, feed ETA, withdrawal, buyer standing, placement, bloom, smoke taint, siting and drift factors, stored grade, storage loss/temperature/humidity, spring survivors, starvation ticks, winter feed deficit, Varroa season factor, split readiness and blockers, winter risk, forage index, bloom calendar, mite dynamics, taint readout and hold countdown - with essentially no player-facing consumer.
  - `farm-board.tsx` has no apiary presence at all; the BEE glyph can only appear if a herd happens to carry a bee species, which the purchase tool forbids.
  - `action-catalog.ts:1246-1264` renders `manage_bees` as a humanized specialist action whose description is the registry's long sentence (`apiary.ts:38-45`), the same jargon wall the livestock prompt suffers from. - likely addressed - verify
  - The extraction-versus-harvest distinction lives only inside tool semantics (`registry-livestock-bees-actions.ts:1451-1466`); no screen tells the player which verb mints a lot.
  - `neighbours-desk.tsx:677` offers contracts read-only with no reserved-colony or shortfall view.
  - No honey lot card, no grade or moisture display, no oversupply or carryover readout, and no honey-specific sale ticket.
  - `glossary.ts` has no apiary vocabulary, so even the tool form cannot teach Varroa or a super.
- **Verification:** spot-checked in source: `apiary-desk.tsx` exists with Hives/Bloom/Forage/Pollination/Siting tabs, hive needs and pollination rows.
