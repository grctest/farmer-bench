# Generator auto-transfer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-08-generator-auto-transfer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the strongest "notice-only" honesty of the automation batch. The engine installs a 20 kW generator with a 200 L tank at purchase, publishes a `security` rule and explicitly says the transfer "is on standby; this notice alone changes no state. Capacity and fuel were installed at purchase and backup burns fuel only on a carried outage while the switch is serviced" (`src/farmbench/engine/automation-profiles.ts:141-152`, `src/farmbench/engine/automation-effects.ts:1035-1043`). The frontend matches this with a `PowerSeamBlock` that shows grid state, generator kW, fuel, reserve hours and an overload line, plus Refuel and Report-outage actions (`src/_astro/src/components/game/power-panel.tsx:130-285`), and a distinction note: "The generator makes electricity; the transfer switch decides whether it reaches the farm" (`power-panel.tsx:212`, `:383-388`). The rule summary likewise says the camera/transfer effect is notice-only (`src/_astro/src/game/automation-plan.ts:715-716`). Missing: a storm drill panel, a two-night reserve line (the panel uses a percentage and hours, not nights), a list of machines riding on backup, and a Reserve-nights-as-estimate label. The refuel field is a bare schema control with no litre bound preview.

## What the prompt asks for

- Resilience visible: grid status, generator capacity, fuel reserve, and which machines are on backup.
- Fuel burns each night; a two-night reserve is the warning line, labelled an estimate until measured.
- An outage drill: report outage → confirm transfer → refuel → restore, as buttons with a step list.
- Distinguish the transfer switch from the plain generator infrastructure asset; switch is notice-only.
- Power card, transfer switch card, storm drill panel, distinction note, empty state.
- Buy/bind `security`/refuel/service/sell/report-outage verbs with previews and receipts.
- Warnings: grid down, reserve under two nights, worn, no rule, duplicate purchase, insufficient load capacity.
- AI cockpit: outage response, fuel management, generator registration calls.
- Accessibility: grid/reserve as text+icon, tabular L/kW/nights, screen-reader step list, Escape with discard guard, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid status lamp with text | yes | partial | no | `PowerSeamBlock` grid badge `power-panel.tsx:164-176`; HUD line `farm-summary.tsx:342-362` |
| Generator capacity and fuel gauge | yes | partial | no | `power-panel.tsx:179-192`; `asset.kw/fuelL` rows `:97-129` |
| Reserve hours / low-reserve warning | partial | partial | no | `PublishedValue` reserve hours `power-panel.tsx:190-192`, `:218-232`; `lowReserve` `:232` |
| Two-night reserve line | no | no | no | no nights figure; only hours + fuel % `:179-192`, `:374-378` |
| Machines currently on backup | partial | no | no | `backupBadges` list `power-panel.tsx:305-309`, `:390-399`; no per-machine "running on backup" card |
| Overload / stopped machines list | partial | no | no | overload line `power-panel.tsx:203-208`; no stopped-machine fallbacks |
| Transfer switch vs generator distinction | yes | partial | no | note `power-panel.tsx:212`, `:383-388`; rule summary `automation-plan.ts:715-716` |
| Notice-only statement | yes | partial | no | engine `automation-effects.ts:1040-1043`; rule summary `automation-plan.ts:715-716` |
| Storm drill step list | no | no | no | no drill component in `power-panel.tsx` or game components |
| Refuel action and receipt | partial | partial | no | Refuel button `power-panel.tsx:151-152`, `:264-271`; generic receipt `action-dialog.tsx:115`, `:493` |
| Report grid outage | partial | partial | no | button `power-panel.tsx:154-155`, `:273-280` |
| Bind `security` rule by picker | partial | partial | no | generic rule drawer `equipment-desk.tsx:2243-2307`; no switch-specific card |
| Condition / service / sell | partial | partial | no | installed card `equipment-desk.tsx:2310-2452`; Service/Sell `:2414-2446` |
| Empty state with cost | no | no | no | generic `equipment-desk.tsx:2184-2187`; power panel "No power… records reported" `:341` |
| AI outage response / refuel / register | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- No two-night reserve line. The panel publishes reserve hours and a fuel-percentage gauge (`power-panel.tsx:190-192`, `:374-378`) but no nights figure, so the prompt's central warning rule is absent.
- No storm drill. There is no practice-outage step list; Report outage and Refuel are standalone buttons (`:262-280`) with no confirm sentence, no sequence and no restore step.
- No "running on backup" badges on dependent machines. `backupBadges` returns a de-duplicated id list (`:305-309`, `:390-399`); the milker/dryer/barn-light cards do not say they are riding on backup.
- No stopped-machines fallback list. The overload line says excess draws nothing and those machines stop (`:203-208`) but offers no manual fallbacks.
- Reserve is not labelled as an estimate. Fuel % is called "Fuel reserve (est.)" (`:334-336`, `:376`) but reserve hours have no estimate tag, unlike the prompt's requirement.
- Missing fuel reading cannot be distinct from empty. The seam says "Not published - this observation carries no power seam" (`:144-147`) at the panel level, but there is no per-gauge "fuel not available" state that hides the reserve line.
- Refuel has no litre bound or live preview: the button opens the generic schema form (`power-panel.tsx:264-271`) with no "0 to tank capacity, step 1 L, default fill to reserve" and no cost/nights preview.
- The transfer card is generic. `automation-assets.ts:718` marks the kind notice-only and the rule summary says so (`automation-plan.ts:715-716`), but there is no dedicated switch card with condition, rule chip, last transfer and notice-only explainer side by side with the generator.
- Empty state is generic (`equipment-desk.tsx:2184-2187`; `power-panel.tsx:341`); AI view is tool names only.

## Proposed UX

- **Power card in the HUD** (reuse `power-panel.tsx:288-410`): grid lamp with text, generator kW and tank L, a fuel gauge with a **two-night reserve line** and "nights remaining (estimate)" beside it, and a list of machines currently on backup with a badge on each.
- **Transfer switch card in Holdings** (reuse `equipment-desk.tsx:2339-2449`): condition + 10% marker, `security` chip, last transfer, and the notice-only explainer "This switch moves power; it does not produce a product" (`power-panel.tsx:212`); placed beside a generator asset card showing 20 kW / 200 L.
- **Storm drill panel** (new): a practice outage with a keyboard-operable step list — "1 Report outage → 2 Confirm transfer → 3 Refuel → 4 Restore grid" — each step a button with its consequence, and a "practice, unranked" autonomy label. No real fuel is burned in the drill.
- **Refuel dialog**: litres bounded 0 to tank capacity (step 1 L, default "fill to reserve"), cost and resulting reserve nights previewed live, cash before → after, and a receipt ("40 L = X¢ — reserve 1.2 → 3.4 nights (estimate)") kept on the Power card until the next event.
- **Report-outage dialog**: one-click with an explicit confirm sentence "Mark the grid down for this farm?" and Escape/focus return (`action-dialog.tsx:264`).
- **Warnings**: grid down, reserve under two nights, worn switch, unbound rule, duplicate purchase — each with a next action; an overload shows the stopped machines and manual fallbacks.
- **Buy/Service/Sell dialogs**: capital 28,000.00, installed 20 kW / 200 L, 160,000¢ service, cash before → after, receipts; sale removes capacity, fuel and the switch together.
- **Empty state**: "No standby power. Storms can stop every powered machine; a transfer switch costs 28,000.00."

## Data and server needs

- Publish reserve nights (with an "(estimate)" tag until the tank is measured) alongside reserve hours on the power seam (`power-panel.tsx:190-192`).
- Publish a per-machine "on backup" flag so machine cards can carry the badge; `backupBadges` currently returns ids only (`:305-309`).
- Publish a stopped-machines list with suggested manual fallbacks when load exceeds generator kW (`:203-208`).
- Publish a drill/practice mode that does not burn fuel or post to the ledger; no such surface exists.
- Publish the refuel schema with a litre bound, tank capacity, default and a live cost/nights preview; the button currently opens a generic form (`:264-271`).
- Publish a per-gauge "fuel not available" state that hides the nights line rather than showing 0 (`:144-147` is panel-level only).
- Publish the switch-vs-generator distinction as a dedicated card field from `automation-assets.ts:718` and `automation-effects.ts:1040-1043`.
- Redaction: asset ids are hover titles; labels are "Transfer switch" and "Standby generator · 20 kW."

## Accessibility

- Keyboard path: HUD Power card → switch card → dialogs; the drill step list must be a semantic ordered list usable by screen readers, with each step a real button.
- Grid state and reserve use text + icon, never colour alone; "grid DOWN" and "under two nights" are already text (`power-panel.tsx:166-176`, `:232`).
- Litres, kW and nights use `tabular-nums` with units; the reserve gauge should say "nights remaining (estimate)" in its accessible name.
- Reduced motion disables the transfer animation; at 360 px the lamp, gauge and backup list stack in one column with no horizontal overflow; refuel field and drill buttons keep 44 px targets; axe clean with the refuel dialog open.

## Player mental model and learnability

- **Prerequisites:** storms can cut the grid, and powered machines stop without electricity.
- **Likely misconception:** the transfer switch generates power. The card and note must say it only moves load to the standby generator (`power-panel.tsx:212`, `:383-388`) and attribute the benefit to the machines that keep running.
- **First success:** run the storm drill — report outage, watch backup badges, refuel — and recover without losing the milker.
- **Teaching order:** grid dependence → switch vs generator → two-night reserve → outage drill → service.
- **Safe practice:** the drill is a practice outage before a real storm; free sources of guidance remain and nothing irreversible is posted.

## Usability risks

- **Confusing the switch with the generator** - prevention: distinction note and separate cards; recovery: Power card lists kW and switch condition side by side.
- **Running out of fuel at night** - prevention: two-night reserve line with alert; recovery: refuel from the Power card.
- **Unbound rule during an outage** - prevention: rule chip visible before the storm; recovery: "Bind rule" while the outage banner is up.
- **Overloading the generator** - prevention: backup list shows load against capacity; recovery: stopped-machines list with fallbacks.
- **Trust risk — nights estimated as settled** - prevention: label "(estimate)" until the tank is measured; recovery: next burn line replaces it.
- **A refuel dialog that traps the player** - prevention: Escape closes with a discard guard naming unsaved litres, focus returns to the gauge (`action-dialog.tsx:264`); recovery: field keeps its last value.

## Emotional experience and pacing

- **Before:** vulnerability — the farm depends on the grid.
- **During:** controlled urgency — report, transfer, refuel.
- **After:** resilience — lights and milker stayed on.
- **Peak and ending:** the backup badge lighting on the milker is the peak; grid-returns recovery is the ending. Remove helplessness — every outage should have a playbook.

## Juice and feedback moments

- **Transfer event** (level 3): the power lamp shifts to backup and machine badges light one by one; reduced motion: instant badge list; sound: low generator thrum, opt-in.
- **Refuel** (level 1): the fuel gauge rises above the two-night line; reduced motion: instant gauge; sound: none.
- **Reserve warning** (level 1): the gauge turns amber under two nights; reduced motion: same; sound: none.

## Open questions

- Is the drill fun once and boring after, or does it deserve a repeat?
- Do students grasp the two-night reserve as a planning line?
- Should a failed outage ever cost an animal, or only lost production?

## Acceptance criteria

- [ ] A student can buy the switch, bind the rule and respond to an outage without reading JSON or a tool name.
- [ ] Purchase, refuel and service show a preview and confirmation.
- [ ] Outage and fuel events appear in the journal/inbox and are inspectable.
- [ ] The two-night reserve line is visible and reserve nights are labelled estimates until measured.
- [ ] Machines on backup and machines that stopped are listed with manual fallbacks.
- [ ] The switch is distinguished from the generator and its notice-only nature stated.
- [ ] Power loss and worn condition are recoverable with named actions; resale updates cash and NAV once.
- [ ] Refuel is bounded by tank capacity, unit-labelled in litres and previews cost and reserve nights.
- [ ] A missing fuel reading says "fuel not available" rather than 0 nights; the drill step list works by keyboard and screen reader.
- [ ] At 360 px the Power card and dialogs do not overflow and axe is clean with the refuel dialog open.
- [ ] A test would fail if the notice-only statement or the reserve line disappeared.

## Core dependencies (out of scope)

- Fuel burn, generator output, power gating and transfer behavior are engine rules (`automation-effects.ts:1035-1043`, `automation-profiles.ts:141-152`).
- Grid outage events come from the environmental/storm system; load calculations from automation asset loads; fuel prices are catalog values.
- The UI reads the power seam (`power-panel.tsx:130-285`); it does not recompute reserve or simulate outages beyond a non-posting drill.
