# Dairy cow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-07-dairy-cow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Milk room, tank gauge, cooler/withdrawal badges and dairy verbs are live in the Farm Office, but the tank is farm-wide and unmarked, SCC and mastitis cases are dropped, and there is no milking-schedule, TMR-slot, dry-off, milk-check or component surface in any mode.

## What the prompt asks for

- Buy 6-40 dairy cows and assign a parlor/freestall, with capacity guidance.
- A Dairy barn card on the map, a Herd detail screen, and a bulk-tank HUD widget with a thermometer marked at 3/4/9 °C, dump risk, litres and one-click Cool/Ship.
- Milk on a 2x or 3x schedule with the labour and mastitis-hazard difference shown; the tank warms each tick without cooling.
- A four-slot TMR (hay, silage, grain, mineral) with stock and missing states, intake, water demand and a heat note.
- Mastitis treatment showing cost, discard and three separate withdrawal clocks (injectable, feed, milk discard).
- A lactation calendar: days in milk, dry-off due at day 245, 60-day dry period, rebreed, calving history and a lactation chart.
- An honest milk check: grade, fat %, protein %, SCC band, base price, every dock and net.
- Blocked shipments named OK / WITHDRAWAL / TEMPERATURE / SCC in plain words with the enabling action.
- Persistent warnings for tank warming, dump threshold, SCC rising, mastitis, HPAI hold, dry-off overdue, missing TMR component and heat stress.
- The daily milking rhythm as the core loop; tank as a real object; the milk check as the daily peak.
- Chores and crew coverage of 2x vs 3x; a robotic-milker machine card that never hides manual milking; an AI decision view.
- Keyboard path, text temperature plus gauge, tabular figures, a lactation-chart alternative and reduced motion.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy dairy cows and assign parlor/freestall | partial | partial | partial | `buy-livestock` opens the generic `buy_livestock` form (`action-catalog.ts:208-213`); `dairy_cow` is one schema literal (`livestock.ts:115`); the housing field is generic and capacity shows only as a bar in the animals desk (`animals-desk.tsx:999-1034`) |
| Dairy barn card and herd detail | partial | no | no | Milk room per herd (`dairy-desk.tsx:84-230`); the map herd tile is generic (`farm-board.tsx:237-288`) and `selected-entity.tsx:28-37` reduces a dairy herd to "species · head" |
| Bulk-tank HUD widget with 3/4/9 °C marks | no | no | no | The HUD shows only day/phase, season progress, cash and weather (`farm-summary.tsx:25-93`); the desk gauge is an unmarked progress bar (`dairy-desk.tsx:143-161`, `MetricGauge` `game-ui.tsx:45-85`) |
| Tank temperature visible at all | yes | partial | no | `DairyHerdRow.tankTempC` (`dairy-plan.ts:74-88`, `:175`); it comes from one farm-wide `bulkTankObservation(dairyHerds)` (`observe-views.ts:3487`, `:3670`) |
| Milk on a 2x/3x schedule with labour and hazard | no | no | no | No schedule control in `dairy-desk.tsx`; `DAIRY_KEY` matches `milkingsPerDay` (`dairy-plan.ts:102-103`) but no row carries it; `parlourCrew` publishes due/done/missed (`observe-views.ts:4687-4709`) and nothing reads it |
| Four-slot TMR with missing-component warning | partial | partial | partial | "Feed a herd" is the generic `manage_livestock` feed action (`action-catalog.ts:214-223`); the Feed tab shows ration records and reserve meters only (`animals-desk.tsx:701-710`, `herd-plan.ts:371-420`) |
| Mastitis treatment and three withdrawal clocks | partial | partial | partial | `dairy-treat-mastitis` (`action-catalog.ts:334-342`); clocks are merged generic rows (`animals-desk.tsx:715-719`, `herd-plan.ts:281-329`), not injectable/feed/milk-discard |
| Dry-off prompt, lactation calendar, breed | partial | partial | partial | Dry-off is a `manage_livestock` engine action (`registry-livestock-husbandry.ts:1580`) with an alert that tells the player to "call manage_livestock" (`observe-alerts.ts:1762-1768`); the herd page has a reproduction timeline (`animals-desk.tsx:722-729`, `herd-plan.ts:241-273`) but no lactation curve |
| Milk-check inbox card with grade and docks | no | no | no | The Inbox renders generic tool text and codes (`journal-panel.tsx:281-344`); no grade, fat, protein or dock is projected; `milkSummary` totals units only (`dairy-plan.ts:211-237`) |
| Blocked shipment reason in plain words | partial | partial | partial | Withdrawal banner and `WITHDRAWAL_ACTIVE` copy (`animals-desk.tsx:299-313`, `language.ts:25`); no TEMPERATURE/SCC reason and no per-reason enabling action |
| Warnings with countdown | partial | partial | no | Engine alerts exist for tank warming, dump and dry-off (`observe-alerts.ts:1694-1768`); the Alerts tab is a plain text list (`journal-panel.tsx:346-362`) with no countdown or persistence |
| Chores/crew coverage and robotic-milker card | partial | partial | no | `workforce-panel.tsx` lists workers; automation records render in the Equipment desk rule drawer (`equipment-desk.tsx:1334-1438`) with no dairy machine slot or herd link |
| Manure visible and usable | yes | yes | partial | Manure tab (`office-dialog.tsx:158-162`) and `manure-desk.tsx`; the Milk room does not link to a herd's manure |
| AI milking/dry-off/breeding decisions | no | no | no | The AI screen lists runs and links to transcripts (`AIScreen.tsx:969-1007`); no per-decision view |

## Gaps

- `DairyHerdRow` deliberately matches `scc`, `mastitisCases` and `milkingsPerDay` in `DAIRY_KEY` (`dairy-plan.ts:102-103`) but has none of those fields (`dairy-plan.ts:74-88`), so the desk filters on data it then discards.
- `parlourCrew` (due/done/missed milkings, qualified crew, withdrawal ticks, SCC, tank °C) is observed (`observe-views.ts:4687-4709`) but is not in any typed `TurnContext` field and no `_astro` file reads it.
- The tank is farm-level, not herd-level: `bulkTankObservation(dairyHerds)` (`observe-views.ts:3487`) means every Milk room repeats one temperature and a student cannot tell which cow contaminated the load.
- The gauge is a current reading with no 3/4/9 °C marks, no trend and no dump threshold (`dairy-desk.tsx:143-161`); heat-leak is invisible until critical.
- There is no dry-off guided verb: the engine action exists (`registry-livestock-husbandry.ts:1580`) but the catalog has no entry and the alert names a tool, not a button (`observe-alerts.ts:1765`).
- No milk-check settlement card and no grade/component projection; the sale is a generic product form and `milkSummary` carries no price (`dairy-plan.ts:205-237`).
- The Animals desk's herd page has no dedicated milking tab (`animals-desk.tsx:517-548`); milking lives only in tool forms.
- `suggestions.ts:97-341` never nudges "cool the tank" or "ship milk"; `tutorial.ts:70-107` has no dairy objective.
- No autonomy label distinguishes a model-chosen milking or dry-off from a player one; the Milk room buttons are unlabelled (`dairy-desk.tsx:205-227`).

## Proposed UX

- **Keep the Milk room as home** (`dairy-desk.tsx:232-344`) and add depth rather than a second page: a header strip with cows in milk, average days in milk, tank °C, SCC band, milk today and health.
- **Tank card:** a thermometer with fixed 3/4/9 °C ticks, a state sentence ("3.2 °C - good", "4.4 °C - warming, cooling late", "8.6 °C - dump risk"), spoilage share, cooler capacity and one primary action chosen by state (Bind tank, Emergency cool, Service cooler, Dump load).
- **Milking card:** today's sessions due/done/missed from `parlourCrew`, a 2x/3x choice with hours and mastitis-hazard delta, and a "missed session: yield lost, not recoverable" row.
- **TMR card:** four slots (hay, silage, grain, mineral) each with stock, required amount and a missing state; intake and water demand beneath; a heat-intake note when the weather is hot.
- **Breeding card:** days in milk, dry-off-due chip at day 245, 60-day dry period, gestation countdown, calving history and a 305-day lactation curve with the current point and peak band.
- **Health card:** mastitis cases with severity, an SCC trend, the antibiotic screen, and three separate clock rows (injectable, feed, milk discard) each with its own remaining time.
- **Milk-check card:** grade, fat %, protein %, SCC band, base price, each dock as a line, and net - with a preview/settled label pair so the estimate is never mistaken for the settlement.
- **Ship flow:** Ship -> confirm dialog repeating net and every dock -> blocked state showing "WITHDRAWAL: milk discard 72 h remaining" with "View withdrawal" -> on success the tank resets and the milk check lands in the inbox and journal.
- **HUD tank widget:** a compact thermometer plus litres and a Cool/Ship button pair; clicking opens the Milk room. It appears only once a dairy herd exists, so the HUD does not grow for non-dairy farms.
- **Primary flow:** Milk room -> read the tank band and milking row -> act (milk/cool/feed/treat) -> preview -> confirm -> watch the tank settle -> ship -> milk-check card -> repeat tomorrow.

## Data and server needs

- Carry `scc`, `mastitisCases` and `milkingsPerDay` (or `parlourCrew` due/done/missed) into `DairyHerdRow` from the herd observation (`dairy-plan.ts:74-88`, `observe-views.ts:4687-4709`).
- Add a typed `dairy` desk slice with the tank (temperature, threshold, spoilage, capacity, bound machine, contributing herd ids) so the HUD widget is server-authoritative.
- Project milk grade, fat, protein, SCC band, base price and each dock with estimate/settled labels from the dairy operations model (`dairy-operations.ts`).
- Expose the dry-off date and rebreed window as persisted clocks, and the HPAI/milk-hold state with days remaining.
- Add a blocked-shipment reason enum (WITHDRAWAL / TEMPERATURE / SCC / HPAI) with a plain sentence and enabling action per reason.
- Return milking, treatment and shipping preview details (net check, three clocks, dry-off consequence) in `PreviewResult.details`.

## Accessibility

- Keyboard path: Farm Office -> Dairy tab -> Milk room -> tank card -> action -> confirm; the action dialog already traps focus (`action-dialog.tsx:64`).
- Tank temperature is always text plus gauge ("3.2 °C - good"), never colour alone; the gauge exposes `aria-valuetext` (`game-ui.tsx:76-81`).
- Components, prices and SCC use tabular figures with units (°C, L, %, ¢/lb, $).
- The lactation chart needs a text summary and a data table, as the herd page tables already do (`animals-desk.tsx:201-242`).
- Reduced motion disables the milk-flow animation; a dump is a static notice, never a flashing alarm.
- A persistent blocked banner is announced politely, not assertively, and keeps focus where the player was.

## Player mental model and learnability

- **Prerequisites:** the student knows milk is produced daily, must be kept cold and is sold on quality.
- **Likely misconception:** the tank stays cold on its own, and the milk check is litres times price. The tank card must show warming between actions, and the check must itemize every dock.
- **First success:** milk the herd, ship one milk check and see the tank reset with grade, components and net pay.
- **Teaching order:** milking rhythm -> tank temperature -> TMR components -> SCC and mastitis -> dry-off and the lactation calendar.
- **Safe practice:** the "Buy cows -> Ship first milk check -> Keep the tank cold" chain in practice mode before 3x milking and dry-off decisions unlock.

## Usability risks

- **Letting the tank reach 9 °C** - prevention: the gauge turns to a dump-risk state with the consequence stated before the threshold; recovery: "Turn on cooling" plus the dumped-milk line in the journal.
- **Shipping under withdrawal** - prevention: the ship dialog names WITHDRAWAL with the milk-discard hours left; recovery: the withdrawal card shows all three clocks.
- **Mixing up withdrawal clocks** - prevention: injectable, feed and milk-discard are separate rows with separate units; recovery: each row states its own remaining time.
- **Trusting SCC as a vague number** - prevention: the SCC band with a plain label sits beside its price effect; recovery: the milk check shows the dock as a line item.
- **Reading the preview as the settlement** - prevention: the preview is labelled an estimate and the milk check is the settled value, both with units; recovery: the inbox card pairs the two.

## Emotional experience and pacing

- **Before:** rhythm and responsibility - animals that need you twice a day.
- **During:** steady focus with a recurring twinge at the tank temperature and SCC trend.
- **After:** a clean milk check is quietly satisfying; a refused load is a fair, explained setback.
- **Peak and ending:** the milk check landing in the inbox is the daily peak and ending; the rhythm is the long arc. Remove panic - the tank should warn before dump temperature, not at it.

## Juice and feedback moments

- **Milking** (level 2): litres flow into the tank gauge and the session counter ticks; reduced motion: numeric litres update; sound: soft churn, opt-in.
- **Milk check** (level 2): the inbox card stamps the grade and the net rolls to the settled figure; reduced motion: final figures; sound: none.
- **Tank cooling** (level 1): the thermometer settles toward 3 °C with a "good" label; reduced motion: instant value; sound: none.
- **Mastitis detected** (level 1): a health card appears with the cow and the discard clock; reduced motion: same; sound: none.

## Open questions

- Is twice-daily milking too repetitive over a long run, and should the rhythm compress after the first lactation?
- Do students read SCC as a herd-level penalty or as a cow-level disease before the first refused load?
- Should the dump consequence be reversible once, as a lesson, before it becomes permanent?
- Is the ship-time preview identical to the settlement, or do grade and docks settle later, and how should that gap be labelled?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tank gauge shows the 3/4/9 °C thresholds and the dump consequence.
- [ ] The TMR shows all four components as required.
- [ ] SCC and mastitis cases are visible and drive the price before the player ships.
- [ ] All three withdrawal clocks are shown separately.
- [ ] A blocked shipment names WITHDRAWAL / TEMPERATURE / SCC in plain language.
- [ ] Dry-off at the right day is prompted and its consequence explained.
- [ ] Milk, calf and cull-cow sales are distinct, and manure is reachable from the herd.
- [ ] The milking schedule shows its labour and mastitis-hazard difference.

## Core dependencies (out of scope)

- Lactation curves, mastitis probabilities, SCC price bands and component yields are engine calibration.
- Class III and component prices are catalog/engine market truth.
- HPAI hold and withdrawal durations are engine compliance rules.
- Heat and cold stress come from the weather system; the UI displays the signal.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - `DairyHerdRow` deliberately matches `scc`, `mastitisCases` and `milkingsPerDay` in `DAIRY_KEY` (`dairy-plan.ts:102-103`) but has none of those fields (`dairy-plan.ts:74-88`), so the desk filters on data it then discards. - _likely addressed - verify_ (wave: "complete herd projection")
  - `parlourCrew` (due/done/missed milkings, qualified crew, withdrawal ticks, SCC, tank °C) is observed (`observe-views.ts:4687-4709`) but is not in any typed `TurnContext` field and no `_astro` file reads it. - _likely addressed - verify_ (wave: "herd standstill/withdrawal")
  - The tank is farm-level, not herd-level: `bulkTankObservation(dairyHerds)` (`observe-views.ts:3487`) means every Milk room repeats one temperature and a student cannot tell which cow contaminated the load. - _likely addressed - verify_ (wave: "complete herd projection")
  - The gauge is a current reading with no 3/4/9 °C marks, no trend and no dump threshold (`dairy-desk.tsx:143-161`); heat-leak is invisible until critical. - still open
  - There is no dry-off guided verb: the engine action exists (`registry-livestock-husbandry.ts:1580`) but the catalog has no entry and the alert names a tool, not a button (`observe-alerts.ts:1765`). - _likely addressed - verify_ (wave: "species verbs")
  - No milk-check settlement card and no grade/component projection; the sale is a generic product form and `milkSummary` carries no price (`dairy-plan.ts:205-237`). - still open
  - The Animals desk's herd page has no dedicated milking tab (`animals-desk.tsx:517-548`); milking lives only in tool forms. - _likely addressed - verify_ (wave: "species module registry")
  - `suggestions.ts:97-341` never nudges "cool the tank" or "ship milk"; `tutorial.ts:70-107` has no dairy objective. - still open
  - No autonomy label distinguishes a model-chosen milking or dry-off from a player one; the Milk room buttons are unlabelled (`dairy-desk.tsx:205-227`). - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: `DairyHerdRow` now reads `scc`, `mastitisCases`, qualified crew and milk fat/protein from the parlour/milk slices (`dairy-plan.ts:265-300`), the tank line shows the engine's target/safe-max/full-dump marks with a band label and dump threshold (`dairy-desk.tsx:158-176`; `dairy-plan.ts:40-100`), the herd page renders the per-herd Milk room (`animals-desk.tsx:1095-1128,3140`), dairy tabs come from `speciesModule` (`herd-plan.ts:1055-1071`) and a guided `dairy-dry-off` action exists (`action-catalog.ts:963-971`). Still not found: fixed 3/4/9 °C ticks, the milk-check settlement card with grade/docks, a dairy suggestion or tutorial objective, and an autonomy label on milk-room buttons.
