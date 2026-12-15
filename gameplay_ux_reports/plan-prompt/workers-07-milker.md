# Milker (milking and parlor care specialty) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-07-milker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Milk room already shows the bulk-tank gauge with engine marks, a withdrawal and milk-hold readout, SCC and mastitis counts, and a full sale gate, but the milking rhythm itself (due, done, missed) is buried on the herd page, there is no schedule strip, and a warm tank or missed milking gets no consequence receipt.

## What the prompt asks for

- The milking rhythm visible: two to three milkings a day, sized to the herd.
- Milk quality as cause and effect: parlour care, tank temperature, mastitis and withdrawal.
- Protection from a residue mistake with clear gates and a plain-language reason.
- A specialty shown as a capability of a worker, not a separate wage band.
- A parlor recoverable when the milker is absent, hurt or quits.
- A parlor card with sessions in done/upcoming/missed states, a schedule strip with labelled gaps, a tank gauge with a safe zone and "cold since", a hold banner with a sell date and a specialty chip.
- A missed milking always shown as missed, never silently skipped.
- A milking and sale receipt with volume, temperature, quality delta and money lines.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the milker specialty | partial | partial | no | `workerSpecialty` offers `Milker` (`src/_astro/src/game/action-fields.ts:166-172`) through `manage_workforce` (`:649-650`); the worker card shows `specialty milker` in plain text (`people-desk.tsx:326-329`); no skill-floor explanation |
| Milking schedule (due / done / missed) | partial | partial | no | `parlourCrew` publishes `milkingsDue`, `milkingsDone`, `milkingsMissed` (`src/farmbench/engine/observe-views.ts:5363-5390`; `src/_elysia/app/src/protocol.ts:4217`); they render only on the herd page (`animals-desk.tsx:1099-1110`), not on the Milk room |
| Parlor card with sessions | partial | partial | no | Milk room per herd shows tank, dump share, lactation, calving, health, SCC, mastitis, qualified crew and next step (`dairy-desk.tsx:111-301`); no session blocks, no done/upcoming/missed strip |
| Milking schedule strip with labelled gaps | no | no | no | No schedule component exists; `milkingsPerDay` is only a field name in the dairy detector (`src/_astro/src/game/dairy-plan.ts:176`) |
| Bulk tank gauge with safe zone | partial | partial | no | `MetricGauge` on a 0-20 °C display scale with teaching bands (`dairy-desk.tsx:160-174`) and the engine marks `target`, `safe max`, `full dump` (`dairy-plan.ts:49-82`); no "cold since" time and no time-to-cold |
| Tank too warm warning with a chill verb | partial | partial | no | The band word and tone show (`dairy-desk.tsx:24-29, 160-166`); `manage_dairy` actions are filtered (`:41-55`) but no `Chill now` prompt or consequence line appears |
| Withdrawal hold banner with sell date | partial | partial | no | Withdrawal badge and text (`dairy-desk.tsx:135-144, 269-275`), hold row with days left (`:247-254`), sale-gate block (`dairy-plan.ts:420-447`); a release date is never shown, only days remaining |
| Sale gate with reason and remedy | partial | partial | no | `SaleGateBanner` over `milkSaleGate` (`dairy-desk.tsx:147-152`; `dairy-plan.ts:398-499`): standstill, quarantine, withdrawal, milk hold, cold chain, buyer test, each with a status and remedy link |
| SCC with trend and band word | partial | partial | no | `SCC` shows `Not reported` or `N cells/mL` (`dairy-desk.tsx:209-214`); a null reading reads `not published` on the herd page (`animals-desk.tsx:1112-1115`); no trend arrow and no band word |
| Mastitis treatment and milk withholding | partial | partial | no | Mastitis cases count (`dairy-desk.tsx:215-220`), treatment clocks on the herd page (`herd-plan.ts:1692-1730`), withdrawal gate blocks the sale (`dairy-plan.ts:420-428`); no treat flow from the Milk room |
| Sell milk with quality deductions | partial | partial | no | Sale actions open from the Milk room (`dairy-desk.tsx:277-299`); the gate is visible, but the sale preview with deductions is the generic action dialog, not a dairy-specific ticket |
| Specialty is not a separate wage band | yes | yes | no | The specialty renders as a chip and the worker keeps one payroll row (`people-desk.tsx:326-337`; payroll table `:1099-1155`); no milker wage line exists anywhere |
| Recover when the milker is absent | partial | partial | no | `qualifiedCrew` and `enablingTool` show on the row (`dairy-desk.tsx:221-267` from `dairy-plan.ts:275-278`); coverage gaps list injury on the People desk (`crew-plan.ts:629-663`); no `No milker today` parlor state with reassignment |
| Robotic milker as an automation card | partial | partial | no | Automation assets exist in the engine; the Equipment desk shows machine records (`equipment-desk.tsx:56-70`); no milker-specific automation card with schedule and status |
| Empty state | partial | partial | no | `No milking herd yet. Buy dairy cattle in the Shop; bind a bulk tank before the first milking.` (`dairy-desk.tsx:21-22`); no `Assign a worker` invitation |
| AI cockpit parlor job view | no | no | no | `AIScreen` is a job launcher with log and timeline (`src/_astro/src/islands/AIScreen.tsx:1-120`); no milking, tank or quality view |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The milking rhythm is not on the Milk room.** Due/done/missed counts exist (`observe-views.ts:5363-5390`) but render only on the herd page (`animals-desk.tsx:1099-1110`), so the parlor card cannot say `Milking due` or `1 of 2 done`.
- **No schedule strip.** There is no day timeline with milking blocks and no labelled gap for a missed block.
- **A warm tank has no urgency.** The gauge and band words exist (`dairy-desk.tsx:160-174`) but no `Chill now or the load is docked` line and no time-to-cold.
- **Withdrawal has days left, not a date.** The gate detail is `2 day(s) left` (`dairy-plan.ts:425-427`); the prompt asks for a date the player can plan around.
- **SCC has no trend or band word.** A number is printed or `Not reported` (`dairy-desk.tsx:209-214`); a student cannot tell a good number from a bad one.
- **No milking receipt.** Each milking ends as a journal line at best; there is no receipt with volume into the tank, temperature, quality delta and money.
- **No missed-milking consequence.** A missed count shows on the herd page but the yield and mastitis consequence is never stated and no `Milk now` recovery exists.
- **The empty state lacks the worker invitation.** It names cattle and a tank (`dairy-desk.tsx:21-22`) but not `Assign a worker`.

## Proposed UX

- **Dairy parlor card (Milk room):** today's sessions with `done`, `upcoming` and `missed` states, the assigned milker chip, a tank gauge with safe zone and `cold since`, SCC with a trend arrow and band word, and one primary verb for the next due session.
- **Milking schedule strip:** a day timeline with two or three blocks sized from the herd; a missed block becomes a labelled gap (`Missed 06:00 - yield dropped`), not an empty space.
- **Milking preview:** cows, hours, expected volume, wage cost, tank temperature after and any quality gate, then `Milk now`.
- **Milking receipt:** volume into the tank, temperature, quality delta and the money lines, with `Do another` and `Done`; a missed milking's receipt states the yield loss instead of closing silently.
- **Hold banner:** `Milk held: antibiotic withdrawal - 2 days left, sellable day 14` with the animals involved and a `View animals` link.
- **Sale preview:** volume, quality deductions itemised and the net price before `Sell`.
- **Roster card line:** `Milker: skilled` or `Milker needed: skill 0.5+` with a link to the worker, and `No milker today` when the parlor is uncovered, plus `Assign a worker` and `Hire`.
- **Primary flow:** the parlor says `Milking due` -> assign the rested milker -> preview volume and tank after -> milk -> receipt ticks the block and the volume into the tank -> a treated cow raises the hold banner -> the sale gate blocks until the release day.
- **Empty state:** `No milker assigned. The parlor won't run without one.` with `Assign a worker`.

## Data and server needs

- Project `milkingsDue`, `milkingsDone`, `milkingsMissed`, `withdrawalTicks` and `tankTempC` from `parlourCrew` into the dairy readout the Milk room uses; `dairyHerdRows` currently drops them (`dairy-plan.ts:272-278`; `observe-views.ts:5363-5390`).
- Publish the hold release date, not only days remaining (`dairy-plan.ts:296-306` reads `daysRemaining`).
- Publish tank cooling rate or time-to-cold (`coolerCapacityCPerTick` is detected by `dairy-plan.ts:176` but never read).
- Add the milking and sale receipts from the tool result (`manage_livestock` collect response; `sell_direct`).
- Add a missing-SCC state distinct from a zero reading, and a band word beside it (`glossary.ts:231-238` defines SCC).
- Add an AI job event kind for milking decisions (`src/_elysia/app/src/protocol.ts` job events; `AIScreen.tsx`).

## Accessibility

- Keyboard path: parlor -> milking -> worker picker; Esc closes the dialog and returns focus.
- Tank and quality gauges carry numbers and words (`4.1 °C, cold`) as well as colour (`dairy-desk.tsx:160-174` is the model).
- Volume shows litres or gallons per Settings, with the other unit on hover.
- Withdrawal countdowns use both a day number and a date.
- Reduced motion stops the tank gauge animation; schedule changes are announced in a live region.
- Milking blocks are large targets and reflow to a vertical list on narrow screens.
- At 360 px the schedule strip and tank gauge stack with no horizontal overflow, and the hold banner keeps its sell date visible.

## Player mental model and learnability

- **Prerequisites:** the student knows milk needs a worker, a clean tank and healthy animals.
- **Likely misconception:** any hand can milk and any milk can be sold. The parlor needs the milker specialty (`action-fields.ts:166-172`) and a treated cow's milk is held until withdrawal ends (`dairy-plan.ts:420-428`).
- **First success:** assign a milker, run one milking, and see the tank gauge and volume update.
- **Teaching order:** the specialty chip, the milking schedule, the tank gauge, then withdrawal and mastitis.
- **Safe practice:** the first cow needs one milking a day, and a missed milking is recoverable if the window allows.

## Usability risks

- **Selling milk during withdrawal** - prevention: the hold banner shows days left and the sell date, and the sale is blocked; recovery: `View animals` and wait for the release day.
- **Ignoring a warm tank** - prevention: the gauge warns before the milk spoils; recovery: `Chill` keeps the load.
- **Assuming the milker is a separate wage band** - prevention: the specialty chip and the worker's one payroll row; recovery: the parlor card links to the worker.
- **Missing a milking silently** - prevention: the strip shows a labelled gap; recovery: `Milk now` when the window allows.
- **An SCC with no reading read as 0** - prevention: `No reading yet` with the next sample date, never 0; recovery: run a sample.
- **`Milk now` disabled with the reason only in a tooltip** - prevention: the button states `Window closed` or the fatigue reason with the next window; recovery: `Adjust schedule`.

## Emotional experience and pacing

- **Before:** the calm routine of the parlor.
- **During:** rhythm and small urgencies at each milking block.
- **After:** satisfaction at a good milk check; care when an animal is treated.
- **Peak and ending:** the milk check with itemised deductions is the ending. Remove the feeling that a residue mistake is unfair.

## Juice and feedback moments

- **Milking done** (level 2): the block checks off and the volume ticks into the tank; reduced motion: instant values; sound: none.
- **Tank chill** (level 1): the temperature drops into the safe band with a word label; reduced motion: same; sound: none.
- **Withdrawal hold** (level 1): the banner states days left and the sell date; reduced motion: same; sound: none.

## Open questions

- Are two or three milking blocks a day a rhythm or a chore to a student?
- Does the SCC number mean anything without a band word?
- Should the tank gauge show time-to-cold or only the temperature?

## Acceptance criteria

- [ ] A student can assign a milker and run a milking without reading JSON.
- [ ] The parlor refuses to run without the specialty and says exactly what is missing.
- [ ] A withdrawal hold is visible on the milk lot and blocks the sale with a reason and a release date.
- [ ] Tank temperature and SCC are visible before the milk check, with their effect explained.
- [ ] A missed milking is shown as missed and its consequence is recorded.
- [ ] No screen invents a separate milker wage band.
- [ ] An unread SCC shows `No reading yet`, never 0, and every volume and temperature carries its unit.
- [ ] The milking and sale dialogs show volume, tank temperature after, quality deductions and net before confirm, and end in a receipt.
- [ ] `Milk now` and `Sell milk` are never disabled without a written reason and next action.
- [ ] Parlor card and dialogs are axe clean, keyboard complete with Escape and focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: withdrawal blocks the sale with the release date, and a missed milking is shown as missed with its consequence.

## Core dependencies (out of scope)

- Exact milking hours per cow, quality penalties, mastitis rolls, the tank cooling curve and the specialty skill floor are engine rules; the UX displays and explains them (`observe-views.ts:5363-5390`; `dairy-plan.ts:1-18`).
- The robotic milker's internal automation effects are engine-side; the UX shows status and schedule only.
- Off-duty life is intentionally absent; no housing or family screens for the milker.
