# Auto scraper - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-03-auto-scraper.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the scraper is a real automation asset (4,000,000¢ capital, 240,000¢ annual maintenance, 2 kW, 1 h saved, 0.25 h kept, 60-head gate) and the Equipment desk renders its condition gauge with the 10% service marker, power badge, rule state, labour split and service/sell verbs beside a nightly log and power panel; but the pen it cleans and the manure it removes are nowhere on screen, no surface attributes a manure delta to it, and a night where it removed nothing is logged as an execution rather than "no change".

## What the prompt asks for

- A Machinery card in Holdings, an Automation entry, a pen "Cleanliness" line, and a manure-stream delta in the Holdings card.
- The effect stated honestly: the pen is scraped and roughly 40% less manure accumulates in the herd stream - a reduced trend, never an empty pen.
- The upkeep loop taught: 2 kW, night-by-night condition wear, 240,000¢ service, and a worn scraper that quietly stops.
- The binding rule made visible: `overnight_work_continuation` must be bound, or nothing runs.
- The trade shown: 1 h/day saved, 0.25 h/day still required, plus the manure-handling relief.
- A nightly log that says "ran - manure build-up reduced" or "did not run: no power / no rule", and reports a no-op night as such.
- Buy, bind, service, sell and manual-clean verbs with preview and confirmation, plus the 60-head minimum and the asset cap.
- Warnings that persist until resolved: scale not met, no rule, no power, worn out, cap reached.
- A Power card showing the 2 kW draw against supply.
- An empty state naming the cost, the head requirement and what the scraper does.
- In-dialog receipts for Buy, Service and Sell, and the deal visible before commitment ("capital X¢ + 2 kW of Y kW supply - cuts manure build-up ~40%").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scraper card with condition + 10% marker, 2 kW chip, rule chip, last run | partial | partial | no | asset card `equipment-desk.tsx:2175-2272`; gauge `:2204-2215`; power badge `:2195-2197`; last run `:2229-2234` |
| Rule shown in player words ("Night work · pen H-2") | partial | partial | no | raw kind badge `equipment-desk.tsx:2183-2186`; plain summary one layer down `:2332-2334`, `automation-plan.ts:718-719`; target id `:2219` |
| Bind rule action with picker | partial | partial | no | `equipment-desk.tsx:2105-2130`, `:2293-2330`; generic `set_automation` `operations.ts:388-520` |
| Manure reduction visible and attributed | no | no | no | no pen line in the desk; herd `manureKg` is not projected (`observe-views.ts:4107-4200`, `protocol.ts:3426-3458`) |
| The 40% / engine multiplier stated honestly | no | no | no | engine only `automation-effects.ts:338-365` |
| 2 kW against supply | partial | partial | no | badge `equipment-desk.tsx:2195-2197`; fleet load `:2143-2153`; `power-panel.tsx:158-247` |
| Condition wear and service with fee | partial | partial | no | `equipment-desk.tsx:2198-2215`, `:2241-2255`; prorated repair `automation-assets.ts:533-590` |
| Nightly ran / not run with reason | partial | partial | partial | notices `automation-plan.ts:374-418` at `equipment-desk.tsx:2413-2478`; day recap `day-recap-dialog.tsx:91-140` |
| A no-op night reported as no change | no | no | no | silent effect `automation-effects.ts:347-348`; raw reason `asset_executed:auto_scraper` `automation.ts:761-766` |
| Labour saved / still required | partial | partial | no | fleet header `equipment-desk.tsx:2154-2159`; card `:2221-2227`; absent from the crew panel |
| 60-head gate and cap visible before buying | no | no | no | refusal data only `operations.ts:700-730`; cap header only once an asset exists `equipment-desk.tsx:2136-2141` |
| Buy verb with preview and confirmation | no | partial | no | no catalog entry in `action-catalog.ts`; generic tool index over `buy_automation` `operations.ts:674-735` |
| Sell verb with resale and rule unbind | partial | partial | no | Sell button `equipment-desk.tsx:2257-2268`; `sell_automation` `operations.ts:736-786` |
| Manual pen-cleaning fallback beside the machine | partial | partial | no | `clean-feedlot-pen` `action-catalog.ts:145-152`; pen chore `species-husbandry.ts:680-685`; routine `routine-husbandry.ts:93-101` |
| Warnings persist until resolved | partial | partial | no | destructive badges `equipment-desk.tsx:2188`, `:2198-2202` |
| Empty state with cost, head requirement and effect | no | no | no | generic text `equipment-desk.tsx:2009-2012` |
| AI decision, rule binding and manure delta | no | no | no | trace names tools only `decision-trace-panel.tsx:70-90,135` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The pen does not exist as a UI entity. The Manure desk lists lagoons, pits, stockpiles and application records (`manure-desk.tsx:1159-1200`, `:650-710`) but no per-herd manure stock, and the herd projection drops `manureKg` (`observe-views.ts:4107-4200`, `HerdView` `protocol.ts:3426-3458`), so no "Cleanliness" line can be truthful yet.
- The effect wording is absent and the prompt's wording is imprecise: the engine multiplies the herd's standing manure by 0.6 (`automation-effects.ts:355`), removing 40% of what is there per run, not 40% of the accumulation rate. Copy must be engine-authored and the pen line must show a reduced trend, never an empty pen.
- Nothing attributes a manure delta to the machine: the notice is the generic "Automatic scraper removed accumulated manure" (`automation-effects.ts:362`) with no herd and no kilograms, and `automationLogEntries` passes it through unchanged (`automation-plan.ts:379-418`).
- A no-op night is misreported. With no manure the effect returns no notes (`automation-effects.ts:347-348`), `didWork` is false so no wear is charged (`automation.ts:188-226`), yet the execution row records `applied:false, reason:'asset_executed:auto_scraper'` (`automation.ts:761-766`) and the day recap prints that raw reason (`day-recap-dialog.tsx:127-130`); the Nightly farm log, which reads notices only, is silent (`equipment-desk.tsx:2417-2421`).
- The rule is shown as a raw engine id: `Rule: overnight_work_continuation` (`equipment-desk.tsx:2183-2186`) and the catalogue prints the kind (`:2303`); the plain sentence lives one layer down (`:2332-2334`).
- The last-run join misses rule-path nights: the card matches `ruleId === "asset:<id>"` (`observe-views.ts:2748-2751`) while the rule loop records the rule id (`automation.ts:542-743`), so a successful night can read "Last run: Not published" (`equipment-desk.tsx:2229-2234`).
- The buy decision has no player entry: no automation verb exists in `action-catalog.ts`, so `buy_automation` appears only through the tool index with a generated form; the 60-head gate, cap and 2 kW check appear only after a refusal (`operations.ts:700-730`), and the manure relief is never previewed.
- There is no scraper empty state or tutorial beat: the generic "No automation, controller or transfer records reported." (`equipment-desk.tsx:2009-2012`) is all, and `tutorial.ts`, `hints.ts` and `suggestions.ts` never mention scraping or manure overflow.
- Two different money facts share one word. The Service button shows the condition-prorated repair (`equipment-desk.tsx:2251-2255`, `automation-assets.ts:533-590`) while the 240,000¢ annual maintenance is charged at the year boundary and never appears on the card.
- The crew panel does not carry the labour trade: 1 h saved / 0.25 h kept live only in the automation header (`equipment-desk.tsx:2154-2159`) and card (`:2221-2227`), not on the People desk.
- Scale and cap warnings are not persistent: the cap reads only when an asset exists (`equipment-desk.tsx:2136-2141`) and the 60-head refusal is a transient dialog result.
- The manual fallback is not beside the machine: pen cleaning is a species chore in the Animals desk (`animals-desk.tsx:1579-1650`, `species-husbandry.ts:680-685`), its next step prints the raw string `manage_livestock action=pen_cleaning` (`animals-desk.tsx:1625-1627`), and the Equipment card never links to it.
- The power card never names the scraper: `PowerPanel` lists total load and paused assets (`power-panel.tsx:182-247`), and the 2 kW attribution stays on the asset card alone.

## Proposed UX

- **Scraper card** at the top of the Equipment automation card: "Auto scraper · pen H-2", condition gauge with the 10% marker, a `2 kW of 20 kW backup` chip, a rule chip reading "Night work · bound" or "No rule - idle", and one verdict line: "Last night: ran · manure removed" or "did not run - no power".
- **Pen cleanliness strip** on the same card: the bound pen's manure stock as a gauge with a trend arrow, an on/off comparison ("with scraper ↓ · without it ↑"), and the sentence "Each run removes about 40% of the manure in the pen; it does not empty it." Every figure is an estimate until the weekly settled delta.
- **Weekly avoided-manure tally** in kilograms with the week number, labelled estimate, expanding into the last seven nightly lines.
- **Nightly lines written for this machine**: "Day 12 · scraper ran on pen H-2 · manure 1,240 -> 744 kg" or "Day 12 · did not run · no rule bound -> Bind rule". A zero-change night reads "no change - the pen was already clean", never an avoided figure.
- **Buy dialog**: asset picker with a scraper glyph, capital line, 2 kW against current supply, live gate text ("Needs 60 head - you have 42"), cap count, and the effect paragraph. The receipt states cash settled once, the first night it will run, and prompts the rule bind.
- **Bind picker**: pen/herd by name with head count, the rule shown as "Night work" with one plain sentence, defaulted to the only asset - never a typed rule id.
- **Service and Sell dialogs**: condition 12% -> 100% with the prorated fee and the annual upkeep stated separately; Sell shows the resale line, the NAV removal and the rule it unbinds.
- **Empty state**: "No scraper yet. Pens fill with manure each day; a scraper costs 4,000,000¢ and needs 60 head, and cuts the build-up about 40%."
- **Warning stack** that survives until resolved (scale, no rule, no power, worn, cap), each warning carrying its verb.

## Data and server needs

- Project the bound herd's `manureKg` and the per-run removal into the herd view or a dedicated automation slice; neither `HerdView` nor `projectHerdBlocks` carries it today (`protocol.ts:3426-3458`, `observe-views.ts:4107-4200`).
- Publish a last-run join keyed the way the rule loop records it, or a `lastRun` on the asset itself (`observe-views.ts:2748-2751` vs `automation.ts:743`).
- Emit a structured scraper notice with herd id, kilograms before/after and a no-op code when nothing was removed, so `automationLogEntries` can label it (`automation-plan.ts:334-343`).
- Add `capitalCents`, `annualMaintenanceCents`, `minScale`, `currentScale` and the cap to the automation slice so the buy card shows current state rather than a refusal (`AutomationAssetDeskView` `protocol.ts:1968-1990`).
- Add `buy_automation` and a fuller `set_automation` as catalog actions with `assetKind`, `assetId`, `herdId` and `ruleType` pickers.
- Resolve `linkedId` to a pen/herd display name in the slice; it is a bare id in the card today (`equipment-desk.tsx:2219`).
- Publish the weekly avoided-manure total, or the daily removal series the client can sum without inventing a rate.
- Surface the automation labour split where the crew panel reads labour, or link the two.

## Accessibility

- Keyboard path: Office -> Equipment -> Automation -> asset card -> Bind/Service/Sell. The action dialog already traps focus and restores it (`action-dialog.tsx:217-230`); the asset verbs are plain buttons (`equipment-desk.tsx:2242-2268`).
- Condition stays text + percentage + gauge, never colour alone: the gauge prints `target 10%` (`equipment-desk.tsx:2204-2215`) and the badge adds "Service due"/"Worn out".
- Manure figures need one unit (kg), tabular figures and one format; the card mixes `money()` on the fee with bare kW and h/day (`:2253`, `:2196`, `:2223`).
- The nightly log's 12-row cut (`equipment-desk.tsx:2424, 2472-2477`) must keep older entries reachable instead of dropped.
- Reduced motion: no scraper animation; the trend arrow and delta update instantly.
- At 360 px the pen strip stacks under the title; the card already wraps (`:2180`, `:2240`) but the rule Edit/Cancel pair shares one line (`:2374-2400`).
- Axe: the pen gauge needs accessible value text, and a disabled Buy must carry its reason in its accessible name.

## Player mental model and learnability

- **Prerequisites:** manure accumulates in pens, cleaning is a chore, and machines need power and service.
- **Likely misconception:** the scraper empties the pen. It removes about 40% of the standing stock per run, so the line must show a reduced trend and the copy must say it does not empty.
- **First success:** bind Night work and see the first nightly line with a falling manure figure.
- **Teaching order:** manure overflow -> the pen line -> the purchase -> rule binding -> the nightly delta -> condition and service.
- **Safe practice:** it appears after 60 head and a first manure event, with manual cleaning still available.

## Usability risks

- **Expecting a clean pen** - prevention: the on/off comparison and "does not empty it"; recovery: the weekly delta explains the remainder.
- **Forgetting the rule** - prevention: the unbound chip and idle line; recovery: Bind rule one click away.
- **Ignoring wear** - prevention: the 10% marker and service alert; recovery: prorated service.
- **Misreading a quiet night** - prevention: "no change" wording; recovery: the line links to power and rule state.
- **A disabled Buy with no visible reason** - prevention: live gate text in the dialog; recovery: the reason links to the herd list.
- **A missing delta read as zero** - prevention: "no change" with the cause, never a 0 kg avoided bar; recovery: the line opens the power and rule state.

## Emotional experience and pacing

- **Before:** mild drudgery - the manure pile is winning.
- **During:** steady relief as nightly lines post a delta.
- **After:** the pen feels managed and the pile is shrinking.
- **Peak and ending:** the first week summary is the peak; the service reminder closes the loop. Remove resentment - the chore becomes a solved problem.

## Juice and feedback moments

- **Nightly scrape** (level 1): the manure gauge steps down and the delta posts; reduced motion: numeric update; sound: none.
- **Purchase** (level 1): the capital line posts with the 2 kW chip; reduced motion: same; sound: none.
- **Weekly manure summary** (level 2): the tally counts once to the settled total and can be skipped; reduced motion: final number; sound: none.

## Open questions

- Is a 40% removal legible enough that students attribute it to the machine and not to time?
- Do students regret the purchase because manual pen cleaning still appears?
- Should the pen line show a running total of avoided manure or only the weekly delta?

## Acceptance criteria

- [ ] A student can buy, bind and service the scraper without reading JSON or a tool name.
- [ ] Purchase and service show a preview and a confirmation.
- [ ] Nightly results and condition events appear in the log, and a no-op night reads "no change".
- [ ] The manure reduction is visible on the pen line and attributed to the scraper.
- [ ] Power loss or a worn condition stops it and names the next action.
- [ ] The 60-head minimum and the asset cap are visible before the buy attempt.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once and shows the rule it unbound.
- [ ] The card states condition as a percentage with a text state, the 2 kW load against supply, the bound rule in player words and the last run.
- [ ] Buy and Service preview the cash line, the power change and the effect before confirmation, and the receipt settles each once.
- [ ] The 40% figure is labelled an estimate until the weekly settled delta, and a missing delta is not shown as zero.
- [ ] At 360 px the card and dialogs do not overflow horizontally, and axe is clean with the purchase dialog open.

## Core dependencies (out of scope)

- The 0.6 manure multiplier, condition decay and power gating are engine rules.
- Herd manure production and nutrient content come from the livestock and nutrient systems.
- Power comes from the power system.
- Whether the weekly avoided figure is engine- or client-derived needs an engine decision.
