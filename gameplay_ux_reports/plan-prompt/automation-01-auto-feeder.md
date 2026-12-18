# Auto feeder - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/automation-01-auto-feeder.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Equipment desk now carries a real automation surface: an installed-automation card with a condition gauge and 10% service marker, kW badge, rule state, labour split, Service/Sell verbs, a rule catalogue with a plain-language feeder summary and Edit/Cancel, a nightly farm log that labels `AUTOMATION_NO_FEED` and `AUTOMATION_NO_HERD` as No-op, and a power seam panel with automation load, backup reserve, paused assets and Refuel/Report outage verbs. The engine side also moved: the delivered notice now names kilograms (`automation-effects.ts:203-209`), feed-safety holds are respected (`:138-141`), and the 40-head gate is published with the profile on refusal (`operations.ts:741-762`). What is still missing is the player-facing half: there is no Guided Farm purchase or target-herd flow, no herd-labelled picker, no feed-inventory remainder or link, no combined status chip, no labour line in the crew panel, and no empty state with cost and the labour trade. Two surfaces also disagree: the Controllers list and its rule drawer say "No rule" for a bound feeder because the generic asset record carries no rule field (`equipment-desk.tsx:2222-2226`, `:2255-2306`; `automation-plan.ts:195-239`), and the asset card's last run still joins on `asset:<id>` while rule nights record the rule id (`observe-views.ts:2731-2734`; `automation.ts:797-802`).

## What the prompt asks for

- Automation as a purchase with a reason: it saves 1.5 h of labour a day and still needs 0.5 h of attention.
- An honest nightly job: what it fed, which herd, how much feed left inventory, and when it did nothing.
- Upkeep: condition falls every night, service is due near 10%, and a worn machine stops.
- Power: 3 kW must be available from the grid or standby generator, or the machine does not run.
- No silent misbehavior: an unbound feeder must not invisibly feed every herd, and a no-op must not claim success.
- A Machinery card in Holdings, an Automation panel on the HUD, a nightly farm-log entry, and alerts for service due, no power and no rule.
- Manual operations tools (`buy_automation`, `set_automation`, `service_automation`, `sell_automation_asset`, `get_automation_status`, `get_power_status`) with schema forms.
- AI automation purchase, rule binding, service and power calls, and each night's execution result.
- The loop: notice condition/rule/power/target -> buy, bind, target, service or sell -> confirm with capital, upkeep, load and labour saved -> read the nightly line -> maintain before condition hits zero and re-check power after a storm.
- Buy needs at least 40 head; the rule is `auto_feeder`; the herd picker lists head and pen; an unbound state reads "no target" rather than an empty picker.
- The card shows name, condition with a 10% marker, rule chip, target herd, power load, last run and outcome, labour saved.
- A rule drawer with a rule picker, target picker, "what this rule does" explainer, and the enabling tool when no matching asset exists.
- A nightly log with one line per night, the amount delivered and any reason it did not run; a no-op says "ran, delivered 0 kg - no feed in inventory".
- A power card: grid status, backup generator kW, total automation load, reserve bar.
- An empty state: "No automation yet. An auto feeder costs X¢ and needs 40+ head; it saves 1.5 h/day but still needs 0.5 h."
- Pre-commit capital, annual upkeep, 3 kW, 1.5 h saved, 0.5 h still required, and current herd size versus 40.
- Warnings: scale not met, no rule, no target, no power, low condition, empty feed inventory, duplicate purchase.
- The honesty requirement: "applied" must never be shown for a no-op.
- Buy and service dialogs with cash before -> after, upkeep, 3 kW and residual 0.5 h, with the herd-size gate inline.
- Receipts for buying, binding and servicing (asset, rule, target, next nightly run), not toasts.
- The 20-asset cap as a clear limit; resale removes the asset from NAV and returns cash once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Automation card with condition, 10% marker, kW, rule, target, labour | partial | partial | no | installed card `equipment-desk.tsx:2310-2452`; gauge with `target={10}` `:2379-2390`; rule badge `:2358-2364`; kW `:2370-2372`; target `:2394`; labour `:2396-2403` |
| Rule binding and target herd | partial | partial | no | drawer bind `equipment-desk.tsx:2243-2307`; catalogue rows `:2454-2583`; raw target `:2527-2529`; generic `set_automation` `operations.ts:417-556`; feeder must bind one herd `:488-494` |
| Nightly ran / did-not-run log | partial | partial | no | `automationLogEntries` `automation-plan.ts:381-421` rendered `equipment-desk.tsx:2585-2647`; feeder notices `automation-effects.ts:105-211` |
| Honest no-op labelling | partial | partial | no | no-op set `automation-plan.ts:336-345`, labels `:369-374`; card prints engine reason `equipment-desk.tsx:2404-2409`; rule reason `automation.ts:797-802` |
| Last-run join per asset | no | no | no | slice matches `asset:<id>` `observe-views.ts:2731-2734` while rule nights record `rule.id` `automation.ts:797-802` |
| Purchase with cost, power and 40-head preview | partial | partial | no | `buy_automation` `operations.ts:703-765`; gate only on refusal `:741-762`; no automation entry in `action-catalog.ts` |
| Service with fee and sell/resale | partial | partial | no | Service/Sell `equipment-desk.tsx:2414-2446`; `service_automation` `operations.ts:817-874`; `sell_automation` `:766-815`; annual charge separate `automation-assets.ts:435-493` |
| Labour saved and still required | partial | partial | no | header `equipment-desk.tsx:2318-2337`; card `:2396-2403`; no line in `workforce-panel.tsx:47-177`; credited for all assets `automation-assets.ts:401-429` |
| Feed inventory / kg delivered | partial | no | no | delivered notice `automation-effects.ts:170-210`; held-lot notice `:160-169`; no remaining stock or feed-lot link in the view |
| Power load and reserve | partial | partial | no | power seam block `power-panel.tsx:162-285`; paused assets `:242-261`; HUD line `farm-summary.tsx:342-362` |
| Empty state naming cost, head and labour | no | no | no | generic "No automation, controller or transfer records reported." `equipment-desk.tsx:2184-2187` |
| Warnings as persistent state | partial | partial | no | rule/service badges `equipment-desk.tsx:2358-2377`; condition alerts in the feed `observe-views.ts:5080-5083`, `automation-assets.ts:766-792`; no combined status chip |
| AI purchase/bind/service/outcome | no | no | partial | trace parses tool names only `decision-trace-panel.tsx:86-103`, `:142-160` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The last-run join still misses rule-bound nights: the card looks for an execution keyed `asset:<assetId>` (`observe-views.ts:2731-2734`) while the feeder rule records `ruleId: rule.id` (`automation.ts:797-802`), so a bound, running feeder reads "Last run: Not published" (`equipment-desk.tsx:2404-2409`).
- The same asset appears twice with different truths: the Controllers list (`equipment-desk.tsx:2189-2240`) and its rule drawer (`:2243-2307`) are built from the generic asset record, which has no rule field (`records.ts:245-306`), so `automationPlan` warns "No rule bound - nothing will run" (`automation-plan.ts:195-239`) even when the installed card below shows it bound (`equipment-desk.tsx:2358-2364`). Pressing Bind then collides with the enabled-rule conflict check (`operations.ts:518-530`).
- No target-herd picker with human labels: the catalogue prints `target <id>` (`equipment-desk.tsx:2527-2529`) and the bind form is the generic schema, not "North herd · 24 head · pen B".
- Feed delivered now appears in kilograms in the engine message (`automation-effects.ts:203-209`) - partially fixed - but there is still no feed-inventory remainder and no link to the feed lot; the no-feed line (`:172-185`) has no enabling action.
- The no-op honesty is split: the nightly log labels `AUTOMATION_NO_FEED`/`AUTOMATION_NO_HERD` as No-op (`automation-plan.ts:336-345`), but the asset card's last-run reason is the generic `asset_executed:auto_feeder:0.5h_hands_required` (`automation.ts:797-802`) and the day recap prints it verbatim (`day-recap-dialog.tsx:92-140`).
- (new) The frontend no-op set is out of sync with the engine: `AUTOMATION_FEED_HELD` is a deliberate no-op in `automation.ts:150-164` but is not in `automation-plan.ts:336-345`, so a held-feed night reads "Notice" instead of "No-op".
- No Guided Farm purchase entry: `buy_automation` has no catalog chore (`action-catalog.ts` contains no automation verb), so the only path is the Manual tool index.
- (new) Even that form cannot complete a feeder purchase: the provider schema is narrowed to described argument words (`registry.ts:435-465`), which drops `linkedId`, while `buyAutomationAsset` refuses an auto feeder without a linked herd (`automation-assets.ts:155-157`). The player can pick the kind but not the herd, so the buy is refused with `VALIDATION_ERROR`.
- The 40-head gate, the 20-asset cap and the 3 kW load are still absent from the purchase form until a refusal; the refusal data exists (`operations.ts:741-762`) and the cap is published, but the cap header only renders once an asset exists (`equipment-desk.tsx:2310-2317`).
- The empty state is generic (`equipment-desk.tsx:2184-2187`), with no cost, head requirement or labour trade.
- Service-due alerts now reach the observation alert feed (`observe-views.ts:5080-5083`; `automation-assets.ts:766-792`) - partially fixed - but the farm HUD header still shows only the power line (`farm-summary.tsx:342-362`), no service count.
- Labour saved and kept are not in the crew panel (`workforce-panel.tsx:47-177` has no automation line), only in the Equipment desk header (`equipment-desk.tsx:2318-2337`).
- (new) The labour figure credits the full saved hours for every installed asset regardless of condition or rule binding (`automation-assets.ts:401-429`), while the 0.5 h residual is charged every night (`automation.ts:271-314`) - the header overstates the benefit of an idle or worn feeder.
- No AI view of the feeder's nightly outcome beyond a tool name in the trace (`decision-trace-panel.tsx:86-103`, `:142-160`).

## Proposed UX

- **Automation card** in Equipment, promoted to a Holdings Machinery strip: a feeder glyph, "Automated feed delivery · North herd", a `3 kW` chip, a condition bar with the 10% marker, a status chip derived from rule + target + power + condition ("Running", "No target", "No power", "Service due", "Worn out"), "Last night: fed 480 kg · 0.5 h hands needed" and "1.5 h/day saved".
- **Rule drawer** fed from the rule rows, not the generic asset record: a rule picker with plain names ("Auto feeder - daily feed for one herd"), a herd picker with head and pen, an explainer ("Feeds the bound herd 2 kg/head from inventory each Night"), the asset it binds, and the enabling tool when no asset matches.
- **Nightly log**: one line per night with day, outcome chip and a parseable sentence: "Day 12 · Auto feeder fed North herd 480 kg from inventory · 0.5 h hands"; failures read "did not run: no power -> Check power", "no feed -> Open feed inventory", "no herd -> Bind a herd"; a true no-op reads "ran - delivered 0 kg".
- **Buy dialog**: asset kind, target herd, capital, annual upkeep, 3 kW load, 1.5 h saved and 0.5 h kept, current head versus 40, cash before -> after, and a receipt with the asset id and next nightly run.
- **Service dialog**: condition before, fee, condition after 100, the annual maintenance stated separately, cash before -> after, and a receipt.
- **Power card**: keep the new seam block (`power-panel.tsx:162-285`); add the feeder's own kW to the asset list, not only to the paused list.
- **Empty state**: "No automation yet. An auto feeder costs 2,500,000¢ (25,000.00) and needs 40+ head; it saves 1.5 h/day but still needs 0.5 h." with "Browse automation" and "Why 40 head?".

## Data and server needs

- Fix the last-run join in `projectAutomationView` (`observe-views.ts:2731-2734`) so a rule-bound execution maps to its asset, or publish a per-asset last run.
- Publish the bound herd's display name, head and pen on the automation asset row (`AutomationAssetDeskView`, `protocol.ts:2136-2157`), not only `linkedId`.
- Publish feed delivered and remaining feed inventory for the last night, or a structured `lastRun` with `deliveredKg`, `requiredKg` and `feedProductId` (the engine already computes them at `automation-effects.ts:122-171`).
- Publish the purchase profile (capital, annual maintenance, power kW, labour saved/required, min scale, current scale) to the buy form as current state, not only on refusal (`operations.ts:741-762`).
- Publish the asset cap and current count so "N of 20" is visible before purchase (`observe-views.ts:2761` has the cap; the form does not read it).
- Add `assetId` to the `set_automation` provider schema, or stop prefilling it invisibly from the rule drawer (`equipment-desk.tsx:2296-2299`; `registry.ts:435-465`).
- Add a `lastRun` no-op reason to the asset slice that mirrors the notice code (`AUTOMATION_NO_FEED`), so the card and the log cannot disagree.
- Add the labour saved/required to the crew panel's labour slice (`AutomationDeskView.labour`, `protocol.ts:2189-2194`), and make the saved hours follow actual asset condition/binding (`automation-assets.ts:401-429`).

## Accessibility

- Keyboard path: Office -> Equipment -> Automation card -> rule drawer; the action dialog traps focus (`action-dialog.tsx:166`) and must return it to the card.
- Condition and power are text plus bar plus icon; `MetricGauge` exposes `aria-valuetext` with the target marker (`game-ui.tsx:190-198`), so the card reads "82% of 100 (target 10%)" - it should also say "service due at 10%".
- kW, hours and kilograms need tabular figures and units; the automation header mixes `kW`, `h/day` and a raw autonomy label (`equipment-desk.tsx:2318-2337`).
- The nightly log is a readable `ul` (`equipment-desk.tsx:2595`), which is good; it must stay a list, not a canvas.
- Reduced motion: no machine-running animation; status chips update in place.
- At 360 px the card and action rows wrap (`equipment-desk.tsx:2355`, `:2415`), but the rule rows put Edit/Cancel on one line (`:2546-2571`); the rule drawer and nightly log need to stack without horizontal overflow.
- Axe: the "No rule" badge must be announced with the asset name, and the condition bar's name must include the service threshold rather than colour alone.

## Player mental model and learnability

- **Prerequisites:** a herd eats daily, chores cost labour hours, and machines need upkeep.
- **Likely misconception:** buying the machine is the whole job. It still needs a bound rule, a target herd, 3 kW and service, so the card must show each as a separate state.
- **First success:** buy a feeder, bind it to the North herd and read the first nightly log line with the kg delivered.
- **Teaching order:** the labour trade (1.5 h saved, 0.5 h kept) -> rule binding -> target herd -> power -> condition and service.
- **Safe practice:** the tutorial beat "let a machine do the morning feed" on a starter herd with the manual feed action still available.

## Usability risks

- **Buying before the herd is big enough** - prevention: the purchase dialog shows current head against 40; recovery: the refusal links to holdings.
- **Leaving the rule unbound** - prevention: the card shows "no target" and the log says nothing ran; recovery: "Bind a rule" is the primary button.
- **Reading a no-op as success** - prevention: a no-op night reads "ran, delivered 0 kg - no feed in inventory"; recovery: the line links to feed inventory.
- **Missing the service threshold** - prevention: the condition bar marks 10% with an alert; recovery: one-click service for the prorated fee, with the annual fee stated separately.
- **A "running" chip while no rule is bound** - prevention: the chip derives from rule + target + power + condition and names the missing one; recovery: "Bind a rule" from the chip.
- **Trusting the labour figure** - prevention: saved hours follow condition and binding, and the residual 0.5 h is shown beside them; recovery: the crew panel shows the same numbers.

## Emotional experience and pacing

- **Before:** curiosity mixed with price hesitation - is a machine worth it?
- **During:** quiet confidence as the nightly log comes in, pricked by power and condition alerts.
- **After:** relief at saved hours and honest annoyance when a no-op explains itself.
- **Peak and ending:** the first successful nightly feed line is the peak; the monthly labour summary is the ending. Remove mystery - the machine must never be a black box.

## Juice and feedback moments

- **First nightly run** (level 2): the log line types out with kg delivered and the labour counter ticks; reduced motion: instant line; sound: none.
- **Rule binding** (level 1): the target herd chip snaps into the card; reduced motion: instant chip; sound: none.
- **Service** (level 1): the condition bar refills to 100%; reduced motion: instant bar; sound: none.

## Open questions

- Do students check the nightly log more than once, or does it need a weekly digest?
- Is 0.5 h/day of residual chore believable as a reason to keep crew assigned?
- Should a no-op night escalate to an alert after two in a row?

## Acceptance criteria

- [ ] A student can buy, bind, target and service a feeder without reading JSON or a tool name.
- [ ] Purchasing and servicing show a preview and confirmation.
- [ ] Nightly results and service events appear in the farm log and inbox.
- [ ] An unbound feeder visibly does nothing rather than feeding every herd.
- [ ] A no-op night is labelled as a no-op, not as applied.
- [ ] Power loss stops the machine and names the next action.
- [ ] Condition decay and the 10% service-due alert are visible.
- [ ] The 40-head minimum and the 20-asset cap are enforced with clear messages.
- [ ] The labour saved and still required are shown in the crew panel.
- [ ] Resale removes the asset from NAV and returns cash once.
- [ ] The card shows condition, power, rule, target and last outcome as text, and a no-op is never labelled applied.
- [ ] Buy, bind and service dialogs show cash before -> after and the labour trade (1.5 h saved, 0.5 h kept) before commitment.
- [ ] Nightly outcomes end on an in-log receipt line and reach the inbox when something did not run.
- [ ] The herd picker shows human labels; no raw rule name or asset id appears on a player surface.
- [ ] A test would fail if an unbound feeder fed any herd or if power loss stopped being reported.

## Core dependencies (out of scope)

- The exact nightly effect (2 kg/head), condition decay, service threshold and power gating are engine rules; the UI displays them.
- Feed inventory and herd capacity come from the livestock and storage systems.
- Grid outage and generator behavior come from the power system.
- Labour-hour valuation is the worker/capacity system's truth.
