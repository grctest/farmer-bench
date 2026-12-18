# Milker (milking and parlor care specialty) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-07-milker.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Milk room already shows each herd's bulk-tank temperature on a gauge with engine marks and teaching bands, SCC, mastitis, milk-hold and withdrawal rows, a full sale-gate banner, and dairy actions that include emergency cooling and mastitis treatment; the milking rhythm itself (due, done, missed) is still only on the herd page's Milking tab, there is no schedule strip, no missed-milking consequence or `Milk now` recovery, no release date for a hold, no SCC band or trend, no milking receipt, and the empty state still stops at cattle and a tank without inviting a worker. The gauge does spell out the engine's dump thresholds, the herd page has a dedicated Milking tab, and the robotic milker is covered by the automation status slice with a `set_milking` rule - none of which puts the parlor's daily rhythm on the Milk room.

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
| Assign the milker specialty | partial | partial | no | `workerSpecialty` offers `Milker` (`src/_astro/src/game/action-fields.ts:170-176`) through `manage_workforce` (`:671-676`); the worker card prints `specialty milker` (`people-desk.tsx:327-329`); the 0.5 skill floor is engine-side (`workforce.ts:40`); the card shows only the specialty and any published `specialtyNote` (`people-desk.tsx:402-404`) |
| Milking schedule (due / done / missed) | partial | partial | no | `parlourCrew` publishes `milkingsDue`, `milkingsDone`, `milkingsMissed` (`src/farmbench/engine/observe-views.ts:5343-5383`; `src/_elysia/app/src/protocol.ts:3993-4007`); they render only on the herd page's Milking tab (`animals-desk.tsx:1205-1207, 2104-2105`), and `dairyHerdRows` drops them (`dairy-plan.ts:270-276`) so the Milk room cannot show them |
| Parlor card with sessions | partial | partial | no | The Milk room shows one row per herd with tank, cooler badge, dump share, lactation, calving, health, SCC, mastitis, qualified crew and next step (`dairy-desk.tsx:89-305`); no session blocks and no done/upcoming/missed states |
| Milking schedule strip with labelled gaps | no | no | no | No schedule component exists; `milkingsPerDay` appears only as a detector key (`dairy-plan.ts:173-174`) |
| Bulk tank gauge with safe zone | partial | partial | no | `MetricGauge` on a 0-20 °C display scale with band word and tone (`dairy-desk.tsx:155-177`), engine marks `target`, `safe max`, `full dump` (`dairy-plan.ts:42-80`); no "cold since" and no time-to-cold |
| Tank too warm warning with a chill verb | partial | partial | no | Band word and tone show (`dairy-desk.tsx:25-30, 160-167`); `Emergency cool the tank` exists as an action (`action-catalog.ts:556-563`) beside `Treat mastitis` (`:576-583`), but nothing ties the verb to the reading and no consequence line appears |
| Withdrawal hold banner with sell date | partial | partial | no | Withdrawal badge (`dairy-desk.tsx:136-145`), hold row with days left (`:248-257`), withdrawal sentence (`:272-278`), withdrawal gate (`dairy-plan.ts:424-433`); only days remaining, never a release date |
| Sale gate with reason and remedy | partial | partial | no | `SaleGateBanner` over `milkSaleGate` (`dairy-desk.tsx:148-153`; `dairy-plan.ts:402-520`): standstill, quarantine, withdrawal, milk hold, cold chain, buyer test, each with a status and where known a remedy |
| SCC with trend and band word | partial | partial | no | `SCC` shows `Not reported` or `N cells/mL` (`dairy-desk.tsx:210-214`); the herd page shows `not published` for a null reading (`animals-desk.tsx:1213-1217`); the glossary explains SCC (`glossary.ts:231-238`) but no trend arrow or band word is drawn |
| Mastitis treatment and milk withholding | partial | partial | no | Mastitis count (`dairy-desk.tsx:216-221`), treatment clocks on the herd page (`herd-plan.ts:1705-1730`), `Treat mastitis` action (`action-catalog.ts:576-583`), withdrawal gate blocks the sale (`dairy-plan.ts:424-433`) |
| Sell milk with quality deductions | partial | partial | no | Sale actions open from the Milk room (`dairy-desk.tsx:280-302`); the preview and receipt are the generic action dialog, not a dairy ticket |
| Specialty is not a separate wage band | yes | yes | no | The specialty renders as text on the worker card and the worker keeps one payroll row (`people-desk.tsx:327-329`; payroll board `:994-1160`); no milker wage line exists |
| Recover when the milker is absent | partial | partial | no | `qualifiedCrew` shows per herd (`dairy-desk.tsx:222-225`); coverage gaps including injury list on the People desk (`crew-plan.ts:633-666`; `people-desk.tsx:1474`); no `No milker today` parlor state with reassignment |
| Robotic milker as an automation card | partial | partial | no | Automation assets and last-night executions show on the Equipment desk and day recap (`equipment-desk.tsx:407-411`; `day-recap-dialog.tsx:88-110`), and `set_milking` has a plain-language rule summary (`automation-plan.ts:719-720`); no milking schedule or tank status on the Milk room |
| Empty state | partial | partial | no | `No milking herd yet. Buy dairy cattle in the Shop; bind a bulk tank before the first milking.` (`dairy-desk.tsx:22-23`); no `Assign a worker` invitation |
| AI cockpit parlor job view | no | no | no | `AIScreen` is a model/job launcher with a live output stream and run history (`src/_astro/src/islands/AIScreen.tsx:432-436, 620-732`); no milking, tank or quality view |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The milking rhythm is not on the Milk room.** Due/done/missed are published (`observe-views.ts:5361-5363`) and shown only on the herd page (`animals-desk.tsx:1205-1207`), while `dairyHerdRows` reads only SCC, crew, mastitis and next step from the parlor slice (`dairy-plan.ts:270-276`).
- **No schedule strip.** There is no day timeline with milking blocks and no labelled gap for a missed block.
- **A warm tank has no urgency.** The gauge prints engine marks and dump thresholds (`dairy-desk.tsx:168-175`; `dairy-plan.ts:47-80`), and `Emergency cool the tank` is available as an action (`action-catalog.ts:556-563`), but the reading carries no `Chill now or the load is docked` line and no time-to-cold; `coolerCapacityCPerTick` is only a detector key (`dairy-plan.ts:173-174`).
- **Withdrawal has days left, not a date.** The hold row and gate detail give `N day(s) left` (`dairy-desk.tsx:248-257`; `dairy-plan.ts:382-394, 424-433`); the prompt asks for a date the player can plan around.
- **SCC has no trend or band word.** A number is printed or `Not reported` (`dairy-desk.tsx:210-214`); a student cannot tell a good number from a bad one without outside knowledge.
- **No milking receipt.** Each milking ends as a journal line at best; there is no receipt with volume into the tank, temperature, quality delta and money.
- **No missed-milking consequence.** The missed count exists on the herd page but the yield and mastitis consequence is never stated and no `Milk now` recovery exists.
- **The empty state lacks the worker invitation.** It names cattle and a tank (`dairy-desk.tsx:22-23`) but not `Assign a worker`.
- **(new) Raw tool names are printed as the next step.** `Next step` renders `parlour.enablingTool` (`animals-desk.tsx:1223`) and `Parlour next step` renders `row.nextStep` (`dairy-desk.tsx:266-270`) - values such as `manage_livestock action=collect` or `sell_direct` - where the lens requires a player-facing verb.
- **(new) Disabled dairy actions explain themselves only in a `title` tooltip.** Every action button carries `title={action.reason ?? action.description}` (`dairy-desk.tsx:292, 404`), which is invisible on touch and unreachable by keyboard.
- **(new) The same unmeasured SCC reads two different ways.** The Milk room says `Not reported` (`dairy-desk.tsx:210-214`) while the herd page says `not published` (`animals-desk.tsx:1213-1217`); neither names a sample date.

## Proposed UX

- **Dairy parlor card (Milk room):** today's sessions with `done`, `upcoming` and `missed` states, the assigned milker chip, the tank gauge with safe zone and `cold since`, SCC with a trend arrow and band word, and one primary verb for the next due session.
- **Milking schedule strip:** a day timeline with two or three blocks sized from the herd; a missed block becomes a labelled gap (`Missed 06:00 - yield dropped`), not an empty space.
- **Milking preview:** cows, hours, expected volume, wage cost, tank temperature after and any quality gate, then `Milk now`.
- **Milking receipt:** volume into the tank, temperature, quality delta and the money lines, with `Do another` and `Done`; a missed milking's receipt states the yield loss instead of closing silently.
- **Hold banner:** `Milk held: antibiotic withdrawal - 2 days left, sellable day 14` with the animals involved and a `View animals` link.
- **Sale preview:** volume, quality deductions itemised and the net price before `Sell`.
- **Roster card line:** `Milker: skilled` or `Milker needed: skill 0.5+` with a link to the worker, and `No milker today` when the parlor is uncovered, plus `Assign a worker` and `Hire`.
- **Readable next step:** replace the raw enabling tool with a verb phrase (`Collect the milk`, `Sell the milk`, `Assign a milker`).
- **Primary flow:** the parlor says `Milking due` -> assign the rested milker -> preview volume and tank after -> milk -> receipt ticks the block and the volume into the tank -> a treated cow raises the hold banner -> the sale gate blocks until the release day.
- **Empty state:** `No milker assigned. The parlor won't run without one.` with `Assign a worker`.

## Data and server needs

- Project `milkingsDue`, `milkingsDone`, `milkingsMissed`, `withdrawalTicks` and the parlor's `tankTempC` into the dairy readout the Milk room uses (`observe-views.ts:5343-5383`; `dairy-plan.ts:270-276` drops them today).
- Publish the hold release date, not only days remaining (`dairy-plan.ts:294-310` reads `daysRemaining`; `:382-394` renders it).
- Publish tank cooling rate or time-to-cold (`coolerCapacityCPerTick` is detected by `dairy-plan.ts:173-174` but never read).
- Add milking and sale receipts from the tool result (`manage_livestock` collect response; `sell_direct`) instead of the generic action receipt (`action-dialog.tsx:969-1134`).
- Add a missing-SCC state distinct from a zero reading and a band word beside it (`glossary.ts:231-238` defines SCC).
- Add an AI job event kind for milking decisions (`protocol.ts` generic `JobEvent` kinds; `AIScreen.tsx:633-732`).

## Accessibility

- Keyboard path: parlor -> milking -> worker picker; Esc closes the dialog and returns focus.
- Tank and quality gauges carry numbers and words (`4.1 °C, cold`) as well as colour (`dairy-desk.tsx:160-176` is the model).
- Volume shows litres or gallons per Settings, with the other unit on hover.
- Withdrawal countdowns use both a day number and a date.
- Reduced motion stops the tank gauge animation; schedule changes are announced in a live region.
- Milking blocks are large targets and reflow to a vertical list on narrow screens.
- At 360 px the schedule strip and tank gauge stack with no horizontal overflow, and the hold banner keeps its sell date visible.
- Disabled actions must carry their reason in text on the button, not only in `title` (`dairy-desk.tsx:292, 404`).

## Player mental model and learnability

- **Prerequisites:** the student knows milk needs a worker, a clean tank and healthy animals.
- **Likely misconception:** any hand can milk and any milk can be sold. The parlor needs the milker specialty (`action-fields.ts:170-176`) and a treated cow's milk is held until withdrawal ends (`dairy-plan.ts:424-433`).
- **First success:** assign a milker, run one milking, and see the tank gauge and volume update.
- **Teaching order:** the specialty chip, the milking schedule, the tank gauge, then withdrawal and mastitis.
- **Safe practice:** the first cow needs one milking a day, and a missed milking is recoverable if the window allows.

## Usability risks

- **Selling milk during withdrawal** - prevention: the hold banner shows days left and the sell date, and the sale is blocked (`dairy-plan.ts:424-433`); recovery: `View animals` and wait for the release day.
- **Ignoring a warm tank** - prevention: the gauge warns before the milk spoils and names the engine dump thresholds (`dairy-desk.tsx:168-175`); recovery: the `Emergency cool the tank` action keeps the load (`action-catalog.ts:556-563`).
- **Assuming the milker is a separate wage band** - prevention: the specialty chip and the worker's one payroll row (`people-desk.tsx:327-329, 994-1160`); recovery: the parlor card links to the worker.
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
- **Tank chill** (level 1): the temperature number drops into the safe band with a word label; reduced motion: same; sound: none.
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
- [ ] `Milk now` and `Sell milk` are never disabled without a written reason and next action on the button.
- [ ] No raw tool name is printed as a next step; every next step is a player-facing verb.
- [ ] Parlor card and dialogs are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: withdrawal blocks the sale with the release date, and a missed milking is shown as missed with its consequence.

## Core dependencies (out of scope)

- The exact milking hours per cow, quality penalties, mastitis rolls, tank cooling curve and specialty skill floor are engine rules (`observe-views.ts:5343-5383`; `dairy-plan.ts:1-18`). The UX displays and explains them.
- The robotic milker's internal automation effects are engine-side (`automation-plan.ts:719-720`); the UX can show its status and schedule but not change what it does.
- Off-duty life is intentionally absent; do not add housing or family screens for the milker.
