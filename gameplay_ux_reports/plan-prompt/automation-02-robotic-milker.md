# Robotic milker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-02-robotic-milker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the milker exists as an engine automation asset with the exact 18,000,000¢ capital, 900,000¢ service, 6 kW load, 4 h saved and 1.5 h residual labour, and the Equipment desk renders its condition, rule state, service and resale beside a nightly log and power panel; but the herd has no robot/manual/milked chip, there is no payback panel, no "it stamps the day, it does not create milk" statement on screen, and the manual milking fallback is not next to the robot card.

## What the prompt asks for

- An 18,000,000¢ capital decision with a clear payback story: 4 h/day saved, 1.5 h/day still needed.
- Exactly what the robot does: it marks the herd milked for the day; milk still comes from the milking path, and the UI must not claim it mints milk.
- Upkeep: 6 kW, condition wear every night, a 900,000¢ service, and a worn robot that stops.
- A real rule binding: `set_milking` is the milker's rule, and the player can see when it is bound and when it is not.
- The manual milking action always available, so a power cut or a broken robot never strands the herd silently.
- A Dairy barn machine slot, an Automation card, a "Milking covered today" chip on the herd, and service/power alerts.
- Manual tools for buying, binding `set_milking`, servicing, selling and checking status; the dairy milking tool stays separate.
- AI purchase, binding, service and outage-response calls with the nightly outcome.
- The loop: notice condition, power, rule, last milked day, herd status -> buy/bind/service/sell/milk manually -> confirm with a payback panel -> read the nightly log ("milked - missed milkings 0" or "did not run: no power") -> verify the milk check and tank.
- A herd picker listing lactating dairy herds only, with days in milk and head count; the rule shown in the player's words ("Milking day").
- A milker card with a condition bar and 10% marker, a 6 kW chip, rule chip, bound herd, last run, 4 h saved and 1.5 h still required.
- An investment panel: capital, annual upkeep, payback estimate in days, and a comparison against manual milking labour.
- A nightly log of milked / not milked with the reason.
- A herd milking chip: "Milked today by robot" versus "Not milked - action needed", linking to both the robot and the manual action.
- A power card: 6 kW draw against grid or generator reserve.
- An empty state: "No milker yet. Manual milking takes X h/day; a robot costs 18,000,000¢ and saves 4 h/day."
- Pre-commit full price, upkeep, power, labour saved, herd-size check, and a plain "what it does / what it does not do" list.
- Post-commit nightly stamps, condition change, labour line, and the milk check unaffected except by the milking schedule.
- Warnings: no power, worn out, rule unbound, no lactating herd, herd not milked today.
- Honesty: if the robot runs but there is no milk lot, the UI says milk comes from the milking path, not the robot.
- A purchase dialog with cash before -> after, 6 kW against reserve, 4 h saved and 1.5 h kept, and a payback labelled estimate with assumptions.
- Receipts for purchase, binding and service (asset, rule, herd, next night's expected stamp) with the manual fallback one click away.
- Appearance after a dairy herd has been milked manually for a few days; the payback panel unlocks after a milk check.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Milker asset card with condition, 10% marker, 6 kW, rule, herd, labour | partial | partial | no | `automationStatusSlice` (`automation-plan.ts:505-667`) at `equipment-desk.tsx:2134-2277`; profile (`automation-profiles.ts:79-90`) |
| Rule binding for `set_milking` | partial | partial | no | rule catalogue (`equipment-desk.tsx:2279-2411`); plain summary (`automation-plan.ts:720-722`); generic `set_automation` (`operations.ts:388-460`) |
| "It stamps the day, it does not create milk" on screen | no | no | no | the engine says it (`automation-effects.ts:304-350`; `operations.ts:846-897`), but the UI slice has no `milkingEffect` (`protocol.ts:1967-1990`) |
| Herd milking chip (robot / manual / not milked) | no | no | no | `MilkingPanel` shows done/due/missed (`animals-desk.tsx:1101-1125`); no source chip; `lastMilkDay`/`missedMilkings` are not projected (`observe-views.ts:5370-5385`) |
| Manual milking fallback beside the robot | partial | partial | no | dairy actions live on the Dairy desk (`dairy-desk.tsx:277-299,386-414`); the Equipment desk has no link |
| Payback / investment panel | no | no | no | no payback computation anywhere; the labour split is printed at `equipment-desk.tsx:2149-2159` |
| Purchase with full price, 6 kW and 40-head gate | partial | partial | no | `buy_automation` (`operations.ts:674-735`); gate only on refusal (`operations.ts:700-717`); no catalog chore (`action-catalog.ts`) |
| Service with 900,000¢ fee | partial | partial | no | Service button with fee (`equipment-desk.tsx:2241-2255`); `service_automation` (`operations.ts:788-842`) |
| Nightly milked / not milked log | partial | partial | no | `automationLogEntries` (`automation-plan.ts:320-418`) at `equipment-desk.tsx:2413-2478`; `AUTOMATION_MILKING_DONE` (`automation-plan.ts:352-362`) |
| Power 6 kW against reserve | partial | partial | no | `PowerPanel` (`equipment-desk.tsx:2480-2486`; `power-panel.tsx:124-266`); HUD grid line (`farm-summary.tsx:344-362`) |
| Tank and milk check verification | partial | partial | no | Dairy desk tank (`dairy-desk.tsx:154-176`); no cross-link from the milker card |
| Empty state with cost and labour | no | no | no | generic "No automation, controller or transfer records reported." (`equipment-desk.tsx:2009-2012`) |
| Warnings (no power, worn, unbound, no herd, not milked) | partial | partial | no | badges (`equipment-desk.tsx:2183-2202`); power alerts (`power-panel.tsx:435-457`); no herd-not-milked chip |
| AI purchase/bind/service/outage outcome | no | no | partial | decision trace names tools only (`decision-trace-panel.tsx:70-90,135`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The honesty line is absent: the engine states the milker is stamp-only (`automation-effects.ts:304-350`; `get_automation_status` returns `milkingEffect`, `operations.ts:846-897`), but `AutomationAssetDeskView` (`protocol.ts:1967-1990`) drops it and no screen says "it does not create milk".
- No herd milking chip: `MilkingPanel` reports milkings done/due/missed (`animals-desk.tsx:1101-1125`) but never "milked by robot" versus "milked manually" versus "not milked", and the robot's `lastMilkDay`/`missedMilkings` are not in the observation (`observe-views.ts:5370-5385`).
- No payback panel: capital, annual upkeep, labour saved and residual labour exist in the profile (`automation-profiles.ts:79-90`) and the automation header (`equipment-desk.tsx:2149-2159`), but no payback estimate, assumptions or manual-milking comparison is computed or labelled.
- The purchase entry is the generic tool index: `buy_automation` has no catalog chore (`action-catalog.ts`), the 40-head gate appears only on refusal (`operations.ts:700-717`), and the price is not shown until the form is open.
- No "what it does / does not do" list in the purchase flow; the rule summary (`automation-plan.ts:720-722`) is the only honest sentence and it lives in the rule catalogue, not the buy dialog.
- The manual fallback is not beside the robot: the milking verbs are on the Dairy desk (`dairy-desk.tsx:277-299,386-414`) and the Equipment desk never links to them, so a power cut on the milker card offers no "Milk manually" button.
- No herd-not-milked warning on the Guided Farm HUD or the herd card; the only signal is the power count inside Run details (`farm-summary.tsx:344-362`) and the nightly log.
- The last-run join misses rule-bound nights (`observe-views.ts:2748-2755` looks for `asset:<id>`; `automation.ts:743` records the rule id), so the milker card can read "Last run: Not published" after a successful night.
- The nightly log prints the engine message (`equipment-desk.tsx:2466`) but does not say "missed milkings 0" as a structured line, and the herd is not linked from it.
- No tank or milk-check cross-link from the milker card, so the player cannot verify the "milk still comes from the milking path" claim in one click.
- No milker machine slot in the barn map; the Dairy herd card is generic (`farm-board.tsx:205-260`).
- No service/power alert on the HUD beyond the power detail line; the 10% marker is only visible inside the Equipment desk (`equipment-desk.tsx:2204-2215`).

## Proposed UX

- **Milker card**: a robot glyph, "Robotic milker · Dairy herd H-1", a `6 kW` chip with the source ("6 kW - grid" / "6 kW - generator"), a condition bar with the 10% marker, a rule chip ("Milking day · bound" or "No rule - idle"), "Last night: stamped 2 of 2 milkings", "4 h/day saved · 1.5 h still needed" and three verbs: Bind rule, Service, Milk manually.
- **Herd chip** on the dairy herd card and the Dairy desk: "Milked today by robot" / "Milked manually" / "Not milked - action needed", each with its next action and a link to both paths.
- **Investment panel** in the buy dialog: capital, annual upkeep, 6 kW against backup reserve, labour saved and kept, and "Payback about N days at today's milking labour cost" labelled an estimate with the labour rate and herd size as assumptions; a slider to see the estimate at another labour cost.
- **Honesty block** in the buy dialog and the card: "What it does: stamps the milking day for the bound dairy herd. What it does not do: create milk. Milk still comes from the milking path - collect with the parlor or robot, then the tank, withdrawal and SCC gates apply."
- **Nightly log line**: "Day 12 · Robotic milker stamped 2 milkings for Dairy herd · 0 missed · 1.5 h hands" or "did not run: no power -> Check power / Milk manually".
- **Buy dialog**: herd picker of lactating dairy herds with days in milk and head, full price, upkeep, 6 kW, labour trade, 40-head check, cash before -> after, and a receipt with the rule, herd and next night's expected stamp.
- **Power card link**: the 6 kW draw appears against generator reserve, with a "Report outage" and "Refuel" verb (already `power-panel.tsx:250-263`).
- **Empty state**: "No milker yet. Manual milking takes X h/day; a robot costs 18,000,000¢ (180,000.00) and saves 4 h/day, with 1.5 h still needed."

## Data and server needs

- Publish the milker's `milkingEffect` honesty string and the herd's `lastMilkDay` / `missedMilkings` / `milkedBy` in the herd view, so the chip is engine truth.
- Fix the last-run join (`observe-views.ts:2748-2755`) or publish a per-asset last run.
- Publish the payback inputs: the labour-hour valuation, current milking hours and herd size, so the payback can be computed and labelled an estimate.
- Publish the 40-head gate, asset cap and 6 kW profile to the purchase form as current state, not only on refusal (`operations.ts:700-717`).
- Publish the bound herd's display name, days in milk and head on the automation asset row (`AutomationAssetDeskView`, `protocol.ts:1967-1990`).
- Expose `buy_automation`, `set_automation`, `service_automation` and `sell_automation` as catalog actions with `assetKind`, `herdId` and `assetId` pickers.
- Link the milker card to the Dairy desk tank and the milking verbs, or embed the manual milking action in the card.

## Accessibility

- Keyboard path: barn -> milker card -> actions; the purchase dialog must trap focus and return it to the card (`action-dialog.tsx:137`).
- Status must be text plus icon; the power chip's name must include the kW and the source ("6 kW - grid"), as the prompt asks.
- Money must use tabular figures and one currency format; the card mixes `money()` on the service fee (`equipment-desk.tsx:2252-2254`) with raw `kW` and `h/day`.
- The payback chart needs a text summary and a table; there is no chart today.
- Reduced motion: no robot animation; the stamp chip flips instantly.
- At 360 px the investment panel and nightly log must stack without horizontal overflow; the action rows use `flex-wrap` (`equipment-desk.tsx:2240`), but the rule rows put Edit/Cancel on the same line (`equipment-desk.tsx:2373-2400`).
- Axe: the "not milked" chip must be in the herd's accessible name, and the disabled milk action must carry its reason.

## Player mental model and learnability

- **Prerequisites:** milking takes labour hours a day, and dairy machines need power and service.
- **Likely misconception:** the robot produces milk. It only marks the herd milked for the day; the milk still comes from the milking path, so the payback panel must list what it does and does not do.
- **First success:** bind `set_milking`, see "Milked today by robot" on the herd chip, and find the milk check unchanged in quality.
- **Teaching order:** the labour math (4 h saved, 1.5 h kept) -> rule binding -> the night stamp -> power and service -> manual fallback.
- **Safe practice:** the milker appears only after the player has milked manually for a few days, so the fallback is already familiar.

## Usability risks

- **Expecting the robot to mint milk** - prevention: the honesty line says the milk comes from the milking path; recovery: the nightly log and milk check are shown together.
- **Being stranded by an unbound rule or outage** - prevention: the herd chip reads "Not milked - action needed" and the error names the fix; recovery: "Milk manually" always works.
- **Skipping service on an 18,000,000¢ asset** - prevention: the 10% marker with a service alert; recovery: one-click service.
- **Trusting the payback estimate as certain** - prevention: "about N days at today's labour cost" with assumptions visible; recovery: the panel shows the estimate at a different labour cost.
- **A "milked" stamp while the tank is empty** - prevention: the herd chip and tank widget are shown together, and the honesty line repeats the source; recovery: the milk check shows the actual litres.
- **A worn robot that still looks running** - prevention: the status chip derives from condition + rule + power; recovery: Service is the primary action at 10%.

## Emotional experience and pacing

- **Before:** awe at the price tag and hope for a calmer morning.
- **During:** reassurance each night the log stamps a milking, tension when power fails.
- **After:** quiet pride in a big investment that holds - or a lesson about upkeep.
- **Peak and ending:** the first robot-milked morning is the peak; the quarterly payback review is the ending. Remove smugness - the robot complements, never replaces, the dairy path.

## Juice and feedback moments

- **Robot milking stamp** (level 2): the herd chip flips to "Milked today by robot" and the log line posts; reduced motion: instant chip; sound: none.
- **Purchase** (level 1): the capital line posts to the ledger with a payback meter; reduced motion: static meter; sound: none.
- **Power failure** (level 1): the card shows "did not run: no power" with the manual button; reduced motion: same; sound: none.

## Open questions

- Is an 18,000,000¢ purchase meaningful in a short run, or only in a long-save mode?
- Do students understand "marks the milking day" before or only after the first milk check?
- Should the robot ever be allowed to fail silently once, as a lesson?

## Acceptance criteria

- [ ] A student can buy, bind and service the milker without reading JSON or a tool name.
- [ ] The purchase shows a payback preview and requires confirmation.
- [ ] Nightly outcomes appear in the log and inbox.
- [ ] The UI never claims the robot creates milk; it marks the milking day.
- [ ] A power cut or worn condition stops it and offers manual milking.
- [ ] The 40-head minimum and the asset cap are enforced clearly.
- [ ] Labour saved and residual labour appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The herd shows a clear "not milked" state when both paths fail.
- [ ] The purchase dialog shows full price, upkeep, 6 kW, labour saved and kept, and a payback labelled estimate with assumptions.
- [ ] Every money and power figure is unit-labelled and formatted; no raw rule name or asset id appears on a player surface.
- [ ] Buying, binding and servicing end on an in-dialog receipt; nightly outcomes post to the log and inbox.
- [ ] The herd chip distinguishes robot, manual and not milked, each with the next action.
- [ ] A test would fail if the UI claimed the robot creates milk or if a power cut stopped offering manual milking.

## Core dependencies (out of scope)

- The exact `set_milking` effect, condition decay and power gating are engine rules.
- Milk production, tank temperature and mastitis come from the dairy system.
- Generator and grid behavior come from the power system.
- Labour-hour valuation is the worker system's truth.
