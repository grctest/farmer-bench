# Flower culls, compost and waste - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/60-flower-cull-compost-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a compost windrow summary, a generic waste action and the engine's sound-lot donation rule all exist, but there is no Cull Tray, no waste ledger, no donation surface and no refused-sale card, so the flower-specific routing lesson is left to error codes.

## What the prompt asks for

- A Cull & Compost card and a Cull Tray after each harvest, with one row per cull lot and its grade reasons.
- Route choices per lot: compost windrow, waste disposal, or keep for inspection.
- A preview of the disposal cost, compost feedstock added and finished-compost estimate.
- A compost windrow card with feedstock, turns, cure days, expected output and stage labels.
- A waste ledger with each duty's amount, reason, due day and standing hit if unpaid.
- A donation dialog that accepts only sound surplus and explains why cull and unsound flowers are blocked.
- A clear block card when a cull lot is offered to a buyer: "Market buyers won't take it", with Compost and Dispose buttons.
- Warnings: waste duty starts tomorrow, food bank cannot accept unsound flowers, compost pile full.
- Never hide that cull flowers pay no cash, that they cannot be donated, and what leaving them costs.
- An AI cockpit view of routing decisions, feedstock debits and refused sales or donations.
- An empty state: "No cull material today."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cull & Compost card | no | no | no | No card; the flower enterprise panel is finance-only (`finance-desk.tsx:727-768`) |
| Cull Tray with grade reasons | no | no | no | Cull grade exists on the ladder (`flower-contract.ts:33-44`) and leftover lots are re-graded cull (`flower-enterprise.ts:555-560`); nothing lists them |
| Route to compost / waste | partial | partial | no | One catalog action "Dispose or compost waste" maps to `collect_waste` (`action-catalog.ts:572-578`); compost is built through the manure tool (`manure-storage.ts:90-100`) |
| Compost windrow card | partial | partial | no | Manure desk prints `Compost: N windrows · turn X of Y · curing Z d` (`manure-desk.tsx:279-284`) from `compostStatus` (`manure-plan.ts:126-150`); no capacity, stage labels or output estimate |
| Waste ledger with duties and standing | no | no | no | Duties, costs and standing hits exist (`waste-system.ts:156-190`, `:447-452`); no screen lists them |
| Donation dialog with eligibility | no | partial | no | `donate` accepts sound unsellable lots and refuses unsound ones (`community.ts:1380-1390`); it is not in the action catalog and the food bank appears only as a relation label (`neighbours-desk.tsx:40`) |
| Refused-sale block card for culls | partial | partial | no | `QUALITY_REFUSED` with `enablingTool: sell_direct` (`flower-enterprise.ts:518-521`) surfaces as an outcome banner (`outcome-banner.tsx:20-120`) |
| Paid disposal of flower lots | no | partial | no | `disposeFlowerLot` posts a per-bunch cost (`flower-enterprise.ts:680-760`); no catalog verb or receipt |
| Warnings before cost accrues | no | no | no | No surface shows a pending waste duty or a filling windrow |
| AI cockpit routing view | no | no | partial | Decision trace lists calls and codes (`decision-trace-panel.tsx:107-158`) |
| Empty state | no | no | no | Nothing to be empty |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- Flower cull lots are invisible as an object: the enterprise panel shows margin and cut counts, not cull bunches or cull share, though `cullSharePct` is in the projection (`protocol.ts:1106-1136`).
- The `culls` and `disposal` slices are livestock-only (`observe-views.ts:1119-1185`), so no flower cull ever reaches a desk.
- `disposeFlowerLot` has no player verb; a cull lot can only leave through a florist settlement that silently culls it, or a forced sale path.
- Donation is engine-only: no Donate action, no eligibility row, no disabled reason in the UI.
- Waste duty cost, due day and standing hit are posted by `chargeWasteDuty` and `wasteStandingHit` but never shown; the player meets them only as a cash drop or a standing fall.
- Compost has one terse line with no capacity, stage or expected finished tonnes, so the reward of composting is invisible.
- No summary suggests `Compost the cull tray` or `Waste duty due`, and no hints in `hints.ts:3-30` cover disposal.
- The sale refusal names `sell_direct` rather than the real next action, compost or dispose.

## Proposed UX

- **Cull & Compost card (Guided Farm, farmstead map).** Chips: `18 cull bunches`, `Windrow 2 turns · 18 cure days`, `Waste duty due in 2 days`. Tip: "Cull flowers pay nothing - compost them and feed next year's field."
- **Cull Tray (after a cut).** One row per cull lot with crop, bunches, grade badge, reason chips (`damage`, `disease`, `zero vase life`) and route buttons `Compost`, `Dispose`, `Keep for inspection`.
- **Route preview.** Before confirming: `Compost: +0.4 t feedstock, ~0.12 t finished in 18 days` or `Dispose: -$12.00 today`. The waste-duty line reads `If left: $8.00 duty tomorrow and -5 standing`.
- **Compost windrow card.** Feedstock tonnes, turn count `2 of 4`, cure days `18 of 30`, a progress bar with stage labels and `Apply to field` when finished.
- **Waste ledger.** A table: reason, amount, due day, status, standing hit; rows link to the disposing action.
- **Donation dialog.** Eligible sound lots only; cull and unsound rows are disabled with `Cull and unsound flowers cannot be donated` beside them.
- **Refused sale block.** `This is a cull lot. Market buyers won't take it.` with `Compost` and `Dispose` buttons, kept in the journal.
- **Empty state.** "No cull material today. Healthy stands produce less waste."
- **Primary flow:** tray -> inspect -> route -> preview -> confirm -> windrow or ledger -> apply compost.

## Data and server needs

- Project a flower cull slice: lotId, cropId, bunches, grade, reasons, vase life, valueCents, daysUntilWasteDuty and the available routes with their preview costs.
- Extend `FlowerEnterpriseView` (`protocol.ts:1106-1136`) so `cullSharePct` and cull bunches per crop are rendered rather than hidden.
- Expose the waste duty ledger from `waste-system.ts` (kind, cost, scheduled day, overdue flag, standing hit) and the compost windrow state from `manure-storage.ts` (feedstock, turns, cure days, capacity, expected output).
- Surface the `donate` eligibility result (`community.ts:1380-1500`) per lot with the refusal reason, and add a Donate action to the catalog.
- Add `disposeFlowerLot` and the compost build/turn/apply verbs to the action catalog with prefills.
- Carry the disposal cost and compost feedstock into the inbox receipt with stable keys.
- Redaction: keep compost nutrient content and duty amounts in the catalog; publish applied values.

## Accessibility

- Keyboard path: tray -> lot row -> route button -> preview -> confirm, with no drag-only interaction.
- Grade and route states use icon plus text, never colour alone.
- Compost progress is announced as text (`2 of 4 turns, 18 of 30 cure days`) and the ledger is a real table with headers.
- Money carries a sign and a unit; bunches and tonnes use tabular figures.
- Reduced motion removes the bunch-shrink and bar-grow animations; the numbers are identical.
- "Cull" is defined in plain words on first use: "flowers too damaged or old to sell".

## Player mental model and learnability

- **Prerequisites:** the student knows a harvest produces lots and that some flowers are too damaged to sell.
- **Likely misconception:** cull flowers can go to the food bank or the market. Both blocked paths must explain themselves.
- **First success:** route the first cull lot to the windrow and watch the feedstock rise and the finished estimate grow.
- **Teaching order:** read the tray, inspect reasons, compost one lot, then meet the waste-duty ledger.
- **Safe practice:** the first cull is small and composting is free, so disposal cost is understood before it is charged.

## Usability risks

- **Leaving cull material until a duty accrues** - prevention: the tray shows the duty that starts tomorrow; recovery: `Dispose` posts the cost with its reason and keeps the ledger line.
- **Trying to donate unsound flowers** - prevention: donation rows are disabled with the reason; recovery: `See eligible lots` filters to sound surplus.
- **Filling the compost pile** - prevention: the windrow card shows capacity and cure days; recovery: `Apply compost to a field` frees space.
- **Expecting cash from cull flowers** - prevention: no sale tool is offered on a cull lot; recovery: the refused sale names the block and offers compost or waste.
- **Trust risk: a silent drain from waste duties** - prevention: every duty is listed with amount and due day; recovery: the ledger line links to its posting.

## Emotional experience and pacing

- **Before:** mild distaste - waste feels like failure.
- **During:** a useful routing decision that turns trash into feedstock.
- **After:** quiet stewardship satisfaction, or a small pang at a waste-duty charge.
- **Peak and ending:** the tray emptying into the windrow is the peak; finished compost going onto a field is the ending. Remove shame from the cull itself.

## Juice and feedback moments

- **Route to compost** (level 2): the cull bunches shrink and the windrow bar grows with the feedstock; reduced motion: instant numbers; sound: soft rustle, opt-in.
- **Finished compost applied** (level 3, first application only): the field nutrient bars rise as the windrow empties; reduced motion: final bars; sound: none.
- **Waste duty posted** (level 1): the ledger line appears in amber with amount and reason; reduced motion: same; sound: none.
- **Donation blocked** (level 1): the disabled row shows the reason beside it; reduced motion: same; sound: none.

## Open questions

- Is composting motivating on its own, or does it need a visible field-nutrient payoff?
- Should cull material ever be sellable to a specialty buyer, or is the no-sale rule the lesson?
- How harsh should the waste duty be before students hide waste instead of managing it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can route cull flowers to compost or waste without JSON.
- [ ] No sale tool offers cash for a cull flower lot, and an attempted sale is visibly refused.
- [ ] Unsound flowers cannot be donated, and the block explains why.
- [ ] Compost feedstock is debited from the cull lot and finished compost is bounded and visible.
- [ ] An unmanaged cull lot shows its pending waste cost before it is charged.
- [ ] A failed route or blocked donation leaves cash, inventory and standing unchanged.

## Core dependencies (out of scope)

- The finished-compost share, turn count, cure days and waste-duty amounts are engine calibration.
- Whether a flower-cull waste duty kind exists is an engine/catalog rule.
- Food-safety soundness rules and donation eligibility are engine truth.
- Compost nutrient content and field application limits come from the soil systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Flower cull lots are invisible as an object: the enterprise panel shows margin and cut counts, not cull bunches or cull share, though `cullSharePct` is in the projection (`protocol.ts:1106-1136`).
  - The `culls` and `disposal` slices are livestock-only (`observe-views.ts:1119-1185`), so no flower cull ever reaches a desk.
  - `disposeFlowerLot` has no player verb; a cull lot can only leave through a florist settlement that silently culls it, or a forced sale path.
  - Donation is engine-only: no Donate action, no eligibility row, no disabled reason in the UI.
  - Waste duty cost, due day and standing hit are posted by `chargeWasteDuty` and `wasteStandingHit` but never shown; the player meets them only as a cash drop or a standing fall.
  - Compost has one terse line with no capacity, stage or expected finished tonnes, so the reward of composting is invisible.
  - No summary suggests `Compost the cull tray` or `Waste duty due`, and no hints in `hints.ts:3-30` cover disposal.
  - The sale refusal names `sell_direct` rather than the real next action, compost or dispose.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
