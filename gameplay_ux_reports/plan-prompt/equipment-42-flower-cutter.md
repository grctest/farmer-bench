# Flower cutter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-42-flower-cutter.md` against the current FarmBench dashboard.

## Verdict

**Needs core work** - the acquire/mount/service/sell shell is reachable, but cutting flowers with a bound crew is not a schedulable operation in the core, so the dashboard cannot honestly offer the central cut → cooler → grade flow.

## What the prompt asks for

- A real machine with a real crew: acquire (7-day lead), mount on a tractor, bind a qualified cutting crew, cut at a stem rate, and pay wages.
- Exact scope: `cut_flowers` and `sunflower_flowers` only; never fall back to a combine, corn header or generic mower.
- Bloom stage, rain, cooler capacity and grade as the core decisions.
- Per-cut labour hours and the wage bill visible.
- Wear, service, repair, lay-up, resale and NAV.
- A shop card with two crop chips, 7-day delivery, price figures and a "Crew-operated" badge.
- A pre-cut dialog (bloom stage, acres, expected stems/ac, crew size and skill, hours, wage estimate, weather, cooler space, cost preview).
- A pass card, cooler card, bunch/lot card, crew panel and journal.
- Refusals: no combine/header/mower substitution, missing or unqualified crew, blocked queue, full cooler, rain on bloom.
- An AI-cockpit trace of the cutter, crew, hours, bloom decision, cooler and sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Acquire with 7-day lead and prices | partial | partial | no | `buy_machine` / `lease_machine` forms; lead time and prices are not shown (`shop-dialog.tsx`) |
| Mount cutter on tractor | partial | partial | no | `configure_machine` raw form; no machine dossier |
| Bind a qualified cutting crew | partial | partial | no | `WorkforcePanel` lists workers with skill/certifications; crew binding for a cut order is not a UI concept |
| Cut with stems/hour, crew hours, wages | no | partial | no | Cutting is not a schedulable work-order operation or specialty (core dependency); `harvest_field` exists but the crew-cut flow is not modeled |
| Cooler capacity gate | partial | partial | no | Cooler is a structure; no cooler card or capacity check in the UI |
| Bloom stage / rain grade | no | partial | no | Bloom state appears only in tool data; no pre-cut forecast card |
| No-substitute refusal (combine/mower) | no | no | no | No machine-role validation UI; the picker lists all machines |
| Journal of cut, labour, grade, sale | no | partial | no | Code/message journal only |

## Gaps

- The core operation is missing: without a schedulable flower-cutting work order, the UI cannot show a pass, crew hours or wages honestly.
- No crew cut confirmation; `WorkforcePanel` shows workers but not assignment to a cut.
- No cooler card or capacity, no bunch grade forecast, no bloom-stage indicator on the field.
- The two-crop scope and no-substitute rule are only server-side.
- The cutter is not distinguishable from other machines.

## Proposed UX

- **Shop card** "Flower cutting implement": crop chips "Cut flowers, Sunflower flowers" only, 7-day delivery, New / Used / Lease rows, and a "Crew-operated" badge.
- **Flower desk** (when a flower field exists): a card showing bloom stage, acres ready, expected stems/ac, weather (rain risk), cooler free space and a "Plan a cut" button.
- **Pre-cut wizard.** Field and bloom stage → cutter + tractor → crew picker with qualification, fatigue, per-cut hours and wage estimate → cooler destination with capacity → preview (stems, bunches, hours, wages, grade forecast) → confirm.
- **Pass card.** Acres cut, stems harvested, bunches, crew hours, cooler fill.
- **Cooler card.** Capacity, bunches inside, temperature, days held, "Move to sale".
- **Bunch/lot card.** Flower type, stems, grade, cold-chain entry time, value.
- **Crew panel.** Assigned workers, qualification, fatigue, hours, wages posted.
- **No-substitute refusal** in the machine picker: combining a combine/header/mower for a flower cut is refused with "Only the flower cutting implement can cut flowers. A combine or mower would damage the bloom." and an offer to switch.
- **Honest queue state** while cutting is unscheduled: "Crew cutting is not yet schedulable - the plan is queued" rather than a fake pass.

## Data and server needs

- Project the flower cutter and attachments, cooler structure capacity/contents, bloom stage per flower field and crew assignment readiness into `TurnContext`.
- Expose the cutter's crop scope and capability so the machine picker can validate and explain the no-substitute rule.
- Add a `flowerCut` preview endpoint or dry-run that returns stems, bunches, crew hours, wages and grade forecast.
- Add numeric `details` to `TurnResultView` for stems, wages, grade and cooler fill.
- Until the scheduler supports the cut operation, the UI must show the queue state from the engine, not simulate a cut locally.

## Accessibility

- Keyboard: crew picker, bloom-stage info, confirm; focus trapped and restored.
- Stems, bunches, hours and wages all with units; grade uses text plus chip.
- Weather risk is a sentence; screen-reader labels on worker and cooler lists.
- Reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The exact two-crop scope is enforced and explained.
- [ ] No combine/header/mower can complete a flower cut.
- [ ] Per-cut hours and wages are shown before and after.
- [ ] A missing or unqualified crew blocks the cut.
- [ ] Cooler capacity gates the harvest.

## Core dependencies (out of scope)

- Cutting is not yet a schedulable work-order operation or specialty for `cut_flowers`; this is a core scheduler dependency. The UI must show the queue state honestly.
- Stem rate, bloom grade and cold-chain math live in the engine.
- The flower cooler is a capital asset with its own basis; capacity is engine-side.
- Resale fee math is engine-side; the UI shows the published fee lines.
