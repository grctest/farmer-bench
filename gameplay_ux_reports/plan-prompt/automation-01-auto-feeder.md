# Auto feeder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-01-auto-feeder.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk now has an installed-automation card with a condition gauge and 10% service marker, kW badge, rule state and labour split, a rule catalogue with a plain-language auto-feeder summary, a nightly farm log and a power panel; but the feeder has no Guided Farm purchase or target-herd flow, no feed-inventory link, no herd-labelled picker, and the asset card's last-run join misses rule-bound nights.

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
| Automation card with condition, 10% marker, kW, rule, target, labour | partial | partial | no | `automationStatusSlice` (`automation-plan.ts:420-488,505-667`) rendered at `equipment-desk.tsx:2134-2277`; condition gauge (`equipment-desk.tsx:2204-2215`) |
| Rule binding and target herd | partial | partial | no | rule catalogue (`equipment-desk.tsx:2279-2411`); raw target id (`equipment-desk.tsx:2355-2357`); bind button (`equipment-desk.tsx:2316-2330`) |
| Nightly ran / did-not-run log | partial | partial | no | `automationLogEntries` (`automation-plan.ts:320-418`) at `equipment-desk.tsx:2413-2478`; notice codes from `automation.ts:690-800` |
| Honest no-op labelling | partial | partial | no | no-op codes (`automation-plan.ts:335-343`), label "No-op" (`automation-plan.ts:367-372`); the asset card prints the engine reason verbatim (`equipment-desk.tsx:2229-2234`) |
| Last-run join per asset | no | no | no | the slice looks for `asset:<id>` (`observe-views.ts:2748-2755`) while rule-driven executions are keyed by the rule id (`automation.ts:743`) |
| Purchase with cost, power and 40-head preview | partial | partial | no | `buy_automation` (`operations.ts:674-735`); gate appears only on refusal (`operations.ts:700-717`); no catalog chore (`action-catalog.ts`) |
| Service with fee and sell/resale | partial | partial | no | Service and Sell buttons with fee (`equipment-desk.tsx:2241-2269`); `service_automation` (`operations.ts:788-842`); `sell_automation` (`operations.ts:737-786`) |
| Labour saved and still required | partial | partial | no | automation header and card (`equipment-desk.tsx:2149-2159,2221-2228`); no line in `workforce-panel.tsx` |
| Feed inventory / kg delivered | no | no | no | the engine note is quantity-free in the card (`automation-effects.ts:160-190`); no inventory link |
| Power load and reserve | partial | partial | no | `PowerPanel` (`equipment-desk.tsx:2480-2486`; `power-panel.tsx:124-266`); HUD grid line (`farm-summary.tsx:344-362`) |
| Empty state naming cost, head and labour | no | no | no | generic "No automation, controller or transfer records reported." (`equipment-desk.tsx:2009-2012`) |
| Warnings as persistent state | partial | partial | no | "No rule" badge (`equipment-desk.tsx:2188`), service badge (`2198-2202`), power alerts (`power-panel.tsx:435-457`); no combined status chip |
| AI purchase/bind/service/outcome | no | no | partial | decision trace names tools only (`decision-trace-panel.tsx:70-90,135`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The last-run join is broken for a working feeder: the card looks for an execution keyed `asset:<assetId>` (`observe-views.ts:2748-2755`) while the rule loop records `ruleId: rule.id` (`automation.ts:743`), so a bound, running feeder can read "Last run: Not published" (`equipment-desk.tsx:2229-2234`).
- The same asset appears twice with different truths: the Controllers list is built from generic records with no rule or power fields (`automation-plan.ts:168-191`; `equipment-desk.tsx:2014-2065`) and shows a "No rule" badge, while the installed slice below shows it bound (`equipment-desk.tsx:2183-2189`).
- No target-herd picker with human labels: the rule catalogue prints `target <id>` (`equipment-desk.tsx:2355-2357`) and the bind form is the generic schema, not "North herd · 24 head · pen B".
- No feed-inventory line and no kg delivered: the nightly log prints the engine message (`equipment-desk.tsx:2466`) but does not parse the kilograms or link to the feed lot; the engine does compute delivered kg and delivery share (`automation-effects.ts:100-190`).
- The no-op honesty is split: the log labels `AUTOMATION_NO_FEED` as "No-op" (`automation-plan.ts:335-343,367-372`), but the asset card's last-run reason is the generic `asset_executed:auto_feeder:0.5h_hands_required` (`automation.ts:743`), not the no-op cause.
- No Guided Farm purchase entry: `buy_automation` has no catalog chore (`action-catalog.ts` has no automation entry), so the only path is the Manual tool index; the Machinery card in Holdings does not exist.
- The 40-head gate, the 20-asset cap and the 3 kW load are absent from the purchase form until a refusal; the refusal data exists (`operations.ts:700-717`) but is not shown inline.
- The empty state is generic (`equipment-desk.tsx:2009-2012`), with no cost, head requirement or labour trade.
- No service-due alert on the Guided Farm HUD: the asset card has a badge (`equipment-desk.tsx:2198-2202`) and the engine posts alerts (`automation-assets.ts:836-849`), but the HUD only shows a paused-automation count inside Run details (`farm-summary.tsx:344-362`).
- Labour saved and kept are not in the crew panel (`workforce-panel.tsx` has no automation line), only in the Equipment desk header.
- No AI view of the feeder's nightly outcome beyond a tool name in the trace (`decision-trace-panel.tsx:70-90,135`).

## Proposed UX

- **Automation card** in Equipment, promoted to a Holdings Machinery strip: a feeder glyph, "Automated feed delivery · North herd", a `3 kW` chip, a condition bar with the 10% marker, a status chip that derives from rule + target + power + condition ("Running", "No target", "No power", "Service due", "Worn out"), "Last night: fed 480 kg · 0.5 h hands needed" and "1.5 h/day saved".
- **Rule drawer**: a rule picker with plain names ("Auto feeder - daily feed for one herd"), a herd picker with head and pen, an explainer ("Feeds the bound herd 2 kg/head from inventory each Night"), and the enabling tool when no asset matches.
- **Nightly log**: one line per night with day, outcome chip and a parseable sentence: "Day 12 · Auto feeder fed North herd 480 kg from inventory · 0.5 h hands"; failures read "did not run: no power -> Check power", "no feed -> Open feed inventory", "no herd -> Bind a herd"; a true no-op reads "ran - delivered 0 kg".
- **Buy dialog**: asset kind, target herd, capital, annual upkeep, 3 kW load, 1.5 h saved and 0.5 h kept, current head versus 40, cash before -> after, and a receipt with the asset id and next nightly run.
- **Service dialog**: condition before, fee, condition after 100, cash before -> after, and a receipt.
- **Power card**: grid up/down, generator kW, total automation load, a reserve gauge in nights, and the paused assets list with a "Report outage" verb (already `power-panel.tsx:250-263`).
- **Empty state**: "No automation yet. An auto feeder costs 2,500,000¢ (25,000.00) and needs 40+ head; it saves 1.5 h/day but still needs 0.5 h." with "Browse automation" and "Why 40 head?".

## Data and server needs

- Fix the last-run join in `projectAutomationView` (`observe-views.ts:2748-2755`) so a rule-bound execution maps to its asset, or publish a per-asset last run.
- Publish the bound herd's display name, head and pen on the automation asset row (`AutomationAssetDeskView`, `protocol.ts:1967-1990`), not only `linkedId`.
- Publish feed delivered and remaining feed inventory for the last night, or a structured `lastRun` with `deliveredKg`, `requiredKg` and `feedProductId`.
- Publish the purchase profile (capital, annual maintenance, power kW, labour saved/required, min scale) to the buy form as current state, not only on refusal.
- Publish the asset cap and current count so "N of 20" is visible before purchase.
- Expose `buy_automation`, `set_automation`, `service_automation` and `sell_automation` as catalog actions with `assetKind`, `herdId` and `assetId` pickers; `action-fields.ts` has no automation overrides today.
- Add a `lastRun` no-op reason to the asset slice that mirrors the notice code (`AUTOMATION_NO_FEED`), so the card and the log cannot disagree.
- Add the labour saved/required to the crew panel's labour slice (`AutomationDeskView.labour`, `protocol.ts:2009-2044`).

## Accessibility

- Keyboard path: Holdings -> Machinery -> Automation card -> rule drawer; dialogs must trap focus and return it to the card (`action-dialog.tsx:137`).
- Condition and power must be text plus bar plus icon; `MetricGauge` already exposes `aria-valuetext` with the target marker (`game-ui.tsx:188-196`), and the card should say "82%, service due at 10%".
- kW, hours and kilograms need tabular figures and units; the automation header mixes `kW`, `h/day` and a raw autonomy label (`equipment-desk.tsx:2143-2160`).
- The nightly log must be a readable list, not a canvas; it is a `ul` today (`equipment-desk.tsx:2423`), which is good.
- Reduced motion: no machine-running animation; status chips update in place.
- At 360 px the rule drawer and nightly log must wrap without horizontal overflow; the automation header and asset rows use `flex-wrap` (`equipment-desk.tsx:2180`), but the rule rows put action buttons on the same line (`equipment-desk.tsx:2373-2400`).
- Axe: the condition bar's name must include "82%, service due at 10%" rather than colour alone; the "No rule" badge must be announced with the asset name.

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
- **Missing the service threshold** - prevention: the condition bar marks 10% with an alert; recovery: one-click service for the annual fee.
- **A "running" chip while no rule is bound** - prevention: the chip derives from rule + target + power + condition and names the missing one; recovery: "Bind a rule" from the chip.
- **The nightly no-op logged as "applied"** - prevention: the log says "delivered 0 kg" with the reason; recovery: the line links to feed inventory or the rule.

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
- [ ] Buy, bind and service dialogs show cash before -> after and the labour trade before commitment.
- [ ] Nightly outcomes end on an in-log receipt line and reach the inbox when something did not run.
- [ ] The herd picker shows human labels; no raw rule name or asset id appears on a player surface.
- [ ] A test would fail if an unbound feeder fed any herd or if power loss stopped being reported.

## Core dependencies (out of scope)

- The exact nightly effect (2 kg/head), condition decay, service threshold and power gating are engine rules; the UI displays them.
- Feed inventory and herd capacity come from the livestock and storage systems.
- Grid outage and generator behavior come from the power system.
- Labour-hour valuation is the worker/capacity system's truth.
