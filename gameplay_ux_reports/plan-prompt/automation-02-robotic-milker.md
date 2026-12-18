# Robotic milker - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/automation-02-robotic-milker.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the milker is a real engine asset with the exact 18,000,000¢ capital, 900,000¢ annual maintenance, 6 kW, 4 h saved and 1.5 h residual labour, and its 40-head gate now counts dairy cows only (`automation-profiles.ts:72-83`, `automation-assets.ts:116-138`); the Equipment desk renders its condition gauge with the 10% marker, kW badge, rule state, labour split, Service/Sell verbs, the rule summary "The milker stamps the day; it creates no milk by itself" (`equipment-desk.tsx:2365-2369`; `automation-plan.ts:719-721`), a nightly log, and a power seam panel, and the engine's delivered notice now says it creates no milk lot (`automation-effects.ts:400-405`). What is still missing is the herd side: there is no "milked by robot / milked manually / not milked" chip (the Milk room shows only done/due/missed, `animals-desk.tsx:1202-1208`), no `lastMilkDay`/`missedMilkings` projection, no payback panel, no what-it-does/does-not-do list in the purchase flow, no manual-milking fallback beside the robot card, no tank cross-link, and no barn machine slot. The last-run join also still misses rule-bound nights (`observe-views.ts:2731-2734` vs `automation.ts:797-802`), and the rule target never scopes the effect - the effect reads only the asset's `linkedId` (`automation-effects.ts:1002-1021`).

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
| Milker asset card with condition, 10% marker, 6 kW, rule, herd, labour | partial | partial | no | installed card `equipment-desk.tsx:2310-2452`; gauge `:2379-2390`; kW `:2370-2372`; labour `:2396-2403`; profile `automation-profiles.ts:72-83` |
| Rule binding for `set_milking` | partial | partial | no | drawer bind `equipment-desk.tsx:2243-2307`; catalogue `:2454-2583`; plain summary `automation-plan.ts:719-721`; generic `set_automation` `operations.ts:417-556` |
| "It stamps the day, it does not create milk" on screen | partial | partial | no | card rule summary `equipment-desk.tsx:2365-2369`; engine notice `automation-effects.ts:400-405`; `milkingEffect` returned by the status tool `operations.ts:905-910` but absent from `AutomationAssetDeskView` `protocol.ts:2136-2157` |
| Herd milking chip (robot / manual / not milked) | no | no | no | Milk room shows done/due/missed `animals-desk.tsx:1202-1208`; no source chip; `lastMilkDay`/`missedMilkings` are not projected in `protocol.ts` or `observe-views.ts` |
| Manual milking fallback beside the robot | partial | partial | no | dairy actions `dairy-desk.tsx:280-304`, `:390-415`; no link from the Equipment card |
| Payback / investment panel | no | no | no | no payback computation; the labour split is printed at `equipment-desk.tsx:2318-2337` |
| Purchase with full price, 6 kW and 40-head gate | partial | partial | no | `buy_automation` `operations.ts:703-765`; gate only on refusal `:741-762`; no automation entry in `action-catalog.ts` |
| Service with 900,000¢ fee | partial | partial | no | Service button `equipment-desk.tsx:2416-2430`; `service_automation` `operations.ts:817-874`; prorated repair `automation-assets.ts:499-549`; annual fee separate `:435-493` |
| Nightly milked / not milked log | partial | partial | partial | `automationLogEntries` `automation-plan.ts:381-421` at `equipment-desk.tsx:2585-2647`; `AUTOMATION_MILKING_DONE` `automation-effects.ts:400-405` |
| Power 6 kW against reserve | partial | partial | no | power seam block `power-panel.tsx:162-285`; paused assets `:242-261`; HUD line `farm-summary.tsx:342-362` |
| Tank and milk check verification | partial | partial | no | tank gauge `dairy-desk.tsx:149-170`; no cross-link from the milker card |
| Empty state with cost and labour | no | no | no | generic "No automation, controller or transfer records reported." `equipment-desk.tsx:2184-2187` |
| Warnings (no power, worn, unbound, no herd, not milked) | partial | partial | no | badges `equipment-desk.tsx:2358-2377`; condition alerts `observe-views.ts:5080-5083`; no herd-not-milked chip |
| AI purchase/bind/service/outage outcome | no | no | partial | trace parses tool names only `decision-trace-panel.tsx:86-103`, `:142-160` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The honesty line is only half landed: the card's rule summary now says the milker stamps the day and creates no milk (`automation-plan.ts:719-721` rendered at `equipment-desk.tsx:2365-2369`) and the engine notice repeats it (`automation-effects.ts:400-405`) - partially fixed - but `milkingEffect` is still dropped from `AutomationAssetDeskView` (`protocol.ts:2136-2157`; the tool returns it at `operations.ts:905-910`), and no purchase dialog carries a "what it does / does not do" list.
- No herd milking chip: the Milk room reports milkings done/due/missed (`animals-desk.tsx:1202-1208`) but never "milked by robot" versus "milked manually" versus "not milked", and `lastMilkDay`/`missedMilkings` are not in the observation.
- No payback panel: capital, annual upkeep, labour saved and residual labour exist in the profile (`automation-profiles.ts:72-83`) and the automation header (`equipment-desk.tsx:2318-2337`), but no payback estimate, assumptions or manual-milking comparison is computed or labelled.
- The purchase entry is the generic tool index: `buy_automation` has no catalog chore (`action-catalog.ts` has no automation verb), the 40-head gate appears only on refusal (`operations.ts:741-762`), and the price is not shown until the form is open. The provider schema also narrows away `linkedId` (`registry.ts:435-465`), so the dairy herd cannot be chosen at purchase even though the engine accepts it.
- No "what it does / does not do" list in the purchase flow; the rule summary is the only honest sentence and it lives in the card/catalogue, not the buy dialog.
- The manual fallback is not beside the robot: the milking verbs are on the Dairy desk (`dairy-desk.tsx:280-304`, `:390-415`) and the Equipment desk never links to them, so a power cut on the milker card offers no "Milk manually" button.
- No herd-not-milked warning on the Guided Farm HUD or the herd card; the only signal is the power count inside Run details (`farm-summary.tsx:342-362`) and the nightly log.
- The last-run join misses rule-bound nights (`observe-views.ts:2731-2734` looks for `asset:<id>`; `automation.ts:797-802` records the rule id), so the milker card can read "Last run: Not published" after a successful night.
- The nightly log prints the engine message (`equipment-desk.tsx:2635`) but does not say "missed milkings 0" as a structured line, and the herd is not linked from it.
- No tank or milk-check cross-link from the milker card, so the player cannot verify the "milk still comes from the milking path" claim in one click.
- No milker machine slot in the barn map; the Dairy herd card is generic (`farm-board.tsx:240-266`).
- Service-due alerts now reach the observation alert feed (`observe-views.ts:5080-5083`; `automation-assets.ts:766-792`) - partially fixed - but the 10% marker and the service count are still only inside the Equipment desk (`equipment-desk.tsx:2379-2390`).
- (new) A night where the herd is already milked is silent: `autoMilking` returns no notes when nothing changed (`automation-effects.ts:376-384`), while the execution row still records `asset_executed:robotic_milker:...` (`automation.ts:797-802`) and the day recap prints it (`day-recap-dialog.tsx:92-140`).
- (new) The rule's herd target does not scope the effect: `applyAutomationEffect` passes only `asset.linkedId` (`automation-effects.ts:1002-1021`), and `autoMilking` filters on it (`:369-407`). An unlinked milker bound to one herd stamps every milkable dairy herd; the rule's `herdId` is used only to pick the asset (`automation-assets.ts:345-369`).
- (new) `set_milking` can be bound with no herd at all: `set_automation` validates the herd only when supplied, and only `auto_feeder` is refused without one (`operations.ts:477-494`).
- (new) The rule row never shows the asset it drives even when `rule.assetId` is set (`equipment-desk.tsx:2509-2576`), and the drawer for the installed asset falsely warns "No rule bound" because the generic record has no rule field (`equipment-desk.tsx:2243-2307`; `automation-plan.ts:195-239`; `records.ts:245-306`).
- (new) Labour saved is credited for worn or unbound milkers (`automation-assets.ts:401-429`), while the residual 1.5 h is charged every night (`automation.ts:271-314`).
- (new) The Milk room prints the raw enabling tool as "Next step" (`animals-desk.tsx:1223`), a tool name on a player surface.

## Proposed UX

- **Milker card**: a robot glyph, "Robotic milker · Dairy herd H-1", a `6 kW` chip with the source ("6 kW - grid" / "6 kW - generator"), a condition bar with the 10% marker, a rule chip ("Milking day · bound" or "No rule - idle"), "Last night: stamped 2 of 2 milkings", "4 h/day saved · 1.5 h still needed" and three verbs: Bind rule, Service, Milk manually.
- **Herd chip** on the dairy herd card and the Dairy desk: "Milked today by robot" / "Milked manually" / "Not milked - action needed", each with its next action and a link to both paths.
- **Investment panel** in the buy dialog: capital, annual upkeep, 6 kW against backup reserve, labour saved and kept, and "Payback about N days at today's milking labour cost" labelled an estimate with the labour rate and herd size as assumptions; a slider to see the estimate at another labour cost.
- **Honesty block** in the buy dialog and the card: "What it does: stamps the milking day for the bound dairy herd. What it does not do: create milk. Milk still comes from the milking path - collect with the parlor or robot, then the tank, withdrawal and SCC gates apply."
- **Nightly log line**: "Day 12 · Robotic milker stamped 2 milkings for Dairy herd · 0 missed · 1.5 h hands" or "did not run: no power -> Check power / Milk manually".
- **Buy dialog**: herd picker of lactating dairy herds with days in milk and head, full price, upkeep, 6 kW, labour trade, 40-head check, cash before -> after, and a receipt with the rule, herd and next night's expected stamp.
- **Power card link**: the 6 kW draw appears against generator reserve, with "Report outage" and "Refuel" verbs (`power-panel.tsx:262-283`).
- **Empty state**: "No milker yet. Manual milking takes X h/day; a robot costs 18,000,000¢ (180,000.00) and saves 4 h/day, with 1.5 h still needed."

## Data and server needs

- Publish the milker's `milkingEffect` honesty string and the herd's `lastMilkDay` / `missedMilkings` / `milkedBy` in the herd view, so the chip is engine truth (`protocol.ts:2136-2157` drops `milkingEffect` today).
- Fix the last-run join (`observe-views.ts:2731-2734`) or publish a per-asset last run.
- Publish the payback inputs: the labour-hour valuation, current milking hours and herd size, so the payback can be computed and labelled an estimate.
- Publish the 40-head gate, asset cap and 6 kW profile to the purchase form as current state, not only on refusal (`operations.ts:741-762`).
- Publish the bound herd's display name, days in milk and head on the automation asset row (`AutomationAssetDeskView`, `protocol.ts:2136-2157`).
- Include `assetId` on the `set_automation` provider surface (`registry.ts:435-465`), or stop prefilling it invisibly.
- Link the milker card to the Dairy desk tank and the milking verbs, or embed the manual milking action in the card.
- Make the rule's herd target the effect scope, or state that the asset's `linkedId` is the only scope (`automation-effects.ts:1002-1021`).

## Accessibility

- Keyboard path: barn -> milker card -> actions; the purchase dialog must trap focus (`action-dialog.tsx:166`) and return it to the card.
- Status must be text plus icon; the power chip's name must include the kW and the source ("6 kW - grid"), as the prompt asks.
- Money must use tabular figures and one currency format; the card mixes `money()` on the service fee (`equipment-desk.tsx:2426-2429`) with bare `kW` and `h/day`.
- The payback chart needs a text summary and a table; there is no chart today.
- Reduced motion: no robot animation; the stamp chip flips instantly.
- At 360 px the investment panel and nightly log must stack without horizontal overflow; the action row wraps (`equipment-desk.tsx:2415`), but the rule Edit/Cancel pair shares one line (`:2546-2571`).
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
- **Skipping service on an 18,000,000¢ asset** - prevention: the 10% marker with a service alert; recovery: one-click service for the prorated fee, with the annual fee stated separately.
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
