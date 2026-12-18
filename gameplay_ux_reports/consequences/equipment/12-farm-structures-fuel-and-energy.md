# Farm structures, fuel and energy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/12-farm-structures-fuel-and-energy.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and stronger than the old report suggested. The power panel is a real instrument: it reads the authoritative `desks.infrastructure.power` seam, shows outage days, kW load, generator fuel and reserve hours, says "Not published" when a field is absent, and compares automation load to generator capacity (`power-panel.tsx:144-223`). The Security desk shows structure resale, storm damage and flood protection with honest withholding notes (`security-desk.tsx:344-407`), and greenhouse climate cards exist (`field-desk.tsx:281-362`). The notable new finding is that there is no Homestead desk: these assets are split across Security and Water & Energy, and the repair/protect dialogs deliberately have no per-asset damage-and-NAV receipt (`security-desk.tsx:403`) — the prompt's central "deal before commitment, receipt after" is an acknowledged gap, not a hidden one.

## What the prompt asks for

- Baseline: barn, machine shed, grain bin, fuel tank, water system and fence with condition and resale; greenhouse/high-tunnel/nursery/cold-frame kinds; solar/wind/digester/generator with power state and fuel reserve.
- Limits: 2,000 sq ft barn, 3,000 sq ft shed, 1,000 bu bin, 2,000 L tank, 40 ac fence, per-implement lay-up cover and installed automation load in kW.
- First effect: storm-damaged roof, reserve below the line, a grid outage with automation dependent on it, a greenhouse climate fault.
- Compound: condition decay, spoilage of stored contents, reserve depletion, outage hours and repair/decommission debt.
- Spread: a failed bin spoils grain, a leak reaches machines/workers, an outage stops irrigation/cooling/milking, a broken fence lets livestock out.
- Persistence: condition, storm/flood stamps, spoilage, contamination, outage debt and fuel grade after the year boundary.
- First-warning cards: storm forecast, low reserve, leak, outage, fence gap — cause, ids, deadline, action.
- Recovery once and bounded: repair/rebuild, protect, clean up, refuel/correct grade, service generator, replace.
- Buyer parity: stored products downgraded or refused; structures and assets sell distressed.
- Deal before commitment: repair/protect/fuel dialogs show cost, parts, condition gain, litres × price, round cost and cash before → after; an unknown value reads "not published", never 0.
- In-dialog receipt with settled condition, reserve, power state and contents saved or lost, with "Do another".
- Accessibility: 360 px fuel board and power panel, 44 px delivery/shed-load/generator controls, axe clean in the outage dialog, and reserve-vs-load readable without the gauge.

## Current UX support

Legend: yes = named surface; partial = generic value/action; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Single Homestead desk with structure cards and condition/resale | partial | partial | no | No Homestead desk; structures on Security `src/_astro/src/components/game/security-desk.tsx:344-407` and Equipment `src/_astro/src/components/game/equipment-desk.tsx:60` |
| Structure condition, resale, storm/flood stamps | partial | partial | no | `stormDamagePct`, resale and protection labels `security-desk.tsx:344-374`; honest limit note `:403,407` |
| Fuel board: tank level, 2,000 L capacity, reserve line, grade | partial | partial | no | Fuel readouts and reserve estimate `src/_astro/src/components/game/power-panel.tsx:76-89,336-385`; curated `refuel` `src/_astro/src/game/action-catalog.ts:1542` |
| Power panel: load vs backup, outage days, reserve hours | yes | partial | no | `powerSeamReadout` `src/_astro/src/game/power-plan.ts:119`; render `power-panel.tsx:144-223`; load-vs-generator warning `:203-212` |
| "Not published" for missing power/fuel values | yes | partial | no | `power-plan.ts:115-117`; `power-panel.tsx:144-145,184-197,226-227` |
| Repair / protect / refuel curated actions | yes | yes | no | `refuel` `action-catalog.ts:1542`; protect/sandbag `:1564`; `sell_power` `:1272`; `sell_structure` `:2503` |
| Repair/protect deal with condition gain and cash before → after | no | no | no | Security desk states no preview is projected `security-desk.tsx:403`; receipt stage generic `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| Contents saved or lost itemised per structure | no | partial | no | "produce held in a cold store is not itemised per structure" `security-desk.tsx:407` |
| Greenhouse/high-tunnel climate card | yes | partial | no | `GreenhouseBoard` `src/_astro/src/components/game/field-desk.tsx:281-362`; `manage_greenhouse` action `:357` |
| Incident center with cleanup quote and containment | partial | partial | no | Disaster desk incidents with deadline, crew cost, loss/day and taken/remaining actions `src/_astro/src/components/game/disaster-desk.tsx:158-212` |
| Fence condition, enclosure capacity, predation band | partial | partial | no | Gate/perimeter condition cards `security-desk.tsx:593-666`; fence records in Water & Energy `src/_astro/src/components/game/water-desk.tsx:36-42` |
| Year-boundary condition and outage debt | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no storm-stamp carry line |
| Refused/discounted stored products at market | partial | partial | no | Generic sale gate `src/_astro/src/game/sale-estimate.ts:189`; no distressed-structure row |
| Settlement: repair, cleanup, fuel, energy, NAV once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; NAV on Money desk `:134` |

## Gaps

- There is no Homestead desk. Structure cards are scattered across Security (`security-desk.tsx:344-407`), Equipment (`equipment-desk.tsx:60`) and Water & Energy (`water-desk.tsx:36-42`), so a player cannot inspect the farm's fixed backbone in one place.
- The repair/protect deal is explicitly unprojected: "flood exposure settles condition at Night; no preview or per-asset damage and NAV receipt is projected" (`security-desk.tsx:403`). The prompt's cost/condition-gain/cash-before-after block has no surface.
- Contents are not itemised: "structures publish resale value only; produce held in a cold store is not itemised per structure" (`security-desk.tsx:407`), so "saved or lost" cannot be shown.
- Fuel grade and the 2,000 L capacity/reserve line are not a dedicated board; reserve is an estimate (fuel ÷ tank capacity, `power-panel.tsx:336`) and grade is not on a fuel board.
- Starting a generator and shedding load are not curated actions with a deal; the panel offers `refuel_generator` and `report_grid_outage` when available (`power-panel.tsx:152-155`), but there is no "shed non-critical load" control.
- The incident center is an advisory recap (`disaster-desk.tsx:158-212`, "a score per incident, never a grade or cash" `:158`); no cleanup quote or containment receipt is projected.
- `sell_structure` is a specialist tool (`action-catalog.ts:2503`) with no distressed-sale gate row.
- The 2,000/3,000/1,000/2,000/40 limits are not surfaced anywhere; condition and resale are, but capacity is not consistently published on the cards.
- `saleFamily` routes by unit (`grain-sale-wizard.tsx:21-40`), so a stored product sold as `lb` could be mislabelled at the market desk.

## Proposed UX

- **Entry:** keep the three desks but add a Homestead *section* on the Security desk that gathers structure cards; do not add a new top-level desk. Reuse the power panel (`power-panel.tsx`) and greenhouse board (`field-desk.tsx:349`) where they already work.
- **Structure cards:** barn, shed, bin, tank, water system and fence with condition, resale, storm/flood stamps, linked assets and a contents summary. Keep the honest "not projected" note (`security-desk.tsx:403`) until a real preview exists — never fake a condition gain.
- **Fuel board:** tank level with the capacity line, reserve marker, diesel price, current grade, delivery button and the machines that would run dry. Fuel reserve stays labelled an estimate (`power-panel.tsx:336`).
- **Power panel:** keep the existing seam readout (`power-panel.tsx:144-223`), load-vs-backup warning (`:203-212`) and "Not published" states. Add a "Shed non-critical load" control with a grouped checkbox list and a stated order.
- **Protected cultivation:** keep `GreenhouseBoard` (`field-desk.tsx:349`) and add climate fault/deadline to the weather strip and alert inbox.
- **Incident center:** reuse the disaster desk incident list (`disaster-desk.tsx:184-212`) and add a cleanup quote with containment status; keep the advisory score distinct from cash.
- **Deal and receipt:** when the engine publishes a repair/protect quote, show cost, parts, condition gain, exposure reduction, round cost and cash before → after; end in a receipt with settled condition and contents saved/lost (`action-dialog.tsx:1043,1129`). Until then keep the honest withholding note.
- **Empty state:** "The farmstead starts with a barn, shed, bin, tank, water system and fence — inspect any of them from the Homestead section."

## Data and server needs

- Publish a single structure view with kind, condition, resale, storm/flood stamps, capacity and linked contents; today resale and damage exist but capacity and contents do not (`security-desk.tsx:344-407`).
- Publish a repair/protect quote with condition gain, exposure reduction, parts, downtime and cash before → after so the deal can be shown honestly.
- Publish fuel grade and tank capacity on the fuel board; keep reserve as a labelled estimate (`power-plan.ts:77-81`).
- Publish a load-shed action with named automation groups and a stated shed order.
- Publish per-incident cleanup quotes and containment status on the disaster desk.
- Publish a distressed-sale gate for structures and stored lots.
- Redaction/privacy: fuel prices and buyer quotes are counterparty terms; only the player's own quotes are shown.

## Accessibility

- Keyboard path: Security desk → structure → action → confirm; the power panel follows the fuel board in focus order.
- Storm, outage, leak, spoilage and grade are icon plus text with numbers ("reserve 8%, outage day 2, load 14 kW of 18 kW backup") (`power-panel.tsx:175-197`).
- sq ft, bu, L, kW, % and $ use tabular figures with units.
- The fuel delivery, shed-load and generator controls are 44 px targets; the reserve-vs-load statement reads without the gauge (`power-panel.tsx:203-212`).
- At 360 px the fuel board and power panel have no horizontal overflow; axe is serious/critical clean in the outage dialog.
- Reduced motion shows the outage banner without flashing (`global.css:216`); sound is opt-in (`ui-state.ts:85`).

## Player mental model and learnability

- **Prerequisites:** structures protect things; fuel runs machines; power runs automation; storms and outages can coincide.
- **Likely misconception:** "the farm is safe between events." Show slow condition decay and reserve draw so the next storm is not a surprise.
- **First success:** protecting a bin before a storm and keeping the grain sound.
- **Teaching order:** inspect/condition → storm protection → fuel reserve and grade → outage and generator → greenhouse climate → fence and livestock → year boundary.
- **Safe practice:** practice mode; protection is priced before commit, repairs are quoted, and an outage can be rehearsed.

## Usability risks

- **A structure is believed fine because it has not failed yet** - prevention: condition and storm stamps on the card with a threshold warning; recovery: repair before the event.
- **An outage is handled by starting the generator without checking reserve** - prevention: the panel compares reserve to expected outage length (`power-panel.ts:190-227`); recovery: shed load and refuel.
- **Stored grain loss is hidden inside a bin** - prevention: the bin card shows lots inside with spoilage risk; recovery: itemise the loss when the bin is opened.
- **The generator is disabled with no reason** - prevention: the button carries its reason in text beside the service action; recovery: keep the shed-load plan one click away.
- **A fuel level is missing and reads empty or full** - prevention: show "not published — no reading" with the reserve line, never 0 L (`power-plan.ts:117`); recovery: inspection fills it and the delivery dialog refuses to guess.

## Emotional experience and pacing

- **Before:** the settled feeling of a well-kept farmstead.
- **During:** a spike of attention in a storm or outage; satisfaction in a quick, competent fix.
- **After:** relief when the contents survived; a careful reckoning when they did not.
- **Peak and ending:** the peak is a storm passing with barn, bin and fuel intact; the ending is the year-boundary condition and NAV. Remove panic — an outage is a checklist (`power-panel.tsx`), not chaos.

## Juice and feedback moments

- **Storm passes protected** (level 3, earned): structure cards settle with lower damage and contents stay bright; reduced motion: final cards; sound: distant thunder fading, opt-in (`ui-state.ts:85`).
- **Power restored** (level 2): the outage banner clears and automation chips relight in order; reduced motion: final chips; sound: a soft relay click, opt-in.
- **Fuel delivered** (level 2): the gauge rises to the settled litres and the reserve line clears; reduced motion: final gauge; sound: a pump-stop, opt-in. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- How much of the energy system should be numbers versus a simple on/off, given the power panel already shows kW and reserve hours?
- Should structures be gathered into a Homestead section or stay split across Security and Water & Energy?
- Is a multi-day outage good drama or just a pause button for a student, and how honest can the "not published" state stay?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt; where none exists, the UI says so.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Storm/flood exposure and the protection comparison are shown before the event, or honestly marked unprojected.
- [ ] Fuel reserve and grade are visible on a fuel board and at each machine.
- [ ] An outage shows which automation is at risk and whether the generator can cover it (`power-panel.tsx:203-212`).
- [ ] A failed structure's contents are itemised as saved or lost, or the gap is stated.
- [ ] Repair, cleanup, fuel and energy entries reconcile once in the ledger.
- [ ] No raw structure id appears on a player surface; the structure is named in words.
- [ ] Fuel litres, parts and repair cost are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The outage dialog is 360 px overflow-free and axe serious/critical clean, and reserve vs load reads without the gauge.

## Core dependencies (out of scope)

- Structure decay, storm/flood damage, spoilage, power, fuel burn, greenhouse climate and predation are engine models; the UI only displays them.
- Condition, capacity, energy contracts, decommission liability and settlement are engine/catalog truth.
- Per-asset damage-and-NAV previews and contents itemisation need engine projection work (`security-desk.tsx:403,407`); the UI keeps an honest unavailable state instead of inventing them.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
