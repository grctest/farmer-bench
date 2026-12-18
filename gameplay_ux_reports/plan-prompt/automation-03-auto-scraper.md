# Auto scraper - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-03-auto-scraper.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the strongest automation case in this batch. The engine publishes a complete scraper profile (4,000,000¢ capital, 240,000¢/yr service, 2 kW, 60-head gate, 1 h/day saved with 0.25 h still required, rule `overnight_work_continuation`) (`src/farmbench/engine/automation-profiles.ts:84-94`), a nightly delivered notice naming the kilograms moved (`src/farmbench/engine/automation-effects.ts:515-516`), and a classified log entry (`AUTOMATION_SCRAPING_DONE` -> "Delivered") (`src/_astro/src/game/automation-plan.ts:354-364`, `:391-397`). The Equipment desk renders an installed-asset card with condition + 10% marker, kW, rule, target, last run, labour and Service/Sell (`src/_astro/src/components/game/equipment-desk.tsx:2310-2452`) and a nightly log (`:2585-2647`). What is missing is everything a student needs *before* buying: there is no scraper-specific buy dialog, no 40%/manure-reduction explanation, no head-count preview, no "no change" honesty for a no-op, and no manure-stream delta on a Holdings/pen card. The generic rule drawer also misreports a bound scraper as "No rule" because it reads a different record than the installed card (`equipment-desk.tsx:2222-2226`, `:2255-2307`; `automation-plan.ts:195-239`).

## What the prompt asks for

- A Machinery card in Holdings with condition, 2 kW, bound rule, last run and manure avoided this week.
- A visible pen "Cleanliness" line: manure trend with the scraper on versus off, attributed to the machine.
- A nightly log that says "ran — manure build-up reduced" or "did not run: no power / no rule / worn out."
- Honesty: a night where nothing changed reads "no change," never "applied."
- Buy, bind, service, sell and manual-clean actions with previews and receipts.
- The rule binding (`overnight_work_continuation`) shown as a pen-named "Night work" picker, never a raw rule id.
- Warnings: scale not met, no rule, no power, worn out, cap reached.
- The 60-head minimum, 20-asset cap, 1 h/day saved and 0.25 h/day still required.
- AI cockpit view of the scraper decision, rule binding and nightly manure delta.
- Accessibility: condition/power as text+bar+icon, tabular manure units, Escape with discard guard, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Installed scraper card with condition/10% marker | partial | partial | no | `equipment-desk.tsx:2310-2452`; `MetricGauge target={10}` `:2379-2390` |
| 2 kW chip and power state | partial | partial | no | asset kW badge `equipment-desk.tsx:2370-2372`; seam `power-panel.tsx:130-285` |
| Rule chip / Night work picker | partial | partial | no | rule badge `equipment-desk.tsx:2358-2364`; generic `set_automation` drawer `:2243-2307` |
| Nightly ran / did-not-run log | partial | partial | no | `automationLogEntries` `automation-plan.ts:381-421`, rendered `equipment-desk.tsx:2585-2647` |
| Delivered kilograms in the nightly line | partial | partial | no | engine notice `automation-effects.ts:515-516`; log message passthrough `automation-plan.ts:406-409` |
| No-op honesty ("no change") | partial | partial | no | no-op set `automation-plan.ts:336-345`; "No-op" label `:369-374`; not scraper-specific |
| Service with fee and 10% marker | partial | partial | no | Service button + cost `equipment-desk.tsx:2416-2431`; profile fee `automation-profiles.ts:87` |
| Sell/resale and NAV removal | partial | partial | no | Sell `equipment-desk.tsx:2432-2444`; sale path `automation-assets.ts:568` |
| 60-head gate and 20-asset cap preview | no | partial | no | gate only in engine refusal; cap shown only once an asset exists `equipment-desk.tsx:2314-2316` |
| Manure stream / cleanliness trend | no | partial | no | manure tools exist separately; no trend card on this desk |
| ~40% reduction labelled an estimate | no | no | no | no reduction figure published in any view |
| Labour 1 h saved / 0.25 h still required | partial | partial | no | header `equipment-desk.tsx:2331-2335`; asset line `:2396-2403`; not in crew panel |
| Empty state with cost and labour trade | no | no | no | "No automation, controller or transfer records reported." `:2184-2187` |
| AI scraper decision / rule / delta | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- The rule drawer and the installed card disagree. `automationPlan` warns "No rule bound — nothing will run" (`automation-plan.ts:61`, `:195-239`) from the generic asset record, while the installed card shows a rule (`equipment-desk.tsx:2358-2364`) from the asset slice; binding again collides with the enabled-rule check.
- No scraper purchase dialog. `buy_automation` exists but the frontend buy form is narrow and the head gate/2 kW/reduction appear only on engine refusal; the desk header shows the cap only after an asset exists (`equipment-desk.tsx:2314-2316`). The profile data is published (`automation-profiles.ts:84-94`) but never previewed.
- The reduction promise is absent. The engine reports kg of manure moved (`automation-effects.ts:515-516`), but no UI labels it as a reduction against a baseline or as a ~40% estimate; a student cannot attribute the change to the machine.
- No pen cleanliness/trend card. Manure handling lives in separate tools; `equipment-desk.tsx` has no manure-stream row and the Holdings card has no scraper delta.
- No-op nuance is split. `AUTOMATION_FEED_HELD` is an engine no-op (`automation-effects.ts:165-166`) but is outside the frontend no-op set (`automation-plan.ts:336-345`); a stalled scraper night would read "Notice," not "No-op."
- Last-run join can miss rule nights: the asset slice keys executions by `asset:<id>` (`observe-views.ts:2731-2734`) while rule nights record a rule id — a bound scraper can read "Last run: Not published" (`equipment-desk.tsx:2404-2409`).
- Labour is overstated. The header credits full saved hours for every installed asset regardless of condition or binding (`automation-assets.ts:401-429`), while residual hours are charged each night.
- The empty state is generic (`equipment-desk.tsx:2184-2187`) with no cost, head requirement or labour trade; no AI view of the nightly delta beyond tool names (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **Holdings Machinery / Automation card** (reuse `equipment-desk.tsx:2339-2449`): "Automatic manure scraper · North pen", a `2 kW` chip, condition bar with the 10% marker, a derived status chip ("Running", "No rule", "No power", "Service due", "Worn out"), "Last night: moved N kg of manure", "Avoided this week: N kg (est.)" and "1 h/day saved · 0.25 h still needed".
- **Pen cleanliness line**: a manure-stock trend with on/off comparison, explicitly labelled as the scraper's effect and marked "(estimate)" until the weekly settled delta. A no-op night plots no avoided-manure bar.
- **Buy dialog**: capital 4,000,000¢ (40,000.00), 240,000¢/yr service, 2 kW of Y kW supply, 60-head check (current head vs 60), 20-asset cap, "cuts manure build-up roughly 40%" labelled an estimate, cash before → after, and a receipt with the first night it will run.
- **Bind-rule dialog**: a "Night work" picker naming the pen (from `ruleCatalogue`/`ruleEditPrefill`, `automation-plan.ts:673-705`), an explainer "Keeps the pen's overnight work order running for the bounded hours", never a typed rule id.
- **Service/Sell dialogs**: condition before → 100%, fee, cash before → after; Sale shows the rule it unbinds. Receipts stay on the card until dismissed.
- **Nightly log**: reuse `automationLogEntries` (`automation-plan.ts:381-421`) but add a scraper sentence: "Day 12 · scraper moved 1,840 kg from housing to storage"; a no-op reads "no change — no power / no rule / worn out" with a next-action button.
- **Empty state**: "No scraper yet. Pens fill with manure each day; a scraper costs 40,000.00 and needs 60+ head."
- **AI cockpit**: a job card with the buy/bind/service calls and the nightly kg delta, at level 0-1, no celebration.

## Data and server needs

- Publish the scraper's capital, annual service, kW, hours saved/required and 60-head gate to the buy form from `AUTOMATION_ASSET_PROFILES.auto_scraper` (`automation-profiles.ts:84-94`), not only on refusal.
- Publish a per-asset last-run record keyed to the bound rule so the last-run join (`observe-views.ts:2731-2734`) cannot miss rule nights.
- Publish a weekly avoided-manure delta and a tagged "no change" no-op reason that mirrors the engine notice code, so the card and log cannot disagree; add all engine no-op codes to `automation-plan.ts:336-345`.
- Publish the bound pen's display name on the asset row (`AutomationAssetDeskView`), not only `targetId` (`equipment-desk.tsx:2394`).
- Publish the 20-asset cap and current count before any asset exists (`equipment-desk.tsx:2314-2316`).
- Publish labour saved/required to the crew panel slice, with saved hours following condition and binding (`automation-assets.ts:401-429`).
- Redaction: asset ids are hover titles only; visible labels are the machine name and pen.

## Accessibility

- Keyboard path: Office → Equipment → Automation card → rule drawer → dialog; `action-dialog.tsx:264` handles Escape with a discard guard and `:312-314` sets `role="dialog"`/`aria-modal`.
- Condition and power are text + bar + icon; `MetricGauge` (`components/common/game-ui.tsx:138-202`, `:192`) announces "82% of 100 (target 10%)" — extend to say "service due at 10%".
- Manure kg, kW and h/day need `tabular-nums` and units; the asset card already mixes these (`equipment-desk.tsx:2370-2403`).
- The nightly log is a readable list (`equipment-desk.tsx:2595-2647`) — keep it a semantic list, never canvas.
- Reduced motion: no machine-running animation. At 360 px the condition bar, kW chip and last-run line stack; the rule rows put Edit/Cancel on one line (`:2546-2571`) and need a stack fallback. Axe clean with the buy dialog open.

## Player mental model and learnability

- **Prerequisites:** manure accumulates in pens, cleaning is a chore, and machines need power and upkeep.
- **Likely misconception:** the scraper removes all manure. It cuts accumulation (the prompt's ~40%); the pen line must show a reduced trend, not an empty pen. The UI currently shows neither.
- **First success:** buy the scraper, bind `overnight_work_continuation` to a pen, and read the first nightly "moved N kg" line with the trend flattening.
- **Teaching order:** manure overflow → machine purchase → rule binding → nightly delta → condition and service. The desk's default order (empty state → controllers → rule drawer → installed card) should be inverted toward the installed card first.
- **Safe practice:** appears only after 60 head and one manual manure chore; manual cleaning stays available.

## Usability risks

- **Expecting a clean pen** - prevention: label the effect as a reduction with an on/off comparison; recovery: the weekly delta explains the remainder.
- **Forgetting the rule** - prevention: rule chip as "No rule" and a log that says nothing ran; recovery: "Bind rule" one click away.
- **Ignoring condition wear** - prevention: 10% marker plus service alert; recovery: service restores condition.
- **Misreading a quiet night** - prevention: "no change" rather than "applied"; recovery: the log links to power and rule state.
- **Trust risk — the 40% reduction as settled** - prevention: mark it an estimate until the weekly settled delta; recovery: journal shows the actual avoided figure.
- **A disabled Buy with no visible reason** - prevention: under 60 head or at the cap, the button states "Needs 60 head — you have 42"; recovery: the reason links to holdings.

## Emotional experience and pacing

- **Before:** mild drudgery — the manure pile is winning.
- **During:** steady relief as the nightly line posts a delta.
- **After:** the pen feels managed and the pile is shrinking.
- **Peak and ending:** the first week's reduction summary is the peak; the service reminder closes the loop. Remove resentment — a chore should become a solved problem, not a mystery machine.

## Juice and feedback moments

- **Nightly scrape** (level 1): the manure stock bar steps down and the delta posts; reduced motion: numeric update; sound: none.
- **Purchase** (level 1): the capital line posts with the 2 kW load chip; reduced motion: same; sound: none.
- **Weekly manure summary** (level 2): the avoided figure tallies on the Holdings card; reduced motion: final number; sound: none.

## Open questions

- Is a ~40% reduction legible enough that students attribute it to the machine, or should the weekly delta be the primary number?
- Do students regret buying it because manual cleaning still appears?
- Should the pen line show a running avoided-manure total or only the weekly delta?

## Acceptance criteria

- [ ] A student can buy, bind and service the scraper without reading JSON or a tool name.
- [ ] Purchase and service show a preview and confirmation.
- [ ] Nightly results and condition events appear in the log and inbox.
- [ ] The manure reduction is visible and attributed to the scraper.
- [ ] Power loss or worn condition stops it with a next action.
- [ ] The 60-head minimum and 20-asset cap are enforced clearly.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The card states condition with a text state, 2 kW against supply, the bound rule and last run in player words.
- [ ] A night that did not scrape reads "no change — no power / no rule / worn out," never an avoided-manure figure.
- [ ] The reduction is labelled an estimate until the weekly settled delta; a missing delta is not zero.
- [ ] At 360 px the card and dialogs do not overflow and axe is clean with the buy dialog open.
- [ ] A test would fail if a bound scraper read "No rule" or a no-op read "applied."

## Core dependencies (out of scope)

- The manure multiplier, condition decay, power gating and nightly kg credited are engine rules (`automation-effects.ts:515-516`, `automation-assets.ts:713`).
- Herd manure production and nutrient content come from the livestock/nutrient systems.
- Power comes from the power system; the UI reads the seam (`power-panel.tsx:130-285`).
