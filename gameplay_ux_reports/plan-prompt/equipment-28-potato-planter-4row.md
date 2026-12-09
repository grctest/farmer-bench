# Potato planter (4-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-28-potato-planter-4row.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - planting and the machinery lifecycle tools exist, but the dashboard has no planter asset page, delivery tracker, calibration state or pass feedback, so the specialist-machine story is only reachable as generic forms.

## What the prompt asks for

- A shop card with distinct Buy $26,000 / Resale $13,650 / Lease $585-month figures, a 28-day delivery pill, a potato-only crop chip, 150 hp requirement and 3 ac/h pace.
- A delivery tracker with ordered → arrives → ready countdown, and an amber warning when arrival falls after the potato window.
- A machine detail panel: condition, hours, service due, calibration meter, attachment, operator, last field, next best action.
- A planting dialog with field soil/seedbed/stone/frost summary, seed and nitrogen requirements, expected population, pass time and cost preview; Confirm gated on valid seed, tractor and operator.
- A live pass card with acre progress, seed hopper, stand estimate and a stop control that respects the field boundary.
- A journal entry with a plain summary plus an expandable numbers block (seed used, acres, population %, fuel, hours, condition, cash).
- Specific refusals with a next action, leaving cash, seed and the field unchanged.
- Service / repair / winter lay-up / sale / auction reachable from machine detail and settling once.
- An AI-cockpit trace of order → delivery → attach → calibrate → seed/N → plant → service → lay-up → sell.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with price triad, lead-time pill and potato scope | no | no | no | `shop-dialog.tsx` equipment tab only renders a "Buy machinery" button; catalog prices and lead time are not projected into `TurnContext` (`observation.ts`) |
| Order / lease with an arrival date | partial | partial | no | `buy_machine` / `lease_machine` surface as generic specialist actions via `tool-index-dialog.tsx`; no arrival date before or after ordering |
| Attach / configure tractor and operator | partial | partial | no | `configure_machine` is a raw form; `machine_id`/`operator` options come from `entity-options.ts`; no machine detail |
| Calibration status and population error | no | no | no | `calibrate_equipment` is only a raw form; no status, meter or error preview anywhere |
| Seed and N requirement before planting | partial | partial | no | `plant_field` suggests `seed_units` from acres × crop seed rate (`action-catalog.ts#suggestedInputValue`); no N recommendation; shop lists products without prices |
| Plant with live pass / stand estimate | partial | partial | no | `Plant a crop` (`action-catalog.ts` plant definition) submits immediately; no pass card, hopper or stand |
| Journal numbers block | no | partial | no | `journal-panel.tsx` shows code and message only; raw calls behind dev mode; Manual inbox only records informational tools |
| Service / repair / lay-up / sell | partial | partial | no | Specialist tools in `tool-index-dialog.tsx`; no machine dossier and no fee preview |

## Gaps

- Guided Farm has no equipment surface at all: `shop-dialog.tsx` has one button per shop category and `GameScreen.tsx` never renders a Holdings card, so the planter has no identity beyond an id in `records-dialog.tsx` and a generic form.
- `action-dialog.tsx` derives inputs from the tool schema and shows only dry-run previews. `plant_field` does not accept dry-run, so Preview resolves to `DRY_RUN_UNSUPPORTED` in `manager.ts#preview`.
- Field targets are not filtered by crop scope: `action-catalog.ts#fieldTargets` lists every field, so "Potato only" is discovered only from a server refusal.
- `journal-panel.tsx` cannot show the required numeric deltas because `ToolEnvelopeSummary` carries only name, ok, code and ignoredArgs (`protocol.ts`).
- No delivery queue, calibration state, attachment state, seed hopper or stand estimate is projected into `TurnContext`; `machines` in `observation.ts` carries only id, name, condition, out-of-service and repair days.

## Proposed UX

- **Shop → Equipment catalog.** Replace the single button with a card grid fed by a catalog projection. The planter card shows name, 4-row badge, 3 m width, "Potato only" chip, 150 hp, 3 ac/h, three separately labelled price rows (Buy / Resale / Lease per month), a "28-day delivery" pill, plus "Compare with hire" and "What can it plant?" (potatoes only).
- **Order dialog.** Payment (cash or finance), a delivery timeline preview ("Order today → arrives day 84 → potato window day 90-120"), an amber "arrives after the window" warning with the next window, and a confirm that states cash down and arrival day.
- **Delivery tracker.** A Holdings card: ordered day → arrives day → "ready to plant" with countdown. Once arrived, "Attach & calibrate" is the primary action.
- **Machine dossier.** One panel per machine: condition gauge, engine hours, hours until service, calibration meter with OK / due / overdue, mounted attachment, current operator, last field, and a "Next best action" line. Verbs: Configure, Calibrate, Service, Repair, Winter lay-up, Sell / Auction.
- **Planting wizard.** Step 1 field summary (acres, soil temperature, seedbed status, stone class, frost risk) read from the already-projected `context.fields` values. Step 2 seed and N requirements with "Buy seed potatoes" / "Buy nitrogen" shortcuts. Step 3 planter, tractor and operator with auto-bind suggestions and override. Step 4 preview: expected population, pass time and cost. Confirm stays disabled until seed, tractor and operator are valid, and each refusal is a sentence with a fix.
- **Pass card.** Acres progress, seed hopper remaining, estimated stand, weather/wear multiplier, and Pause/Stop that stops at the last completed boundary. The card survives refresh by reading the work order.
- **Journal.** A plain sentence plus a "Numbers" disclosure with seed used, acres, population %, fuel, engine hours, condition change and cash change, each with units.

## Data and server needs

- Extend `buildTurnContext` (`observation.ts`) with a `machinery` projection: hours, fuel litres, attachment id, calibration state/due day, delivery queue and arrival day, last field, current work state. The observation already carries machine state; only the projection and `protocol.ts` types are missing.
- Add a `deliveryQueue` projection and a `shop` projection (catalog machine id, prices, lease, lead time, crop scope, power requirement) so the shop card is not hardcoded.
- Extend `ToolEnvelopeSummary` or `TurnResultView` with per-call `details` so the journal can render numbers; `InboxEntryView.details` already proves the shape.
- Support a real preview for `plant_field` (dry-run or a dedicated estimate endpoint on `/api/sessions/:id/preview`) returning seed, N, population, cost and refusal reasons.
- Filter field targets by the selected machine's crop scope; this needs `crop_scope` in the machine projection.
- Keep `redactSeeds` (`observation.ts`) in place; no seed or hidden weather values should leak into previews.

## Accessibility

- `ActionDialog` already traps focus (`useFocusTrap`) and Escape closes it (`GameScreen.tsx`); the wizard must keep that trap, restore focus to the launching chore, and support Enter to advance.
- Calibration meter and seed hopper as labelled meters with `aria-valuenow`, a text value and units; status uses text plus icon, not colour alone.
- Numbers use tabular figures with explicit units; the journal numbers block is a real table with a caption.
- `fb-rise` already honours `prefers-reduced-motion` in `global.css`; the pass progress bar must update without animation under that setting.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three price figures are labelled distinctly and never appear as interchangeable aliases.
- [ ] The 28-day lead is shown before ordering and the arrival date is visible afterwards.
- [ ] Potato-only scope is enforced and explained; a corn or beet field cannot be planted.
- [ ] Seed at 2,200 lb/ac and the 200 lb/ac N recommendation are shown before planting.
- [ ] Calibration status and its population-error consequence are visible before and after a pass.
- [ ] A refused planting changes nothing and offers a next action.

## Core dependencies (out of scope)

- Potato emergence and stand modelling (soil temperature, crusting, frost) lives in the engine; the UI can only present what the engine exposes.
- Published order rate versus condition-scaled actual rate can differ in the scheduler; the UI must label estimates as estimates until the pass settles.
- Custom-hire availability for potato planting is a catalog/contractor question; the frontend can only offer what exists.
