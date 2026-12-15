# Potato planter (4-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-28-potato-planter-4row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the planter is a real catalog machine with a 28-day lead, three price figures, a power check, a calibration board and a planting form, but nothing stages "order before the window", previews potato seed/population/nitrogen from acres, or explains a short stand afterwards.

## What the prompt asks for

- A shop card that presents the 4-row planter as a complete machine: crop chip, 3 m width, 150 hp, 3 ac/h, three labelled prices and a 28-day delivery pill.
- A delivery tracker that compares the arrival date against the potato planting window and warns in amber when the order is too late.
- A machine detail panel with condition, hours, service, calibration, attachment, operator, last field and a next-best-action line.
- A planting dialog that shows field acres, soil temperature, seedbed, stone and frost state, seed (2,200 lb/ac), nitrogen (200 lb/ac), expected population, pass time and a full cost preview before Confirm.
- A live pass card (acres, seed hopper, stand, pause/stop) and a journal entry with a plain summary plus an expandable numbers block.
- Specific, non-destructive refusals for late arrival, wrong crop, no seed, no tractor/operator, mud/frost, grounded, dry tank and cold start.
- A tutorial chain for order -> arrive -> attach -> calibrate -> plant -> read the journal, and later objectives (two fields in one window, population target, mud week, lay-up and resale).
- Honest stand reporting: the projected stand is planted population minus real losses, with no silent germination fudge.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with crop chip, width, hp, ac/h | partial | yes | no | `shop-dialog.tsx:246-308` shows name, tier, hp, width, price, capabilities and raw crop ids; `acresPerHour` exists in `DealerMachineView` (`protocol.ts:2904`) but is not rendered |
| Three labelled price figures | yes | yes | no | `shop-dialog.tsx:281-298` (new/used/lease/lead) and the compare table `shop-dialog.tsx:324-395` |
| 28-day delivery shown before ordering | yes | yes | no | `shop-dialog.tsx:293-297`; catalog `equipment.json:860` |
| Delivery tracker vs potato window | partial | partial | no | `equipment-desk.tsx:691-717` and the `DateWindow` at `equipment-desk.tsx:1584-1614`; no comparison with the potato window |
| 150 hp tractor requirement | yes | yes | no | `equipment-desk.tsx:1492-1531` (`powerCheck`, `machine-dossier.ts:1163-1221`); tractor picker greys options with a reason (`action-inputs.tsx:269-340`) |
| Calibration status and consequence | partial | yes | no | `equipment-desk.tsx:1662-1756`; `machine-dossier.ts:795-873`; planter consequence at `machine-dossier.ts:436-438`; no population-error figure |
| Seed default from acres | no | partial | no | Seed rates live only on the crop desk (`crop-desk.tsx:1041-1076`); the planting form has no seed default (`action-fields.ts:528-551`) |
| Nitrogen recommendation | no | partial | no | Nutrient gauges on `crop-desk.tsx:804-852`; no N purchase recommendation in the planting dialog |
| Plant with pickers, population and depth | partial | yes | partial | `action-catalog.ts:155-163`; target picker `action-dialog.tsx:542-577`; `populationFactor`/`planterDepthIn` sit under "More options" (`action-fields.ts:316-318`) |
| Live pass card with hopper and stop | partial | partial | partial | Work-order progress only (`work-orders-desk.tsx:92-150`); no seed hopper, no pass card |
| Journal receipt with numbers | partial | yes | partial | `ReceiptStage` `action-dialog.tsx:883-981`; `OutcomeBanner`; `journal-panel.tsx:77-166` |
| Cold/frost/mud warnings with effects | partial | partial | no | `fieldConditions` (`machine-dossier.ts:1253-1351`) rendered at `equipment-desk.tsx:1549-1582`; no wear multipliers |
| Winter lay-up with shed and protection | partial | yes | no | Winter banner `equipment-desk.tsx:1082-1124`; `Lay up` `equipment-desk.tsx:1222-1241`; server `lay_up_machine` `machinery-logistics.ts:1560-1640` |
| Specific refusals | partial | partial | partial | `explainCode` (`language.ts:377-392`); unknown codes fall back to snake-case words; `outcome-banner.tsx:450-461` |
| AI trace of the full machine sequence | no | no | partial | `DecisionTracePanel` is only used in `RunDetail.tsx:580`; groups tool calls by round (`decision-trace-panel.tsx:107-156`), no economics |

Legend: `yes` = the whole requirement is visible and operable; `partial` = some of it is visible or it is buried; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

## Gaps

- No potato-aware surface anywhere in the dashboard: the only "potato" strings outside the catalog are storage-curing copy in `lot-quality.ts:623-624,838-859`, so the planter has no crop chip, window, seed rate or stand language of its own.
- The 28-day lead is a dealer line and a delivery window, never a countdown against the potato planting window (March 25 - May 5, optimal April 5-25 in `catalog/data/crops/potato.json`), so a late order is discovered after cash is spent.
- The planting dialog offers `machine_id`/`operator` and buries `populationFactor`/`planterDepthIn` under "More arguments" (`action-dialog.tsx:623-692`); there is no potato-filtered field list, no seed-lot requirement line and no population/seed/N preview.
- Calibration is shown as a due date and a sentence, but the actual debit (12% seeding population error, 8% draft uplift; `engine/calibration.ts:279-295,335-336`) is never quantified where the player decides.
- The shop compare sheet stops at "Lease opens in the machinery specialist form" (`shop-dialog.tsx:421-425`), so own vs lease vs custom hire is not one decision.
- No stand explanation after the pass: `fieldConditions` can warn "Stand is short: X of Y plants/acre" (`machine-dossier.ts:1291-1308`), but the receipt does not attribute it to seed, calibration or weather.
- The generic plant objective (`tutorial.ts:103-109`) does not teach the planter chain, and `hints.ts:11-13` gives only the generic seedbed/seed tip.

## Proposed UX

- **Shop card, potato-specific:** name, `4-row · 3 m` badge, `Potato only` chip, `150 hp`, `3 ac/h`, and a three-column price strip (`Buy $26,000`, `Used $13,650`, `Lease $585/mo`) with the 28-day lead as a pill that turns amber when `today + 28` falls after the potato window. A "What can it plant?" expander lists potatoes only.
- **Delivery tracker card** in the equipment desk for any ordered machine: ordered day -> arrives day -> countdown, plus "last day to order for this window" and a one-click "Hire it done" alternative. Reuse `rollingWindow` (`machine-dossier.ts:1353-1378`) and the existing `DateWindow` (`equipment-desk.tsx:1597-1612`).
- **Potato plan card** when a potato field has no planter: a single checklist (order planter -> buy seed -> buy N -> book pass) with the 28-day deadline pinned first; it earns its place because it replaces four separate searches.
- **Planting dialog:** field summary (acres, soil temperature, seedbed, stone class, frost risk from `fieldConditions`), a read-only `Seed 2,200 lb/ac x N ac = X lb` line with a Buy shortcut, `N 200 lb/ac (recommended)` with its own shortcut, `Population` estimate with a band and a `Depth` stepper defaulting to the catalog value. Confirm stays disabled with each unmet precondition named above it.
- **Live pass card:** acres progress, seed hopper remaining, estimated stand, and a pause control that stops at the last completed boundary; reuse the work-order `ProgressBar` vocabulary (`work-orders-desk.tsx:92-108`).
- **Journal entry:** one sentence ("Planted 12 ac of potatoes at 96% stand") plus an expandable numbers block (seed used, population %, fuel L, hours, condition, cash) and a "why this stand" line that separates seed, calibration and weather.
- **Receipt:** keep the dialog open with field, acres, seed, population, fuel, hours, wear and cash, plus "Plant another field" and "Service the planter".

## Data and server needs

- `TurnContext.desks.equipment.dealerMachines` already carries `acresPerHour`, `requiredPowerHp` and `cropScope` (`protocol.ts:2895-2914`); no new field is needed to render the potato card.
- Plant preview: seed rate from the crop catalog, seed on hand from inventory, N reference, soil temperature and frost from the field projection; most already exist in `FieldDeskView`/`CropDeskView`, but the planting preview needs to join them into one response.
- `plant_field` already accepts `populationFactor`, `planterDepthIn`, `seedLotId` and `variety`; the frontend needs the curated form to expose them (`action-fields.ts:316-318`) rather than a new tool.
- The calibration debit figures should be published beside `MachineCalibrationView` (`protocol.ts:3031-3040`) instead of restated as prose, so the population-error preview is exact.
- Stand attribution after the pass needs engine output: planted population, emerged stand, weather loss and calibration error as separate numbers; today only `emerged`/`target` reach `fieldConditions`.

## Accessibility

- Keyboard path Shop -> machine -> Configure -> Plant; `useFocusTrap` already traps the action dialog and restores focus (`action-dialog.tsx:137,229-235`); the shop uses the same hook (`shop-dialog.tsx:55`).
- Number steppers are 40 px on touch (`size-10 sm:size-7`, `action-inputs.tsx:552,587`); keep the potato population/depth controls at that size rather than shrinking them.
- Units on every figure: `ac`, `lb`, `lb/ac`, `plants/ac`, `L`, `h`, `%`; tabular figures in receipts (`action-dialog.tsx:711-723`).
- Colour is never the only carrier: the window warning must carry text ("arrives 4 days after the window closes"), not just amber; `RiskBadge` already pairs icon and message (`equipment-desk.tsx:1569-1577`).
- Reduced motion is handled globally (`styles/global.css:216,263-274`); the delivery flip and hopper drain must still show their final values when motion is off.
- At 360 px the shop card, machine detail and planting dialog stack in one column; the dealer list already uses `flex-wrap` rows (`shop-dialog.tsx:258-280`) and the dossier uses a two-column `dl` (`equipment-desk.tsx:206-216`).

## Player mental model and learnability

- **Prerequisites:** a potato field or contract, seed potatoes in inventory, a 150 hp tractor and a qualified operator, and the ability to read the Holdings list.
- **Likely misconception:** ordering when the window opens is early enough. The 28-day lead means the order must be placed about a month before the potato window, so the tracker must say "last day to order" in the window's own words.
- **First success:** order in time, attach the planter to a 150 hp tractor, calibrate, plant one field, and reconcile the journal's population and seed numbers with the field card.
- **Teaching order:** order timing -> attach/configure -> calibration -> seed and N -> planting dialog -> journal -> service and lay-up, matching the prompt's chain.
- **Safe practice:** a refused planting changes nothing (the engine creates no work order on refusal), and the field can be retried after buying seed or switching tractor; the mud/frost force is an explicit override, not a default.

## Usability risks

- **Reading the three prices as one number** - prevention: `Buy`, `Used` and `Lease /mo` stay on separate labelled rows (`shop-dialog.tsx:281-292`); recovery: the compare table repeats the chosen option and cash after (`shop-dialog.tsx:344-390`).
- **Ordering too late for the window** - prevention: the delivery pill turns amber with the next window; recovery: the tracker offers hire or next window without cancelling the order silently.
- **Planting with an overdue calibration** - prevention: an amber calibration banner with the estimated population loss and a one-click Calibrate (`equipment-desk.tsx:1696-1740`); recovery: the journal separates calibration error from weather.
- **A disabled Confirm with no visible reason** - prevention: each unmet precondition (seed lot, 150 hp tractor, operator, window) is a named line above the button, mirroring `action-dialog.tsx:767-787`; recovery: each line carries its shortcut.
- **Trusting the stand percentage as measured** - prevention: label it an estimate with its source and band; recovery: the journal shows planted population minus real losses, and potatoes have no catalog stand fraction (`potato.json` `typical_final_stand_fraction: null`) so no fudge can hide.

## Emotional experience and pacing

- **Before:** planning pressure - the window is a calendar fact and the lead is a real constraint.
- **During:** precise setup (tractor, depth, population) and an absorbed pass with the hopper visibly draining.
- **After:** satisfaction when the journal reconciles; an honest, non-punishing explanation when the stand is short.
- **Peak and ending:** the planter arriving and the first pass are the peak; the journal review is the ending. Remove the confusion of numbers that do not reconcile.

## Juice and feedback moments

- **Delivery arrives** (level 2): the tracker flips from countdown to "ready to plant" with a single stamp; reduced motion: instant text swap; sound: opt-in chime (`lib/sfx.ts:43-48`).
- **Planting pass** (level 2): the seed hopper drains and the acres bar advances; reduced motion: discrete updates with final values; sound: none by default.
- **Calibration meter** (level 1): OK / due / overdue with the population-error preview; reduced motion: same; sound: none.
- **Journal entry** (level 2): the delta chips settle (`Population 96%`, `-220 lb seed`, `-$310`); reduced motion: final chips; sound: none.

## Open questions

- Does the 28-day lead teach planning, or does it frustrate a student who only meets it after the window opens?
- Is a population estimate meaningful to a student before they have seen a stand count, or should it be withheld until the first pass?
- When should the game recommend hiring the planting instead of owning, for a small potato acreage?

## Acceptance criteria

- [ ] A student can order, receive, attach, calibrate and plant a potato field without reading JSON or a tool name.
- [ ] Buy, used and lease figures are labelled distinctly and never appear as interchangeable aliases.
- [ ] The 28-day lead is shown before ordering and the arrival date is visible afterwards.
- [ ] Potato-only scope is enforced and explained; a corn or beet field cannot be planted with this machine.
- [ ] Seed at 2,200 lb/ac and the 200 lb/ac N recommendation are shown before planting.
- [ ] Calibration status and its population-error consequence are visible before and after a pass.
- [ ] A refused planting changes nothing and offers a next action.
- [ ] The journal entry can be inspected and matches Holdings and Finance.
- [ ] The AI trace can replay the order -> plant sequence and show where it was refused.
- [ ] No raw planter, tractor, worker or tool id appears in the shop card, planting dialog or journal.

## Core dependencies (out of scope)

- Exact potato emergence and stand modelling (soil temperature, crusting, frost) lives in the engine; the UI can only present what the engine exposes.
- Published order rate versus condition-scaled actual rate differ because condition scaling happens in the scheduler; the UI must label estimates as estimates until the pass settles.
- Custom-hire availability for potato planting is a catalog/contractor question; the frontend can only offer what exists.
