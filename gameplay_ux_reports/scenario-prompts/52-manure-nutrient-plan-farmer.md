# Manure desk - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Manure desk already has Storage, Compost, Land return and Compliance tabs with fill gauges, overflow warnings, MMP state, fees, deadlines, penalty history, a pollution rider and a guided spread wizard that previews nutrients, setbacks and winter status and lets a violation be recorded deliberately; but there is no application map, no lb converter, no field-need bounded rate, no P-index or construction review, no deadline strip with per-item amounts, and no receipt.

## What the prompt asks for

- Stay permitted: hold an MMP above the animal-unit threshold, pay fees on time, never miss a deadline.
- Store safely: pits, lagoons and stockpiles with fill levels that never overflow.
- Spread legally: setbacks, weather rules and field nutrient needs, and know when a spread is a violation.
- Return nutrients: finished compost applied through the soil path so the herd feeds the crops.
- Haul the surplus at honest freight-derived prices.
- See the cost of compliance across the season: fees, penalties, haul costs and nutrient value.
- Screens: Manure desk with a Storage card, MMP card, Application map, Compost card and Deadlines strip; suggestion cards; journal and inbox.
- Controls: field picker with its nutrient need, kg bounded by need and stock with the lb converter and a default recommended rate, method and incorporation pickers, facility type picker with a bounded capacity, report type picker with the engine fee.
- Feedback: fee and cap, nutrients per field, setback required versus available, winter-ban exposure, haul cost or sale price and compost readiness before commitment; journal line, storage change, field change and cash line after; warnings for near-full storage, banned period, setback breach, unfiled update, overdue soil test.
- Honest limits: labour, machinery and spreading costs are not modelled and the dialog must say so; a winter spread is a recorded violation, not a hard block.
- In-dialog receipt per spread, filing and compost application with "Spread another"; the deal block and receipt repeat the same numbers.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Storage card: fill %, capacity, days to full, overflow warning | yes | partial | no | `FacilityCard` gauge and figures, full-in estimate, spill fine, freeboard (`manure-desk.tsx:272-275`); desk-level overflow alert (`:1254-1285`); empty state (`:413`) |
| MMP card: AU versus threshold, filed, fee, deadlines | partial | partial | no | `CompliancePanel` with filed badge, update due/overdue, AU meter against the server threshold, fee lines, anniversary month (`manure-desk.tsx:721-857`; meter `manure-plan.ts:272-293`) |
| "Simulation only - nothing is submitted" note | no | no | no | No such note in `manure-desk.tsx`; only the tool registry description says it (`compliance.ts:487`) |
| Application map with setback rings | no | no | no | No map surface; setbacks are typed metres in the wizard (`manure-spread-wizard.tsx:84-94`) |
| Spread dialog: field, herd, storage, kg bounded by need and stock | partial | partial | no | Field/herd/storage pickers (`manure-spread-wizard.tsx:48-59`); tonnes bounded 1-500 with quick chips, not by field need or storage (`:256-281`) |
| lb/kg converter and recommended rate default | no | no | no | Tonnes only, with a note "1 t = 1,000 kg" (`manure-spread-wizard.tsx:282-284`) |
| N-P-K gross and available | partial | partial | no | `nutrientPreview` shows N, P2O5, K2O as estimates per unit and total (`manure-plan.ts:372-390`; wizard `:72-81`, `:167-186`); no available-versus-gross split |
| Setback required versus available | partial | partial | no | Manual distance entry with 30 m water / 90 m house rules and pass/fail (`manure-plan.ts:405-427`); field record publishes no setbacks (`manure-spread-wizard.tsx:314-319`) |
| Winter rule: allowed but a violation | yes | partial | no | Snow/frozen warnings (`manure-plan.ts:453-465`); "Apply anyway - the engine reduces efficacy and records a violation" (`manure-spread-wizard.tsx:356-372`) |
| Compost: age, cure, feedstock, apply only when ready | yes | partial | no | Windrow cards with turns, cure days, temperature, feedstock and finished kg; Apply shown only when ready (`manure-desk.tsx:469-620`) |
| Haul with destination, freight or sale price | partial | partial | no | Haul button prefills `manage_manure action=haul` with the facility (`manure-desk.tsx:281-320`); destination and price live in the generic form |
| Deadlines strip with days, amount and enabling button | partial | partial | no | Deadlines and duties listed with days left when published (`manure-desk.tsx:1000-1090`), but "Interval, last done, cost and penalty: not published for this duty" (`:1064-1066`); no strip with per-item amounts |
| Fee amount with its cap | partial | partial | no | Annual fee charged and late penalty shown (`manure-desk.tsx:779-793`); "Fee quote" marked not published (`:795-798`) |
| Season view of fees, penalties, haul and nutrient value | partial | no | no | Penalty history by year and fines from the ledger (`manure-desk.tsx:1088-1145`); no nutrient-value or haul-cost summary |
| Receipt per spread, filing, compost application | no | no | no | The wizard ends by opening the generic application form (`manure-spread-wizard.tsx:119-148`); the generic dialog has a receipt (`action-dialog.tsx:443-457`) but no manure block |
| Empty states | yes | yes | no | Storage, compost and land-return empty copy (`manure-desk.tsx:413`, `:496`, `:650`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No application map: the field is a text list in the wizard (`manure-spread-wizard.tsx:194-207`), so setback rings and manure history per field are invisible.
- No lb/kg converter and no recommended-rate default; the amount is tonnes 1-500 with quick chips (`:256-281`), not bounded by what storage holds or what the field needs.
- No available-versus-gross nutrient split; `nutrientPreview` returns one estimate per nutrient (`manure-plan.ts:372-390`).
- No P-index or soil-test cadence surfaced, though the engine models them (`manure-management.ts:78`, `:90`, `:171`).
- No construction-review action: the card only says the status tool reports whether a review applies (`manure-desk.tsx:844`).
- No "simulation only" reassurance on the MMP card; a student could think a filing reaches an agency.
- No fee cap and no fee quote; the annual fee badge shows what was charged, not the minimum and cap.
- The AU threshold meter uses the last filing's animal-unit capacity (`manure-desk.tsx:760-775`) and never shows the live herd beside it, so "the greater of design capacity and live herd" cannot be checked.
- The deadline rows lack amounts and enabling buttons and say cost and penalty are not published (`:1064-1066`).
- No season cost view: penalty notices and ledger fines are listed, but haul cost, nutrient value and fee totals are not reconciled.
- No receipt that repeats the storage delta, field nutrient delta and fee or cash line.

## Proposed UX

- **Manure desk** keeps its four tabs but gains a **header strip**: AU versus threshold, storage worst fill with days to full, next deadline with days and amount, MMP filed state, unpaid fee. Each is a number with a unit and an icon-plus-word state.
- **Storage tab:** the facility cards stay; add a tank text alternative with the same numbers, and put Haul / Spread beside the fill so the overflow warning's fix is in the same card. A new facility is a picker of storage kinds with a plain description, a capacity field in kg with a sensible default and the overflow fine shown before confirm.
- **Application map (new, replaces the text field list in the wizard):** fields shaded by application history with setback rings around water, wells and dwellings; selecting a field shows nutrients applied last year and the next safe rate. At 360 px the map becomes a field list with the same rings as text ("setback 18 m of 30 m required").
- **Spread dialog:** field picker carrying its N need; amount in kg with a lb toggle (1 kg = 2.205 lb) bounded by field need and storage stock and defaulted to the recommended rate; method and incorporation pickers; a check block with setback required versus available, winter rule, agronomic cap, N-P-K gross and available; a violation banner that says "allowed, but a violation - reduced efficacy and inspection risk", with the deliberate opt-in separated from the confirm.
- **Compliance tab:** separate the mandatory MMP card from any synthetic N-plan readout, each named differently, with the "simulation only - nothing is submitted to an agency" line on the MMP card. Fees show amount, minimum and cap when the engine quotes them; construction review is a card row with its action.
- **Deadlines strip:** every obligation as a row with days remaining, amount and an enabling button; a late item becomes a penalty row with the percentage and cap in words.
- **Compost tab:** windrow card with age, cure progress, feedstock used and Apply only when cured, routed through the soil-amendment path with a link to the field nutrient card.
- **Season summary:** fees, penalties, haul cost and nutrient value applied, with a line per source and a total.
- **Receipt:** each spread, filing and compost application ends on a receipt - nutrients delivered (gross and available), storage change, field pool change, fee or cash line - with "Spread another".
- **Primary flow:** check storage -> spread legally -> file the MMP -> cure and apply compost -> haul the surplus -> clear the deadlines.

## Data and server needs

- Extend `ManureDeskView` (`protocol.ts:2548-2595`) with: live animal units beside the last-filing capacity, fee quote with minimum and cap, per-deadline amount and enabling tool, field nutrient need and setback distances, P-index and soil-test due, construction-review applicability.
- Project setback metres per field (water, well, dwelling) so the wizard stops asking the player to type them.
- Expose gross and available N-P-K per application, and a recommended rate per field.
- Expose storage inflow and the daily level projection, or keep the honest "days to full is an estimate" label (`manure-desk.tsx:300-302`).
- Add a season aggregation of fees, penalties, haul proceeds or cost and applied nutrient value.
- Keep the violation record in the application row (`setbackBreach`, `protocol.ts:2533`) as the single source for the map history.

## Accessibility

- Keyboard path: farm map -> Manure desk -> tab -> card action -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:217-230`).
- No colour-only compliance state: each row carries a word (due, late, filed) and an icon.
- Units everywhere: kg and lb, tonnes, m, kg N, $ - with a converter next to every input.
- Storage tanks get a text alternative with the same numbers; the map gets a list view.
- Reduced motion stops the fill animation; figures are final.
- 8th-grade copy; animal units, setback, incorporation, P-index and MMP are explained on first use (AU at `glossary.ts:243`, setback at `:591`).
- At 360 px the storage cards, application map and deadline strip stack without horizontal overflow; the kg/lb converter and buttons keep 44 px targets; axe is clean with the application dialog open.
- Each deadline row's accessible name carries the days remaining and amount in words ("MMP update, 12 days, $250"), matching the visible row.

## Player mental model and learnability

- **Prerequisites:** manure contains nutrients; large operations need permits; spreading too close to water is bad; winter spreading is restricted.
- **Likely misconception:** spreading anywhere is good for the field. The map must show that too much, too close or too late is a violation - and that the MMP is a legal document, not a note.
- **First success:** one legal spread where the setback ring turns from fail to pass and the field nutrient pool rises.
- **Teaching order:** storage fill, then a legal spread, then the MMP filing, then compost, then hauling, then deadlines.
- **Safe practice:** practice mode with a small pit and one field; an application is previewed with its checks before it posts, and a filing is confirmed with its fee.

## Usability risks

- **A winter spread is assumed to be blocked** - prevention: the dialog says it is allowed but is a violation with reduced efficacy and inspection exposure; recovery: the record shows in the journal and the map history.
- **The AU threshold is read from the herd only** - prevention: the card shows design capacity and live herd with which one governs; recovery: the card explains the rule.
- **The synthetic N-plan readout is mistaken for the mandatory MMP** - prevention: two clearly separate cards with different names and a note on which is mandatory; recovery: the MMP card links to the filing action.
- **A fee is trusted without its cap** - prevention: the fee row shows the amount and the cap; recovery: the ledger line is linked from the deadline strip.
- **A setback typed by the player is trusted as measured** - prevention: the field record's distance is used when published and typed values are labelled "as entered"; recovery: the engine re-checks at application.
- **The application preview is read as the settled nutrient credit** - prevention: the preview says estimates and the engine records the application (`manure-spread-wizard.tsx:175`); recovery: the receipt shows the posted values.

## Emotional experience and pacing

- **Before:** the weight of a big herd and a regulatory calendar.
- **During:** purposeful work - checking levels, choosing fields, turning compost - with the occasional jolt of a deadline.
- **After:** relief when the plan is filed and the pit is down; quiet pride when compost goes back to a field.
- **Peak and ending:** the peak is a filed plan plus a legal spread in the same week; the ending is the season summary of fees, penalties, haul costs and nutrient value. Remove arbitrariness: a penalty always has a visible cause and a visible next step.

## Juice and feedback moments

- **Storage drops after a spread** (level 2): the tank level falls to the settled number and the field nutrient chip rises; reduced motion: final values; sound: none.
- **MMP filed** (level 2): the filing row stamps "filed" and the next deadline appears; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Compost cured** (level 2): the windrow card turns to "ready to apply" with the feedstock summary; reduced motion: static card; sound: none.
- **Deadline cleared** (level 1): the strip row closes with the amount paid; reduced motion: static row; sound: none.

## Open questions

- Should winter spreading be a hard block in a beginner scenario and free will only later?
- Does the plan feel like a chore unless the player sees the fields benefit from it?
- How much of the P-index and soil-test cadence should be surfaced rather than summarized by the plan status?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Storage shows fill, inflow and days to full, and an overflow warning before the charge.
- [ ] The MMP card separates mandatory filing from the synthetic N-plan readout and states it is simulation-only.
- [ ] Every spread checks setback and winter rules and states clearly when it is a violation rather than a block.
- [ ] Nutrients delivered are shown gross and available, in kg and lb.
- [ ] Compost can only be applied when cured, through the soil-amendment path.
- [ ] Late penalties show their percentage and cap in words.
- [ ] Fields, facilities and herds are pickers; no raw id or tool name appears on the Manure desk.
- [ ] Manure kg is bounded by stock and field need with a lb converter, and defaults to the recommended rate.
- [ ] The spread preview shows setback required versus available, winter-rule status and the violation banner before confirm.
- [ ] The storage and field deltas appear on the receipt.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the winter-spread violation record.

## Core dependencies (out of scope)

- The animal-unit threshold, fee schedule, penalty rates and anniversary cadence are engine/catalog truth (`manure-management.ts`).
- Manure nutrient content, volatilization, setback metres and winter-ban dates are engine models.
- Storage inflow, overflow accounting and compost curing are engine rules run at Night.
- Field nutrient uptake and yield response flow through the general soil engine.
