# Honey farmer (apiary only) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/06-honey-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk is a genuine five-tab apiary surface with a hive card, need chips, bloom windows, forage gauges, pollination overlap and a map tile, but the mite count is a bare engine number with no inspection recency, the Honey and Contracts tabs the prompt asks for do not exist, extraction and harvest are indistinguishable in the UI, and no apiary term is in the glossary.

## What the prompt asks for

- Read the apiary on one screen: colony strength, queen status, mite load, treatment withdrawal, split readiness, winter risk, bloom calendar, buyer standing and the next enabling action.
- Establish and place: buy colonies, choose a site, and see forage, drift, water and contract terms before moving hives.
- Keep colonies alive: feed, water, treat, requeen, split and reposition, each with its cost, honey risk and winter consequence.
- Pollinate: see offers, compare hive counts and hives per acre, accept a contract, and know what happens if delivery is missed.
- Harvest honestly: distinguish planning an extraction from the Evening harvest that mints a honey lot, and see grade, moisture and storage capacity first.
- Sell well: read oversupply, carryover, buyer standing and holds, then sell on a ticket that explains every deduction.
- Close the year: a recap of honey, contract revenue, treatment cost and winter losses.
- An Apiary card and an Apiary screen with Hives, Colonies, Bloom, Contracts, Honey, Sell and History tabs.
- Before/after commitment copy, warnings, a visible deal, and an in-dialog receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the apiary on one screen | partial | partial | no | Header badges and `StatStrip` (hives, in bloom, honey kg, withdrawals, water stressed, winter high risk) (`apiary-desk.tsx:861-887`); hive card shows health, population, honey, mites, queen (`197-267`); no buyer standing or next-action chip in the header |
| Establish and place with site preview | partial | yes | no | Siting tab with hazard, drift, nearest target and water (`apiary-desk.tsx:734-821`); drift basis text (`799-805`); placement actions filtered to place/move (`806-814`); contract terms are not part of the move |
| Keep colonies alive with cost and consequences | partial | partial | partial | Need chips for starvation, winter feed, withdrawal, water, mite window, winter risk, health, queen, feed, split (`apiary-plan.ts:353-408`; `apiary-desk.tsx:253-264`); treatment dialog is the generic action form; no honey-risk line before treating |
| Pollinate: offers, hives per acre, accept, miss | partial | partial | no | Pollination overlap rows (`apiary-desk.tsx:676-709`); contract records render id + label only (`710-729`); no hive-per-acre requirement, fee or booking-fee fallback |
| Extraction plan versus Evening harvest | no | no | no | Both are the same filtered action list (`apiary-desk.tsx:42-43`, `848-859`); the engine owns the Evening gate but the UI shows no distinct harvest verb or lot preview |
| Sell honey with oversupply, carryover, standing, holds | partial | partial | no | `apiaryChannel` publishes a honey quote basis and an honest "no modelled supply pressure" line (`apiary-plan.ts:561-634`); buyer standing is a hive fact (`apiary-desk.tsx:168`); holds appear only as withdrawal chips |
| Season recap of honey, contracts, treatment, winter loss | partial | partial | no | Generic recap dialog (`season-recap.tsx:105-195`); no apiary section in `season-recap.ts` |
| Apiary screen with seven tabs | partial | partial | no | Five tabs only - Hives, Bloom, Forage, Pollination, Siting (`apiary-desk.tsx:32-40`); no Honey, Sell, History or Colonies tab |
| Deal visible and in-dialog receipt | yes | yes | partial | Preview and receipt stages (`action-dialog.tsx:86-164`); honey harvest preview depends on engine details (`protocol.ts:4245-4258`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- An uninspected hive silently drops the mite row: `hiveFacts` adds "Mites" only when `miteLevel` is defined (`apiary-desk.tsx:109-116`), so absence reads as zero; the engine projection (`observe-views.ts:4382-4430`) has no last-inspection day and no "not inspected" marker.
- The mite figure has no unit: the projection publishes a raw `miteLevel` (`observe-views.ts:4413`), the card prints it beside a season factor (`apiary-desk.tsx:109-116`) and the prompt's "mites per 100 bees" is nowhere.
- No Honey tab exists: supers, extraction plan, grade, moisture, storage bins, carryover and oversupply have no home (`apiary-desk.tsx:32-40`); hive facts scatter `Stored grade`, `Honey store` and `Storage loss` across a fact grid (`145-166`).
- Extraction planning and the Evening harvest are one undifferentiated button list (`apiary-desk.tsx:848-859`); no surface says "this creates no lot" and only the engine's Evening gate mints one.
- No Contracts tab: contract records are a slice of twelve id/label rows (`apiary-desk.tsx:719-725`) with no field, bloom window, required hives, fee or reserved colonies.
- Treatment decision support is thin: the withdrawal appears only after it exists (`apiary-plan.ts:372-385`), and no dialog previews supers affected or the withdrawal end date before applying.
- No Sell tab: selling is the generic sale wizard, which titles a honey lot "Sell livestock" (`grain-sale-wizard.tsx:20-36`), and the apiary channel only supplies a price label (`apiary-plan.ts:594-634`).
- Buyer standing is a hive fact (`apiary-desk.tsx:168`) but no buyer capacity or lot-hold surface exists.
- Winter loss is a risk chip (`apiary-desk.tsx:220-224`), never a cause-and-stores card, and the recap never counts losses (`season-recap.tsx:105-195`).
- The apiary tablist lacks the arrow-key/Home/End handling the herd page has (`apiary-desk.tsx:903-926` versus `animals-desk.tsx:1853-1871`).
- No apiary term is in the glossary: hive, honey, bee, mite, Varroa, super, split, requeen and carryover all miss (`glossary.ts` has none of them).

## Proposed UX

- **Apiary header:** colonies, average strength, queen status, mite chip, treatment-withdrawal chip, supers, honey in store and a winter-risk badge, each with an icon and a word; a count badge per tab for what needs the player.
- **Hives tab:** a site card (forage factor, drift exposure, water distance, stand condition) above a map pin per colony group with strength and temperament; the hive card shows "not inspected - last inspected day N" rather than hiding mites.
- **Colonies tab:** per-hive cards with queen age, brood, mites per 100 bees, feed stores, split readiness and a care log; the treat dialog names the product, the supers affected, the honey risk and the withdrawal days before Review.
- **Bloom tab:** the calendar strip of blooming crops and wild forage with the hives on each seam and a "forage this week" band; keep the existing estimate note (`apiary-desk.tsx:498-501`).
- **Contracts tab:** offer cards with field, bloom window, required hives, fee, booking-fee fallback and delivery evidence; a reserved-colonies list and a standing chip.
- **Honey tab:** supers, extraction plan, grade, moisture, storage bins, carryover and oversupply; the Evening harvest is a visually distinct verb with a lot preview, and a plan extraction says "no lot created".
- **Sell tab:** buyer channels with capacity and standing, residue and traceability holds, and one itemized ticket with estimate-versus-settled markers, reusing the grain ticket pattern (`grain-sale-wizard.tsx:119-166`).
- **History tab:** last season's honey, contracts, treatment cost and winter losses with the cause of every lost colony.
- **Primary flow:** map Apiary card -> Hives -> inspect -> Colonies -> treat (withdrawal preview) -> Bloom -> Honey -> evening harvest (lot preview) -> Sell (ticket) -> receipt -> History.

## Data and server needs

- Add a unit and a recency basis to the mite projection (`observe-views.ts:4382-4430`): mites per 100 bees plus last inspected year/day, or an explicit `inspected: false`.
- Publish supers, moisture, grade and extraction state per hive so the Honey tab has engine truth instead of a UI sum.
- Publish contract offers with field, bloom window, required hives, acres, fee and booking-fee fallback; the engine already keeps `apiaryContracts` (`observe-views.ts:3147-3156`).
- Publish buyer-channel capacity, standing and lot holds for honey, or declare them not modelled.
- Type `desks.apiary` in `protocol.ts:2359` from an `ApiaryDeskView` instead of `unknown`, so the desk reads a shaped projection.
- Return harvest details (kg, grade, moisture, cash) in `PreviewResult.details` (`protocol.ts:4245-4258`) for the in-dialog receipt.
- Add an apiary section to the season recap projection (`season-recap.ts:1-80`).

## Accessibility

- Keyboard path: map -> Apiary card -> tablist with arrows, Home/End -> action -> dialog -> confirm; the tablist needs the herd page's key handler (`animals-desk.tsx:1853-1871`).
- Never colour-only: mite, withdrawal, oversupply and winter risk each carry an icon and a word (`apiary-desk.tsx:57-73` is the chip pattern).
- Units with tabular figures everywhere: "kg honey", "mites per 100 bees", "8 hives", "cents/lb".
- The bloom calendar and honey history need a text summary and a table toggle; `DateWindow` is already text-first (`apiary-desk.tsx:486-497`).
- Reduced motion removes bee and count-up animations; the numbers are final (`global.css:216-263`).
- 8th-grade copy with Varroa, super, split, requeen and carryover explained on first use through the glossary.
- 360 px: the bloom strip and contract cards scroll inside their own rows, and the hive card stack stays one column.

## Player mental model and learnability

- **Prerequisites:** bees need food, water and a queen; honey comes from bloom; mites and winter kill colonies; a contract rents hives that a field also needs.
- **Likely misconception:** harvesting honey is one button and more hives always means more honey. The Honey tab must show that extraction is planning while the Evening harvest mints the lot, and the Bloom tab must show that forage is finite.
- **First success:** placing a colony near a bloom and selling the first honey lot.
- **Teaching order:** place -> inspect -> feed and water -> harvest and sell -> mites and treatment -> split and requeen -> contracts -> winter preparation.
- **Safe practice:** practice mode with a starter colony; extraction plans are reversible because they create no lot; sales are previewed.

## Usability risks

- **An extraction plan is read as a harvest** - prevention: the plan result says "no lot created" and the Evening harvest is the only verb that mints; recovery: the Honey tab shows both the reduced colony honey and the missing lot.
- **A treatment is applied without seeing the honey withdrawal** - prevention: the treat dialog states withdrawal days and supers affected before confirm; recovery: the header chip and care log show the countdown.
- **A contract is accepted without enough hives** - prevention: the offer card shows required hives, reserved colonies and the shortfall; recovery: reassign hives or cancel before the window.
- **The sale price looks final while oversupply is still moving it** - prevention: the ticket marks the oversupply adjustment as an estimate until settlement; recovery: the settled ticket shows each line and its source.
- **An uninspected hive shows zero mites** - prevention: "not inspected" with the last inspection date, never 0 (`apiary-desk.tsx:109-116`); recovery: inspect from the Colonies tab before deciding on a treatment.
- **A product is disabled in the treat picker with no reason** - prevention: each disabled product says "out of stock" or "withdrawal would overlap your harvest"; recovery: links to the shop or the Honey tab.

## Emotional experience and pacing

- **Before:** curiosity and a little awe at a colony you cannot fully see inside.
- **During:** calm inspection work punctuated by a mite count, a swarm or a contract deadline that demands a decision.
- **After:** satisfaction when honey posts; tenderness and a lesson when a colony is lost to winter.
- **Peak and ending:** the first full honey sale is the peak; the winter-loss recap is the ending. Remove the feeling of randomness: every loss names the cause (mites, stores, queen) and the choice that could have changed it.

## Juice and feedback moments

- **Honey harvest** (level 2): the super gauge fills and the lot card settles on kg, grade and moisture; reduced motion: final numbers with a 150 ms highlight; sound: a soft hum, opt-in.
- **Queen found during inspection** (level 1): the queen chip lights once with her age; reduced motion: static chip; sound: none.
- **Contract secured** (level 3, milestone): the field seam and the reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Winter loss** (level 2): a quiet card with the cause and the stores left; reduced motion: static card; sound: one low note, opt-in. Levels follow `juice.ts:8-12`.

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
- [ ] No raw tool name, JSON or id appears on the apiary surface; hives, lots and buyers are pickers labelled by strength, grade and channel.
- [ ] Every number (mites per 100 bees, kg honey, withdrawal days, hives, fee) is bounded, unit-labelled and defaulted where safe; a missing mite count says "not inspected", never 0.
- [ ] The treat, harvest and contract dialogs show the deal - cost, withdrawal, lot or fee, cash after - before confirm, and end in an in-dialog receipt.
- [ ] With the treat dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the extraction-versus-harvest distinction: planning an extraction creates no lot, and only the Evening harvest mints one.

## Core dependencies (out of scope)

- Colony growth, Varroa cost and efficacy, bloom bonuses, forage factors, honey grade and oversupply are engine calibration; the UI displays their outputs.
- Honey, colony and pollination prices and buyer-channel rules are catalog/engine truth.
- The Evening harvest gate, honey holds and contract reservation are engine rules; the UI surfaces their state and reasons.
- If the engine cannot produce an apiary-only margin, the recap shows an honest unavailable state instead of a UI estimate.
