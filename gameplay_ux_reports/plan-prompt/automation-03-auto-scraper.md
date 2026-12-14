# Auto scraper - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-03-auto-scraper.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the scraper surfaces only as a generic automation record in Office > Equipment, where condition, rule, kW and upkeep render as text lines, while the 0.6 manure multiplier, the pen cleanliness trend, the nightly ran/did-not-run log and any attribution of the manure relief to the machine have no UI at all.

## What the prompt asks for

- A Machinery card in Holdings plus an Automation entry for the scraper, with a pen "Cleanliness" line and a manure-stream delta attributed to the machine.
- The concrete effect made honest: the pen is scraped and roughly 40% less manure accumulates in the herd stream - a reduced trend, never an empty pen.
- The upkeep loop: 2 kW draw, night-by-night condition wear, a 240,000¢ service, and a worn scraper that quietly stops.
- The binding rule made visible: `overnight_work_continuation` must be bound or nothing runs.
- The labour trade: 1 h/day saved and 0.25 h/day still required, shown beside the manure-handling relief.
- Honest nightly reporting: "ran - manure build-up reduced" or "did not run: no power / no rule", with a no-op night reported as "no change", never "applied".
- Purchase, bind, service, sell and manual-clean verbs, each with a preview and a confirmation; the 60-head gate and the asset cap enforced.
- Warnings that persist until resolved: scale not met, no rule, no power, worn out, cap reached.
- A Power card showing the 2 kW draw against supply.
- An empty state naming the cost, the head requirement and what the scraper does.
- AI cockpit visibility of the model's scraper decision, its rule binding and the nightly manure delta.
- Keyboard access, condition and power as text + bar + icon, tabular manure figures with units, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machinery card in Holdings | no | no | no | `holdings-card.tsx:274-325` lists animals, equipment, workers, buildings and inventory only |
| Automation card for the scraper | partial | partial | partial | `equipment-desk.tsx:1334-1396`; `automationChoices` filters records by kind (`automation-plan.ts:168-191`) |
| Condition bar with 10% marker | partial | partial | no | `automationPlan` prints condition as one text line (`automation-plan.ts:231-233`); no bar, no marker |
| Rule chip and unbound state | partial | partial | partial | `automation-plan.ts:59,201-203`; chip rendered at `equipment-desk.tsx:1377-1381` |
| 2 kW power chip | partial | partial | no | `automation-plan.ts:220-222`; asset table at `power-panel.tsx:79-110` |
| Buy with cost/power preview | partial | partial | partial | `buy_automation` (`operations.ts:673-716`) returns only `costCents` (`operations.ts:691-696`) |
| Bind `overnight_work_continuation` | partial | partial | partial | `set_automation` (`operations.ts:387-522`); the "rule drawer" is a read-only field list (`equipment-desk.tsx:1405-1435`) |
| Service with fee confirm | partial | partial | partial | `service_automation` (`operations.ts:746-774`); fee appears only when a record carries it (`automation-plan.ts:281-306`) |
| Sell asset and NAV update | partial | partial | partial | `sell_automation` (`operations.ts:721-741`); no asset action row anywhere |
| Pen cleanliness line | no | no | no | herd tiles carry health, heat, bedding and withdrawal only (`view-model.ts:42-60,148-225`) |
| Manure-stream delta on the card | no | no | no | no scraper or clean verb in `manure-desk.tsx:17-22`; no manure tile |
| Nightly ran / did-not-run log | no | no | no | `lastAutomationNight` stored at `automation.ts:57-61,814`; returned only by `get_power_status` (`operations.ts:929-930`) |
| Honest no-op labelling | no | no | no | nothing in the UI reads an execution's `applied`/`reason` (`automation.ts:73-80`) |
| Crew labour saved / required | no | no | no | `workforce-panel.tsx` lists workers; `crew-plan.ts:573-585` is wage rates only |
| Power card and outage report | partial | partial | partial | `power-panel.tsx:112-285`; `report_grid_outage` (`operations.ts:831-872`) |
| AI scraper decision visibility | no | no | no | `RunDetail.tsx:607-620` lists tool names only |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- `TurnContext` has no automation or power block (`protocol.ts:1191-1219`). The scraper reaches the UI only as an `EntityRecordView` from `collectEntityRecords` (`records.ts:178-231`), so the card cannot show last run, bound rule, avoided manure or a service deadline unless those keys happen to be scalar record fields.
- `HoldingsCard` has no Machinery section (`holdings-card.tsx:274-325`), so the prompt's "Machinery card in Holdings" has no home; automation lives one level deeper in Office > Equipment (`office-dialog.tsx:91-96`, `equipment-desk.tsx:1334`).
- `automationPlan` is a field-name regex over whatever the record carries (`automation-plan.ts:39-57,193-237`). It has no scraper vocabulary, no 10% marker, no trend and no attribution.
- `FarmBoard` herd tiles drop manure entirely (`view-model.ts:148-225` keeps head, health, feed, water, bedding, heat, welfare, calving, product units and withdrawal), and no pen cleanliness line exists on any screen.
- The nightly execution log exists in engine state (`automation.ts:57-61,814-818`) but is exposed only through `get_power_status` `lastNightExecutions` (`operations.ts:929-930`); `JournalPanel` records only the player's own submitted turns (`GameScreen.tsx:470-507`).
- `ManureDesk`'s tool filter excludes scraper and clean verbs (`manure-desk.tsx:17-22`), so the manual pen-cleaning fallback is not discoverable.
- `WorkforcePanel` has no automation labour line, so "1 h saved / 0.25 h needed" appears nowhere (`workforce-panel.tsx`, `crew-plan.ts:573-585`).
- `ActionDialog`'s Review step shows only what the server returns in `PreviewResult.details` (`action-dialog.tsx:249-357`), and `buy_automation` returns only `costCents` (`operations.ts:691-696`) - no power, cap or gate.

## Proposed UX

- **Scraper card (Office > Equipment > Automation, later Holdings > Machinery):** the asset id, a condition bar with a 10% service marker, a `2 kW` chip, a rule chip (`Overnight continuation` bound / `No rule - idle`), the bound pen or herd, "Last run: day N - reduced manure by X kg", and "1 h/day saved · 0.25 h/day still needed".
- **Pen cleanliness strip:** on the herd/pen detail, one row per pen: current manure kg, a 14-night sparkline with the scraper-on line and a dotted "without scraper" comparison line, and the caption "Scraper removes about 40% of daily build-up; the rest still accrues." Never render an empty pen.
- **Nightly farm log:** a "Last night" card with one line per asset execution: `Auto scraper - ran, manure reduced (pen A: -12.4 kg)` or `did not run - no rule bound (bind rule)`. A no-change night reads `ran - no change (pen already clean)`, never "applied".
- **Purchase dialog:** capital, annual upkeep, 2 kW, current head vs the 60-head minimum, cap `n/20`, and "Expected: about 40% less manure in the pen each night - not zero."
- **Rule drawer:** a real editor - rule picker, target pen picker, "what this rule does" explainer, and an "Unbound" state with a primary "Bind rule" action.
- **Service / sell dialogs:** condition, fee and "Service to 100%" confirm; resale proceeds and "Removes from NAV".
- **Empty state:** "No scraper yet. Pens fill with manure each day; a scraper costs 4,000,000¢ and cuts that build-up by about 40%. Needs 60+ head."
- **Primary flow:** Holdings > Machinery > Automation -> empty card -> Buy (preview: cost, kW, 60-head check) -> Bind `overnight_work_continuation` to the pen -> next morning the log posts the delta and the pen strip flattens -> service alert at 10% -> service -> worn-out night explains itself and offers the manual clean.

## Data and server needs

- Add an `automation` block to `TurnContext`: assets with `kind`, `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`, `powerKw`, `boundRuleId`, `boundTargetId`; enabled rules with kind, target and `triggerPct`/`amount`; `totalLoadKw`, `backupCapacityKw`, `labour`, `pausedAssetIds`, the 20-asset cap and per-kind scale gates.
- Add a `power` block: grid up/down, cause, `outageDaysRemaining`, generator kW and fuel, `lowReserveAlert`, `autoTransfer` and switch condition - `get_power_status` already assembles it (`operations.ts:901-930`).
- Project `lastAutomationNight.executions` into the inbox as `InboxEntryView`s with `applied`, `reason` and `enablingTool`, plus the effect notes (`AUTOMATION_SCRAPING_DONE` and the no-op codes at `automation.ts:113-120`).
- Expose the per-herd manure stream (`manureKg`) and its nightly delta so the pen strip and the card attribution share one number.
- Return purchase preview details from `buy_automation`: capital, annual maintenance, power kW, minimum scale, current scale, hours saved and required, and the expected effect multiplier.
- Keep `get_automation_status` (`operations.ts:779-828`) as the canonical read; the card should render its structured fields rather than free text.

## Accessibility

- Keyboard path: Holdings > Machinery > Automation card -> rule drawer -> purchase/service dialog; the dialog traps focus (`useFocusTrap`, `action-dialog.tsx:64`) and Escape closes it (`GameScreen.tsx:607-620`).
- Condition and power use text + bar + icon, never colour alone; the unbound rule is a written "No rule - idle", not a red dot.
- Manure kg, kW and hours use tabular figures with units; the sparkline carries a text summary and an accessible table fallback.
- Reduced motion freezes the scraper animation and the sparkline draw, leaving the numeric delta.
- The nightly log is a semantic list with day, asset and outcome in the accessible name, not a canvas.

## Player mental model and learnability

- **Prerequisites:** the student knows manure accumulates in pens, cleaning is a chore and machines need power and upkeep.
- **Likely misconception:** the scraper empties the pen. It multiplies accumulation by 0.6, so the pen line must show a reduced trend with an on/off comparison, not a zero.
- **First success:** buy the scraper, bind `overnight_work_continuation` and wake to a nightly line showing a smaller manure pile.
- **Teaching order:** manure overflow -> the purchase -> rule binding -> the nightly delta -> condition and service.
- **Safe practice:** it unlocks only after a 60+ head herd and one manure-handling episode, and manual cleaning stays available the whole time.

## Usability risks

- **Expecting a clean pen** - prevention: the pen strip labels the scraper as a reduction with the on/off dotted line; recovery: the weekly delta explains the remainder.
- **Forgetting the rule** - prevention: the card shows `No rule - idle` and the log says nothing ran; recovery: "Bind rule" sits one click away.
- **Ignoring condition wear** - prevention: the 10% marker plus the service alert; recovery: service restores 100% for the shown fee.
- **Misreading a quiet night (trust risk)** - prevention: the log distinguishes `ran - no change` from `did not run: reason`; recovery: each line links to the power and rule state it depended on.

## Emotional experience and pacing

- **Before:** mild drudgery - the manure pile is winning.
- **During:** steady relief as each nightly line posts a real delta.
- **After:** the pen feels managed and the pile is shrinking.
- **Peak and ending:** the first weekly manure summary is the peak; the service reminder closes the loop. Remove resentment - a chore should become a solved problem.

## Juice and feedback moments

- **Nightly scrape** (level 1): the manure bar steps down and the delta posts; reduced motion: numeric update only; sound: none.
- **Purchase** (level 1): the capital line posts with the 2 kW chip; reduced motion: same; sound: none.
- **First weekly summary** (level 2): the avoided-manure figure tallies on the card; reduced motion: final number; sound: none.

## Open questions

- Is a 40% reduction legible enough that students attribute it to the machine rather than to the herd?
- Do students regret the purchase because manual cleaning still appears in the chore list?
- Should the pen line show a running total of avoided manure or only the weekly delta?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, bind and service the scraper from one card without opening More tools.
- [ ] The manure-stream reduction is visible and attributed to the scraper.
- [ ] A no-op night is labelled as a no-op, not as applied.
- [ ] Power loss or a worn condition stops it with a next action.
- [ ] The 60-head minimum and the cap are enforced with clear messages.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- The 0.6 manure multiplier, condition decay and power gating are engine rules (`automation-effects.ts:339-366`, `automation-assets.ts:249-272`).
- Herd manure production and nutrient content come from the livestock and nutrient systems.
- Power, generator behavior and outage events come from the power system (`power-system.ts`).
- The exact labour-hour valuation is the worker/capacity system's truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - nightly log
  - rule-bound state
- **Still open** (this report's own Gaps):
  - `TurnContext` has no automation or power block (`protocol.ts:1191-1219`). The scraper reaches the UI only as an `EntityRecordView` from `collectEntityRecords` (`records.ts:178-231`), so the card cannot show last run, bound rule, avoided manure or a service deadline unless those keys happen to be scalar record fields. - still open
  - `HoldingsCard` has no Machinery section (`holdings-card.tsx:274-325`), so the prompt's "Machinery card in Holdings" has no home; automation lives one level deeper in Office > Equipment (`office-dialog.tsx:91-96`, `equipment-desk.tsx:1334`). - still open
  - `automationPlan` is a field-name regex over whatever the record carries (`automation-plan.ts:39-57,193-237`). It has no scraper vocabulary, no 10% marker, no trend and no attribution. - still open
  - `FarmBoard` herd tiles drop manure entirely (`view-model.ts:148-225` keeps head, health, feed, water, bedding, heat, welfare, calving, product units and withdrawal), and no pen cleanliness line exists on any screen. - still open
  - The nightly execution log exists in engine state (`automation.ts:57-61,814-818`) but is exposed only through `get_power_status` `lastNightExecutions` (`operations.ts:929-930`); `JournalPanel` records only the player's own submitted turns (`GameScreen.tsx:470-507`). - still open
  - `ManureDesk`'s tool filter excludes scraper and clean verbs (`manure-desk.tsx:17-22`), so the manual pen-cleaning fallback is not discoverable. - still open
  - `WorkforcePanel` has no automation labour line, so "1 h saved / 0.25 h needed" appears nowhere (`workforce-panel.tsx`, `crew-plan.ts:573-585`). - still open
  - `ActionDialog`'s Review step shows only what the server returns in `PreviewResult.details` (`action-dialog.tsx:249-357`), and `buy_automation` returns only `costCents` (`operations.ts:691-696`) - no power, cap or gate. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
