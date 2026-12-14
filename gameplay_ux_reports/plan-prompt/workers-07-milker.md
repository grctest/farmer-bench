# Milker (milking and parlor care specialty) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-07-milker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Milk room card shows tank temperature, dump share, withdrawal and dairy actions, and the engine models milking cadence, parlor qualification and SCC pricing, but there is no milker chip, milking schedule, missed-milking flag, SCC readout or itemized milk check.

## What the prompt asks for

- Make the milking rhythm visible: two to three milkings a day, sized to the herd.
- Turn milk quality into cause and effect: parlor care, tank temperature, mastitis and withdrawal.
- Protect the player from a residue mistake with clear gates and a plain-language reason.
- Show that the milker specialty is a capability of a worker, not a separate wage band.
- Keep the parlor recoverable when a milker is absent, hurt or quits.
- Provide a parlor card, a milking schedule strip, a bulk tank gauge, a milk hold banner, a specialty chip and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the milker specialty | no | yes | no | `manage_workforce action=specialty` (`src/farmbench/tools/registry/workforce.ts:213-232`) over `WORKER_SPECIALTIES.milker` (`src/farmbench/engine/workforce.ts:39-45`); no Guided action, no chip |
| Milker chip on the worker and parlor | no | no | no | `specialty` is on `crewReadiness` (`src/farmbench/engine/observe-views.ts:4066`) but dropped by the workers projection (`src/_elysia/app/src/sessions/observation.ts:1049-1064`) and unused in `dairy-desk.tsx` |
| Milking schedule strip (2-3 milkings) | no | no | no | `parlourCrew` publishes `milkingsDue/Done/Missed` (`observe-views.ts:4690-4728`, projected at `observe.ts:3658`); no frontend reads it, and `dairyHerdRows` never maps it (`src/_astro/src/game/dairy-plan.ts:156-203`) |
| Run a milking / collect | partial | yes | no | `Collect products` Guided action (`src/_astro/src/game/action-catalog.ts:244-253`); `milking` care task with crew hours (`src/farmbench/engine/care.ts:134-143`); parlor operation requires the milker specialty (`src/farmbench/engine/scheduler/index.ts:270`, `:290-400`) |
| Bulk tank gauge with safe zone | yes | yes | no | `MetricGauge` with teaching bands and a disclaimer (`src/_astro/src/components/game/dairy-desk.tsx:143-162`; bands in `dairy-plan.ts:22-41`) |
| Milk hold banner with days left and sell date | partial | partial | no | Withdrawal badge and text (`dairy-desk.tsx:131-140`, `:60-77`, `:197-203`); no release date, no animals involved, no sale block on the lot |
| Missed milking shown as missed | no | no | no | Engine applies a 15% next-day cut per missed session (`src/farmbench/engine/dairy-operations.ts:170`); the UI shows nothing |
| Mastitis treatment with a guided withdrawal flow | partial | yes | no | `Treat mastitis` action (`action-catalog.ts:333-342`) over `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts:1908-1934`); no guided explanation of the hold |
| Milk check with itemized deductions | partial | partial | no | Generic product sale and settlement receipt (`settlement-desk.tsx:486-572`); SCC price bands are engine constants (`src/farmbench/engine/calibrated-livestock.ts:221-226`, `:282-311`) and never itemized on screen |
| AI parlor job view | no | no | partial | Cockpit shows a raw log and decision timeline (`src/_astro/src/islands/AIScreen.tsx:759-820`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The milker is anonymous.** The specialty, parlor qualification and qualified-crew count are computed (`observe-views.ts:4066`, `:4092-4096`, `:4690-4728`) and never shown.
- **The rhythm is missing.** `milkingsPerDay`, `milkingsToday` and `missedMilkings` exist on the herd (`src/farmbench/engine/dairy-operations.ts:156-170`) and in the observation, but the dairy desk shows only tank and product totals.
- **SCC is dropped.** It is published in `parlourCrew` and matched by `DAIRY_KEY` (`dairy-plan.ts:103`) but never read into a row, so the number that moves the milk price is invisible.
- **The hold has no date.** The player sees `2 day(s) left` but not the sell date, the animals, or a blocked sale on the lot.
- **A missed milking is silent.** No gap appears on a schedule, so the 15% yield cut arrives unexplained.
- **The specialty reads as a wage band.** There is no chip and no note that the worker's normal payroll row covers it.
- **No recovery path.** `No milker today` is not a state the parlor card can show, let alone reassign.

## Proposed UX

- **Crew card - Milkers section:** a small group with the specialty chip (`Milker: skilled` or `Milker needed: skill 0.5+`), a link to the worker, fatigue and today's milking hours. The chip is a capability, and the card says `paid at the normal crew rate`.
- **Parlor card - one per dairy herd:** today's milking blocks (`Done`, `Upcoming`, `Missed`) as a compact strip, the assigned milker chip, the tank gauge with a safe band and `cold since`, and the latest SCC as `142,000 cells/mL - Excellent` with a trend arrow. Missed blocks become a labelled gap, not a blank.
- **Bulk tank gauge:** temperature, fill level and time-to-cold; a warning band appears before milk spoils; `Chill` and `Service cooler` sit as fix links.
- **Milk hold banner:** `Milk held: antibiotic withdrawal - 2 days left, sell on day 14` with the animals involved and a `View animals` link. The milk lot shows `Held` and the sale is blocked with the same reason.
- **Milking preview:** cows, hours, expected volume, wage cost, tank temperature after, and the quality gate. One `Milk now` button.
- **Milk check ticket:** on sale, a receipt with volume, base price, SCC adjustment, dump share deduction and net. The `why` expander explains the band in one sentence.
- **Empty state:** `No milker assigned. The parlor won't run without one.` with `Assign worker`, `Hire` and `Train`.
- **Primary flow:** the parlor card says `Milking due` -> the preview shows 48 cows, 1 h, 640 L and `Tank 3.8 °C -> 4.4 °C` -> the player confirms -> the block checks off and the volume ticks into the tank -> the next block stays `Upcoming` -> the milk check itemizes the SCC adjustment at sale.

## Data and server needs

- Surface `parlourCrew` (`milkingsDue`, `milkingsDone`, `milkingsMissed`, `tankTempC`, `scc`, `withdrawalTicks`, `qualifiedCrew`) through a typed `desks.dairy` or `desks.readiness.parlor` view; today it is only in the raw observation (`src/farmbench/engine/observe.ts:3658`; `protocol.ts:955` is `unknown`).
- Extend the workers projection with `specialty` and `parlorQualified` (`observe-views.ts:4066`, `:4092-4096`).
- Map herd `milkingsPerDay`, `milkingsToday`, `missedMilkings`, `scc`, `mastitis` and `lastMilkDay` into `DairyHerdRow` (`src/_astro/src/game/dairy-plan.ts:74-203`); the engine returns them in `manage_dairy action=get_dairy_status` (`animal-care.ts:2290-2335`).
- Project the milk-hold status (`milkHoldActive`, `milkHoldUntilTick`, `milkHoldRemainingTicks`) and the treatments involved from `src/farmbench/engine/livestock-reportable.ts` via `animal-care.ts:2294-2300`.
- Itemize SCC and dump deductions on the milk sale ticket; the bands live in `calibrated-livestock.ts:221-226` and `dairy-operations.ts:282-311`.
- Add a `desks.dairy` temperature and cooler-capacity summary so the gauge does not have to guess from herd fields.

## Accessibility

- Keyboard path: parlor -> milking block -> worker picker; Esc closes the dialog and returns focus.
- Tank and quality gauges carry numbers and words (`4.1 °C, cold`) in addition to colour.
- Volume is shown in litres or gallons per Settings, with the other unit available on hover.
- Withdrawal countdowns use both a day number and a date.
- Reduced motion stops the tank gauge animation; schedule changes are announced in a live region.
- Milking blocks are large targets and reflow to a vertical list on narrow screens.

## Player mental model and learnability

- **Prerequisites:** the student knows milk needs a worker, a clean tank and healthy animals.
- **Likely misconception:** any hand can milk and any milk can be sold. The parlor needs the milker specialty, and a treated cow's milk is held until withdrawal ends.
- **First success:** assign a milker, run one milking, and see the tank gauge and volume update.
- **Teaching order:** the specialty chip, the milking schedule, the tank gauge, then withdrawal and mastitis.
- **Safe practice:** the first cow needs one milking a day, and a missed milking is recoverable if the window allows.

## Usability risks

- **Selling milk during withdrawal** - prevention: the hold banner shows the days left and the sell date, and the sale is blocked; recovery: `View animals` and wait for the release date.
- **Ignoring a warm tank** - prevention: the gauge warns before the milk spoils; recovery: `Chill` keeps the load.
- **Assuming the milker is a separate wage band** - prevention: the chip says `paid at the normal crew rate` and the payroll row is the worker's; recovery: the parlor card links to that worker.
- **Missing a milking silently** - prevention: the schedule strip shows a labelled gap; recovery: `Milk now` if the window allows.
- **Reading SCC as a score** - prevention: the number is paired with a band word and the price effect; recovery: the milk check's `why` expander explains the deduction.

## Emotional experience and pacing

- **Before:** the calm routine of the parlor and a full tank.
- **During:** rhythm and small urgencies at each milking block.
- **After:** satisfaction at a good milk check; care when an animal is treated.
- **Peak and ending:** the milk check with itemized deductions is the ending. Remove the feeling that a residue mistake is unfair.

## Juice and feedback moments

- **Milking done** (level 2): the milking block checks off and the volume ticks into the tank; reduced motion: instant values; sound: none.
- **Tank chill** (level 1): the temperature number drops into the safe band with a word label; reduced motion: same; sound: none.
- **Withdrawal hold** (level 1): the hold banner states the days left and the sell date; reduced motion: same; sound: none.

## Open questions

- Are two or three milking blocks a day a rhythm or a chore to a student?
- Does the somatic cell count number mean anything without a band word?
- Should the tank gauge show time-to-cold or only the temperature?

## Acceptance criteria

- [ ] A student can assign a milker and run a milking without reading JSON.
- [ ] The parlor refuses to run without the specialty and says exactly what is missing.
- [ ] A withdrawal hold is visible on the milk lot and blocks the sale with a reason and a release date.
- [ ] Tank temperature and somatic cell count are visible before the milk check, with their effect explained.
- [ ] A missed milking is shown as missed and its consequence is recorded.
- [ ] No screen invents a separate milker wage band.
- [ ] The result is visible in the journal/inbox and inspectable.

## Core dependencies (out of scope)

- The exact milking hours per cow, quality penalties, mastitis rolls, tank cooling curve and specialty skill floor are engine rules; the UX displays and explains them.
- The robotic milker's internal automation effects are engine-side; the UX shows its status and schedule but does not change what it does.
- Off-duty life is intentionally absent; no housing or family screens for the milker.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - **The milker is anonymous.** The specialty, parlor qualification and qualified-crew count are computed (`observe-views.ts:4066`, `:4092-4096`, `:4690-4728`) and never shown. - still open
  - **The rhythm is missing.** `milkingsPerDay`, `milkingsToday` and `missedMilkings` exist on the herd (`src/farmbench/engine/dairy-operations.ts:156-170`) and in the observation, but the dairy desk shows only tank and product totals. - still open
  - **SCC is dropped.** It is published in `parlourCrew` and matched by `DAIRY_KEY` (`dairy-plan.ts:103`) but never read into a row, so the number that moves the milk price is invisible. - still open
  - **The hold has no date.** The player sees `2 day(s) left` but not the sell date, the animals, or a blocked sale on the lot. - still open
  - **A missed milking is silent.** No gap appears on a schedule, so the 15% yield cut arrives unexplained. - still open
  - **The specialty reads as a wage band.** There is no chip and no note that the worker's normal payroll row covers it. - still open
  - **No recovery path.** `No milker today` is not a state the parlor card can show, let alone reassign. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
