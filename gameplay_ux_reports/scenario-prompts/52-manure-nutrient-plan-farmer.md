# Manure and nutrient-plan farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Manure desk already has storage gauges, MMP header badges, a compost line, related deadlines and a guided spread wizard whose preview names nutrients, setbacks and winter risk, but there is no application map with setback rings, no compost workflow, no per-facility inflow or days-to-full card, no penalty breakdown, and the wizard's confirm drops most of the checks it just previewed.

## What the prompt asks for

- Stay permitted: hold a nutrient management plan above the animal-unit threshold, pay its fees on time and never miss a deadline.
- Store safely: pits, lagoons and stockpiles with fill levels that never overflow.
- Spread legally: apply inside setbacks, weather rules and field nutrient needs, and know when a spread is a violation.
- Return nutrients: apply finished compost through the soil path so the herd feeds the crops.
- Haul the surplus at honest freight-derived prices.
- See the cost of compliance across the season: fees, penalties, haul costs and nutrient value.
- A Manure desk with Storage, MMP, Application map, Compost and Deadlines cards, suggestion cards, journal and inbox.
- An application dialog with kg/lb, method, incorporation, N-P-K gross and available, setback and winter checks, and a violation banner.
- A deadline strip where every obligation has days remaining, an amount and an enabling button, and a late item becomes a penalty row with its percentage and cap in words.
- Warnings for near-full storage, banned spreading, setback breach, an unfiled update and an overdue soil test.
- Honest limits: unmodelled labour and machinery cost are stated, not invented.
- Keyboard path, non-colour compliance state, units and converters, tank text alternatives, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Manure desk with the named cards | partial | partial | no | `manure-desk.tsx:187-469` has header badges, structures, details, related duties and quick actions; there is no Storage/MMP/Application/Compost/Deadlines card set |
| Storage card: fill %, capacity, inflow, days to full, overflow risk, haul/apply | partial | partial | no | `manure-plan.ts:45-81` gauges from records; `manure-desk.tsx:199-208,265-267` sums volume and the minimum days to full into header badges; `manure-storage.ts:124-174` status has per-facility freeboard, days to full and windrows, but no UI reads it; `gaugeFor` (`manure-desk.tsx:97-108`) renders fill only |
| MMP card: AU vs threshold, filed, fee and date, construction review, simulation-only note | partial | partial | no | Header MMP badges `manure-desk.tsx:269-277`; `manure-plan.ts:91-116` reads AU and fee from records; `get_mmp_status` (`compliance.ts:778-803`) and `get_nmp_status` (`698-777`) exist as tools; `manure-management.ts:250-267` computes effective AU as the greater of capacity and herd |
| Application map with setback rings and field nutrient history | no | no | no | No map surface; `manure-desk.tsx` has a structures list and the wizard field list (`manure-spread-wizard.tsx:151-172`); setbacks exist as distances (`manure-application.ts:560-564,573-594`) |
| Application dialog: kg/lb, method, incorporation, N-P-K gross/available, setback and winter checks, violation banner | partial | partial | no | `manure-spread-wizard.tsx:67-88` builds estimates via `manure-plan.ts:160-221`; preview `130-149`; confirm `94-112` prefills only field, herd, kg and a hardcoded incorporation method; no lb converter (`245-247` says kg), no method choice, no violation banner |
| Compost card: windrow age, curing, feedstock, apply only when cured | partial | partial | no | One text line `manure-desk.tsx:279-285` from `manure-plan.ts:126-152`; `manage_manure` supports pile/turn/apply (`manure-storage.ts:216-269`) and `applyFinishedCompost` (`984`); no UI for any of it |
| Haul or sell the surplus at freight-derived prices | partial | yes | no | `manage_manure` haul/sell (`manure-storage.ts:175-215`, `haulManure` at `746`); no desk button, and the sell price source is the catalog manure product (`175-185`) |
| Deadlines strip with days, amount, enabling button and penalty row | partial | partial | no | Related deadlines and alerts card `manure-desk.tsx:418-443` with `dutyLine` (`161-169`); penalties live in `mmpCadenceView` (`manure-storage.ts:1289-1360`) with `MMP_LATE_PENALTY_PCT`/`CAP` (`compliance.ts:566-569`) and never reach the UI |
| Overflow warning before the charge | partial | partial | no | `manure-storage.ts:1184-1195` near-capacity alert; `overflowFineCents`/`spillDays` are parsed (`manure-plan.ts:63-67`) and never rendered |
| Winter-ban and setback warnings | partial | partial | no | `manure-plan.ts:187-221` warns from field snow/frozen fields and hardcoded 30 m water / 90 m house rules; ban dates `manure-application.ts:8-9,118-130`, water-class setbacks `560-594` are engine-only |
| Empty state teaches the next action | no | no | no | `manure-desk.tsx:311-314` says "No manure or nutrient records match" |
| Keyboard, non-colour state, units, tank text alternative, reduced motion, 8th-grade copy | partial | partial | partial | Focus-trapped dialogs (`office-dialog.tsx:305`, `action-dialog.tsx:64`); badges carry words; `MetricGauge` is a labelled progress element (`game-ui.tsx:45-85`); no lb converter; reduced motion `global.css:216-232`; glossary has animal-unit, setback and compost but not MMP, P-index or incorporation |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- The guided spread previews setback and winter risk, then the confirm path forgets them: `manure-spread-wizard.tsx:98-110` prefills only `field_id`, `herd_id`, `manure_kg` and the fixed method, while `apply_manure` (`manure.ts:844-855`) accepts `hours_to_incorporation`, `water_class`, buffers, `snow_cover_cm` and `ground_frozen`.
- Storage is read from generic records, not from the authoritative status: inflow, freeboard and per-facility days to full are returned by `manage_manure status` (`manure-storage.ts:124-174`) and the desk shows only summed badges (`manure-desk.tsx:255-278`).
- The two plan surfaces are not separated: the mandatory MMP and the voluntary synthetic NMP are both tools (`compliance.ts:698-803`) but the desk has one ambiguous MMP badge and no "simulation only" note.
- No penalty row: `mmpCadenceView` computes overdue years and `overduePenaltyCents` (`manure-storage.ts:1289-1360`), and `MMP_LATE_PENALTY_PCT`/`CAP` are constants (`compliance.ts:566-569`), yet no screen states the percentage or cap in words.
- No compost workflow: pile, turn and apply are engine actions with no button, and the apply path requires `cured` (`manure-storage.ts:861-1040`).
- No application map or history: past applications are only rows in the generic records list (`manure-desk.tsx:316-355`).
- Winter ban dates and water-class setbacks are not shown; the preview's rules are a simplified frontend copy (`manure-plan.ts:187-221`).
- The empty state does not teach: no "Register a facility to track fill and spreading".
- No manure suggestion cards; `suggestions.ts` has no manure nudge.

## Proposed UX

- **Manure desk, five cards in priority order:** Storage, Plan, Application, Compost, Deadlines. One `Read status` action refreshes all five from `manage_manure status`, `get_mmp_status` and `get_nmp_status`.
- **Storage:** one tank row per facility - fill bar with kg and %, freeboard, daily inflow, days to full at current inflow, and the overflow charge labelled "if it spills"; `Haul` and `Spread` buttons sit on the row. A text alternative repeats the same numbers under the bar.
- **Plan:** two clearly named cards. `Manure management plan (required above the threshold)` shows AU from the greater of design capacity and live herd, both numbers, threshold state, fee with cap, filed state, next anniversary, construction-review state and a `Simulation only - nothing is submitted to an agency` note. `Nutrient plan (voluntary readout)` is separate and quieter, with a link to the mandatory filing.
- **Application:** a field list beside a simple map with setback rings around water, wells and dwellings; a field row shows last application, N-P-K applied and the next safe rate. The dialog takes tonnes with a live lb equivalent, method, incorporation timing, and shows N-P-K gross and available, each setback required vs available, the winter ban state with dates and a banner that says `Violation - allowed but recorded` rather than a silent block.
- **Compost:** windrow cards with age, curing days, feedstock and a turn button; `Apply` is enabled only when cured and routes through the soil-amendment path.
- **Deadlines:** one row per obligation with days left, amount, enabling button, and for a late item a penalty row in words: "10% of the fee, capped at $450".
- **Primary flow:** Storage shows 96% -> `Spread` -> field chosen with a green setback ring -> dialog previews kg, N-P-K, winter state and the violation banner -> confirm carries every checked input -> the tank falls and the field nutrient chip rises -> Deadlines updates -> the journal states the application and the setback met.

## Data and server needs

- Add a typed `desks.manure` view to `DeskViews` (`protocol.ts:931-962`) fed from `manage_manure status` (`manure-storage.ts:124-174`): facilities with level, capacity, inflow, days to full and freeboard; windrows with cured state; hauls; `mmpCadence`.
- Project `get_mmp_status` and `get_nmp_status` (`compliance.ts:698-803`) with `effectiveAnimalUnits`, both contributing numbers and the fee cap.
- Publish setback geometry (water class, distance to water, well and dwelling) on the field projection so rings are drawn from engine truth, not a frontend guess.
- Expose the winter ban dates and the variance state (`manure-application.ts:118-183`) to the application preview.
- Carry every wizard check into the `apply_manure` prefill or open the engine form with the values staged.
- Surface `mmpCadenceView.overduePenaltyCents` and the per-year penalty in the deadline row.

## Accessibility

- Keyboard path: map -> Manure tab -> card -> action -> dialog -> confirm; focus is trapped and restored (`office-dialog.tsx:305`, `action-dialog.tsx:64`).
- No colour-only compliance state: every row carries a word (due, late, filed, cured) and an icon.
- Units everywhere: kg and lb, tonnes, m, kg N, $, with a converter next to every input.
- Storage tanks have a text alternative with the same numbers; `MetricGauge` already exposes `aria-valuetext` (`game-ui.tsx:45-85`).
- Reduced motion stops the fill animation; figures are final (`global.css:216-232`).
- 8th-grade copy; animal units, setback, incorporation, P-index and MMP explained on first use, with glossary entries added.

## Player mental model and learnability

- **Prerequisites:** manure contains nutrients; large operations need permits; spreading too close to water is bad; winter spreading is restricted.
- **Likely misconception:** spreading anywhere is good for the field. The application view must show that too much, too close or too late is a violation, and that a plan is a legal document, not a note.
- **First success:** one legal spread where the setback ring turns from red to green and the field nutrient pool rises.
- **Teaching order:** storage fill -> a legal spread -> the MMP filing -> compost -> hauling -> deadlines.
- **Safe practice:** practice mode with a small pit and one field; an application is previewed with its checks before it posts, and a filing is confirmed with its fee.

## Usability risks

- **A winter spread is assumed to be blocked** - prevention: the dialog says it is allowed but a violation with reduced efficacy and inspection exposure; recovery: the journal and map history show the record.
- **The AU threshold is read from the herd only** - prevention: the plan card shows "applicability uses the greater of design capacity and live herd" with both numbers (`manure-management.ts:261`); recovery: the card explains which one governs.
- **The synthetic N-plan is mistaken for the mandatory MMP** - prevention: two cards with different names and a mandatory note; recovery: the MMP card links to the filing action.
- **A fee is trusted without its cap** - prevention: the fee row shows the amount and the cap; recovery: the deadline row links to the ledger.
- **Trust check inputs look applied when they are not** - prevention: the confirm summary repeats every value sent; recovery: the application record shows what the engine received.

## Emotional experience and pacing

- **Before:** the weight of a big herd and a regulatory calendar.
- **During:** purposeful farm work - checking levels, choosing fields, turning compost - with the occasional jolt of a deadline.
- **After:** relief when the plan is filed and the pit is down; quiet pride when compost goes back to a field.
- **Peak and ending:** the peak is a filed plan plus a legal spread in the same week; the ending is the season summary of fees, penalties, haul costs and nutrient value. Remove arbitrariness: a penalty always has a visible cause and a visible next step.

## Juice and feedback moments

- **Storage drops after a spread** (level 2): the tank level falls to the settled number and the field nutrient chip rises; reduced motion: final values; sound: none.
- **MMP filed** (level 2): the filing row stamps filed and the next deadline appears; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Compost cured** (level 2): the windrow card turns to ready-to-apply with the feedstock summary; reduced motion: static card; sound: none.
- **Deadline cleared** (level 1): the strip row closes with the amount paid; reduced motion: static row; sound: none.

## Open questions

- Should winter spreading be a hard block in a beginner scenario and free will only later?
- Does the plan feel like a chore unless the player sees the fields benefit from it?
- How much of the P-index and soil-test cadence should be surfaced versus summarized by the plan status?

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

## Core dependencies (out of scope)

- The animal-unit threshold, fee schedule, penalty rates and anniversary cadence are engine/catalog truth.
- Manure nutrient content, volatilization, setback metres and winter-ban dates are engine models.
- Storage inflow, overflow accounting and compost curing are engine rules run at Night.
- Field nutrient uptake and yield response flow through the general soil engine.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - The guided spread previews setback and winter risk, then the confirm path forgets them: `manure-spread-wizard.tsx:98-110` prefills only `field_id`, `herd_id`, `manure_kg` and the fixed method, while `apply_manure` (`manure.ts:844-855`) accepts `hours_to_incorporation`, `water_class`, buffers, `snow_cover_cm` and `ground_frozen`.
  - Storage is read from generic records, not from the authoritative status: inflow, freeboard and per-facility days to full are returned by `manage_manure status` (`manure-storage.ts:124-174`) and the desk shows only summed badges (`manure-desk.tsx:255-278`).
  - The two plan surfaces are not separated: the mandatory MMP and the voluntary synthetic NMP are both tools (`compliance.ts:698-803`) but the desk has one ambiguous MMP badge and no "simulation only" note.
  - No penalty row: `mmpCadenceView` computes overdue years and `overduePenaltyCents` (`manure-storage.ts:1289-1360`), and `MMP_LATE_PENALTY_PCT`/`CAP` are constants (`compliance.ts:566-569`), yet no screen states the percentage or cap in words.
  - No compost workflow: pile, turn and apply are engine actions with no button, and the apply path requires `cured` (`manure-storage.ts:861-1040`).
  - No application map or history: past applications are only rows in the generic records list (`manure-desk.tsx:316-355`).
  - Winter ban dates and water-class setbacks are not shown; the preview's rules are a simplified frontend copy (`manure-plan.ts:187-221`). - likely addressed - verify
  - The empty state does not teach: no "Register a facility to track fill and spreading".
  - No manure suggestion cards; `suggestions.ts` has no manure nudge.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
