# Compost windrow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-04-compost-windrow.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `manage_manure` can build a windrow, turn it and apply finished compost through the amendment path, but there is no compost yard, windrow cards, turn/cure progress, ready suggestion or finished-mass estimate in the dashboard.

## What the prompt asks for

- Composting as a process, not a button: build, turn three times, cure sixty days, then apply.
- The payoff: roughly half the raw mass becomes finished compost, and the field nutrients it credits.
- The trade-off between quick raw spreading and slow, higher-value compost.
- Up to twelve windrows managed as a yard, each with its own stage and clock.
- Labour visible: turns and hauling are work orders even when the wage is small.
- The same setback and winter gates on final application as any manure.
- Guided Farm Compost yard card, windrow cards, ready suggestion, cure-complete inbox card.
- Manual Manure > Compost tools, windrow picker, Barn > Compost records.
- AI schedule trace of build/turn/apply and finished mass.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build a windrow | partial | partial | no | `manage_manure` action `pile` via specialist tool (`action-catalog.ts:624-640`) or tool list (`PlayScreen.tsx:667-792`) |
| Turn (max three) | partial | partial | no | `manage_manure` action `turn`; no turn counter shown |
| View stage, cure days, finished mass | no | no | no | No windrow entity in any view; tool output is text |
| Apply finished compost | partial | partial | no | `manage_manure` action `apply`; field picker via entity options (`entity-options.ts:41-61`) |
| Yard with up to twelve cards | no | no | no | No yard surface |
| Turn reminder / ready suggestion | no | no | no | Suggestions only cover harvest, plant, feed, alerts, deadlines (`suggestions.ts:24-113`) |
| Labour as work orders | partial | partial | no | Work orders list in Manual (`PlayScreen.tsx:559-563`); compost labour not surfaced |
| Setback/winter gates on apply | partial | partial | no | Generic form fields; no gate preview (`schema-form.tsx`) |

## Gaps

- No compost yard, windrow cards, stage chips, progress rings, days remaining or finished-kg estimate.
- The three-turn requirement and sixty-day cure are invisible; the player must remember them.
- No ready-to-apply suggestion or cure-complete inbox card.
- Apply dialog has no gates, nutrient credit preview or field nutrient state.
- Windrows are not in Records as labelled entities, so ids must be discovered from tool output.
- Labour and turn scheduling are not visible in the crew panel.

## Proposed UX

- **Compost yard** in the Manure hub: a grid of windrow cards, each with a stage chip (Building / Turning 1-3 / Curing / Ready), a progress ring plus text ("Turn 2 of 3 - 18 days curing"), estimated finished kg and a primary action (Turn / Apply / Stop).
- **Windrow detail drawer**: timeline of turns, cure clock, finished-mass estimate, source mass and an Apply action when ready.
- **Apply dialog**: field picker, setback gate list, winter status, rate cap, nutrient preview and cost.
- **Inbox card**: "Windrow 4 finished curing - ready to apply" with a link.
- **Plan-queue reminder** when a turn is due or cure completes.
- **Empty state**: "No windrows yet. Build one from stored manure to start composting."
- Primary flow: raw manure piling -> build -> turn prompts -> cure countdown -> apply -> field nutrient update.

## Data and server needs

- `TurnContext` needs `CompostWindrowView` (id, stage, turnsDone, cureDays, daysRemaining, rawKg, estimatedFinishedKg, source facility); windrows live in `manureStorageFor(state)?.windrows` (`manure-storage.ts:154`) but are not projected in `observation.ts`.
- Protocol: `CompostWindrowView`, `CompostApplyPreviewView` in `protocol.ts`; route `GET /api/sessions/:id/manure/compost`.
- The apply preview must return gates and nutrient credit in `PreviewResult.details` (`protocol.ts:690-698`).
- `records.ts` sees the state generically (`records.ts:135-185`); windrow ids should be stable and labelled so the picker is not free text.
- `redactSeeds` (`observation.ts:22-36`) is not relevant here.

## Accessibility

- Progress rings are paired with text.
- Stage chips are words, not colors alone.
- The yard is keyboard-navigable and each card is announced with its stage.
- kg and days use tabular figures.
- Reduced motion stops the steam animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three turns and cure days are visible and must complete before applying.
- [ ] Finished mass and nutrient credit are previewed and then posted.
- [ ] The yard is bounded and a full yard says so.
- [ ] A stopped or interrupted windrow is explained without losing the player's place.

## Core dependencies (out of scope)

- Turns required, cure days, finished share and the windrow cap are engine constants.
- Whether turn and cure labour is charged and capacity-gated is engine behaviour; the UI shows the labour it is told about and never promises a charge that is not enforced.
- Nutrient effect on soil and setback rules are engine; the UI displays them.
