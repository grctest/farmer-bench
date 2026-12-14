# Robotic milker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-02-robotic-milker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the 18,000,000¢ milker asset, the `set_milking` rule and the power/cooling seams all exist, but the dashboard shows a generic automation row, never states that the robot only stamps the milking day, and has no herd milking chip or payback panel.

## What the prompt asks for

- Present an 18,000,000¢ capital decision with a payback story: 4 h/day of milking labour saved, 1.5 h/day still needed.
- State exactly what the robot does - it marks the herd milked for the day - and never claim it mints milk.
- Teach upkeep: 6 kW, nightly condition wear, a 900,000¢ service, and a worn robot that stops.
- Make the `set_milking` binding real and visible: bound or not bound, to which herd.
- Keep manual milking available so a power cut or a broken robot never silently strands the herd.
- A dairy barn machine slot, an Automation card, a "Milking covered today" chip, and service/power alerts.
- A nightly log: "milked the dairy herd - missed milkings 0" or "did not run: no power".
- A herd chip: "Milked today by robot" vs "Not milked - action needed", linking to both the robot and the manual action.
- An investment panel: capital, annual upkeep, payback estimate in days, and a comparison against manual labour.
- Warnings: no power, worn out, rule unbound, no lactating herd, herd not milked today.
- 40-head minimum and asset cap enforced; resale updates cash and NAV once.
- Crew panel saved/residual labour; AI cockpit shows whether the model serviced in time and handled a power cut.
- Keyboard path, text + icon status, a payback chart text summary, tabular money and reduced motion.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy milker with a payback preview | partial | partial | partial | `buy_automation` specialist tool (`operations.ts:673-720`); the profile holds the numbers (`automation-profiles.ts:79-89`); the generic preview shows only code and sections (`action-dialog.tsx:133-200`) |
| Bind `set_milking` to the dairy herd | partial | partial | partial | `set_automation` (`operations.ts:387`); the rule drawer prints Rule and Target as key/value (`equipment-desk.tsx:1405-1435`, `automation-plan.ts:217-234`); unbound shows only the generic warning (`automation-plan.ts:201-203`) |
| Milker card and herd milking chip | no | no | no | No automation card in Holdings (`holdings-card.tsx:248-329`); the dairy desk has no milking status row (`dairy-desk.tsx:164-195`) |
| "Stamps the day, does not mint milk" honesty | no | no | no | The engine is explicit (`automation-effects.ts:296-340`) and `get_automation_status` returns a `milkingEffect` note (`operations.ts:806-811`); nothing in `_astro` reads it |
| Manual milking fallback | partial | partial | partial | "Collect products" (`action-catalog.ts:244-253`) and the dairy verbs (`:301-352`); no linked fallback from a robot failure |
| Nightly log and missed milkings | no | no | no | Night notes go to `state.notices` (`automation.ts:131-180`) and are unread; `parlourCrew` publishes done/missed (`observe-views.ts:4687-4709`) and is unread |
| Service with cost confirm | partial | partial | partial | `service_automation` (`operations.ts:746-778`); the 900,000¢ fee is in the profile (`automation-profiles.ts:82`) but not itemized in the dialog |
| Power card and outage handling | partial | partial | partial | `PowerPanel` (`power-panel.tsx:112-285`); `report_grid_outage` exists (`operations.ts:834-905`); grid status, cause and outage days from the observation (`observe-views.ts:2297-2306`) are not shown |
| Crew labour saved/residual | partial | partial | no | `labour` is reported by `get_automation_status` (`operations.ts:817`) and `automationLabourHoursForState` (`automation-assets.ts:431-458`); `workforce-panel.tsx` shows none of it |
| Resale cash/NAV update | partial | partial | partial | `sell_automation` (`operations.ts:721-745`); no asset card to sell from |
| AI service/outage decisions | no | no | no | The AI screen links to transcripts (`AIScreen.tsx:969-1007`) |

## Gaps

- The herd milking state is invisible: `missedMilkings` and `lastMilkDay` live on the herd (`herd-state.ts:250`, `:274`) and `parlourCrew` publishes due/done/missed (`observe-views.ts:4687-4709`), yet no chip, badge or row renders either.
- The honesty note is written but unread: `milkingEffect` (`operations.ts:806-811`) and the engine's "creates no milk lot" message (`automation-effects.ts:331-336`) never reach a player.
- The robot has no card: automation appears as a list row and a generic drawer (`equipment-desk.tsx:1334-1438`), with no condition bar, 10% marker, 6 kW chip, bound herd or last run.
- There is no payback panel and no labour comparison; the purchase is a generic form with a generic dry-run (`action-dialog.tsx:133-200`).
- No automation verb exists in `action-catalog.ts`, so Guided Farm reaches the milker only through More tools.
- The nightly outcome is unread (`automation.ts:131-180`), and there is no "did not run: no power" line or link to manual milking.
- The power card ignores the authoritative grid fields (`observe-views.ts:2297-2306`) and the automation load/backup seam (`observe-views.ts:1665-1667`).
- No autonomy label distinguishes a model-bound or model-serviced milker from a player's.

## Proposed UX

- **Milker card (Equipment desk > Automation, and a Dairy machine slot):** the asset name, a condition gauge with a 10% tick, a "6 kW" chip, a rule chip (`set_milking`), the bound herd, last run, and "4 h saved / 1.5 h still needed".
- **Investment panel (purchase dialog):** capital, annual upkeep, a payback estimate in days tied to the current labour rate, and a side-by-side with manual milking labour. A two-column "What it does" / "What it does not do" list: "Marks the herd milked for the day" / "Does not create milk - the milk still comes from the milking path".
- **Herd milking chip (Dairy desk and herd page):** "Milked today by robot" or "Not milked - action needed", with two links: View milker and Milk manually.
- **Nightly log:** "Robotic milker milked the dairy herd - missed milkings 0" or "did not run: no power", with a link to manual milking.
- **Rule drawer:** `set_milking` with a dairy-herd picker and an unbound state: "No set_milking rule - the robot is idle" plus "Bind rule".
- **Failure path:** no power -> a card with "Milk manually" and "Check power"; worn -> "Service" with the fee.
- **Primary flow:** buy -> bind -> nightly stamp -> verify the milk check and tank -> service -> outage fallback.

## Data and server needs

- Add the automation slice from `get_automation_status` (`operations.ts:779-830`) with assets, rules, profiles, labour, load, backup, service due and the `milkingEffect` note.
- Expose the herd milking-day state (robot / manual / not milked, missed sessions) from `parlourCrew` or the herd row so the chip is authoritative (`observe-views.ts:4687-4709`).
- Project the nightly robot outcome from `state.notices` or a dedicated log (`automation.ts:131-180`).
- Return purchase details (capital, upkeep, payback inputs) and the service fee in `PreviewResult.details`.
- Surface labour saved/residual (`automation-assets.ts:431-458`) in the crew projection.
- Expose the power block and the automation load/backup seam (`observe-views.ts:2297-2306`, `:1665-1667`).

## Accessibility

- Keyboard path: Dairy desk -> milker card -> actions; the purchase dialog traps focus.
- Status uses text + icon ("Milked today by robot"), never colour alone.
- The payback chart has a text summary ("breaks even in ~N days at the current labour rate").
- Money uses tabular figures and one currency format.
- Reduced motion disables the robot animation; sound is optional.

## Player mental model and learnability

- **Prerequisites:** the student knows milking takes labour hours a day and dairy machines need power and service.
- **Likely misconception:** the robot produces milk. It only marks the herd milked, so the payback panel must list what it does and does not do.
- **First success:** bind `set_milking`, see "Milked today by robot" on the herd chip, and find the milk check unchanged in quality.
- **Teaching order:** the labour math -> rule binding -> the night stamp -> power and service -> manual fallback.
- **Safe practice:** the milker appears only after the player has milked manually for a few days, so the fallback is already familiar.

## Usability risks

- **Expecting the robot to mint milk** - prevention: the honesty line says milk comes from the milking path; recovery: the nightly log and the milk check are shown together.
- **Being stranded by an unbound rule or outage** - prevention: the herd chip reads "Not milked - action needed" and the error names the fix; recovery: "Milk manually" always works.
- **Skipping service on an 18,000,000¢ asset** - prevention: the 10% gauge marker plus a service alert; recovery: one-click service with the 900,000¢ fee shown first.
- **Trusting the payback estimate as certain** - prevention: it is labelled an estimate tied to the current labour rate; recovery: the panel shows the assumptions and the break-even herd size.
- **Mixing up the money scale** - prevention: one currency format everywhere and tabular figures; recovery: the ledger line matches the purchase dialog exactly.

## Emotional experience and pacing

- **Before:** awe at the price tag and hope for a calmer morning.
- **During:** reassurance each night the log stamps a milking, tension when power fails.
- **After:** quiet pride in a big investment that holds - or a lesson about upkeep.
- **Peak and ending:** the first robot-milked morning is the peak; the quarterly payback review is the ending. Remove smugness - the robot must complement, never replace, the dairy path.

## Juice and feedback moments

- **Robot milking stamp** (level 2): the herd chip flips to "Milked today by robot" and the log line posts; reduced motion: instant chip; sound: none.
- **Purchase** (level 1, decision): the capital line posts to the ledger with a payback meter; reduced motion: static meter; sound: none.
- **Power failure** (level 1): the card shows "did not run: no power" with the manual button; reduced motion: same; sound: none.

## Open questions

- Is an 18,000,000¢ purchase meaningful in a short run, or does it only make sense in a long-save mode?
- Do students understand "marks the milking day" before or only after the first milk check?
- Should the robot ever be allowed to fail silently once, as a lesson?
- Is the 4 h/day labour saving an estimate until the crew panel settles it, and when should it become a settled figure?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] The purchase shows a payback preview and requires confirmation.
- [ ] Nightly outcomes appear in the log and inbox.
- [ ] The UI never claims the robot creates milk; it marks the milking day.
- [ ] A power cut or worn condition stops it and offers manual milking.
- [ ] The 40-head minimum and the asset cap are enforced clearly.
- [ ] Labour saved and residual labour appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The herd shows a clear "not milked" state when both paths fail.

## Core dependencies (out of scope)

- The exact `set_milking` effect, condition decay and power gating are engine rules.
- Milk production, tank temperature and mastitis come from the dairy system.
- Generator and grid behaviour come from the power system.
- Labour-hour valuation is the worker system's truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - nightly log
- **Still open** (this report's own Gaps):
  - The herd milking state is invisible: `missedMilkings` and `lastMilkDay` live on the herd (`herd-state.ts:250`, `:274`) and `parlourCrew` publishes due/done/missed (`observe-views.ts:4687-4709`), yet no chip, badge or row renders either. - still open
  - The honesty note is written but unread: `milkingEffect` (`operations.ts:806-811`) and the engine's "creates no milk lot" message (`automation-effects.ts:331-336`) never reach a player. - still open
  - The robot has no card: automation appears as a list row and a generic drawer (`equipment-desk.tsx:1334-1438`), with no condition bar, 10% marker, 6 kW chip, bound herd or last run. - still open
  - There is no payback panel and no labour comparison; the purchase is a generic form with a generic dry-run (`action-dialog.tsx:133-200`). - still open
  - No automation verb exists in `action-catalog.ts`, so Guided Farm reaches the milker only through More tools. - still open
  - The nightly outcome is unread (`automation.ts:131-180`), and there is no "did not run: no power" line or link to manual milking. - still open
  - The power card ignores the authoritative grid fields (`observe-views.ts:2297-2306`) and the automation load/backup seam (`observe-views.ts:1665-1667`). - still open
  - No autonomy label distinguishes a model-bound or model-serviced milker from a player's. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
