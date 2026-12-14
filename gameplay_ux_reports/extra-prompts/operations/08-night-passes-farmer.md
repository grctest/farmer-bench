# Night-passes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/08-night-passes-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - standing rules run in the engine and are recorded with per-rule outcomes, and the day recap reports the night's net changes, but there is no Standing Rules panel, no capability labels, no ordered Night brief, and no player surface reads `lastAutomationNight`.

## What the prompt asks for

- A Standing Rules panel before night: rule cards with name, kind, capability label, target, enabled toggle and "last night: proposed / advised / quiet".
- A capability legend: "Performs work - creates or changes", "Advises only - suggests, never runs", "Checks - reads and reports".
- A documented, fixed order: standing rules first, then the nightly scheduler passes.
- A Night brief after the night as an ordered timeline with two visually distinct sections and an outcome chip plus one-line result per entry.
- Outcome chips: "Proposed order #123", "Changed field 4", "Checked - nothing to do", "Advised - not automated", "Couldn't run - reason".
- Proposed orders linked from the brief, and advisory entries that never show a work-order id as if it were created.
- A capital section with the same honest labels for capital automation.
- A pre-night summary counting enabled rules by capability ("3 perform work, 2 advise only").
- An empty state: "No standing rules. Add one, or let the scheduler passes run the night alone."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing rules list with kind | no | partial | partial | Rules live in `state.automation.rules` (`automation.ts:513`); `set_automation` is a specialist tool (`registry/operations.ts:387`); the Equipment desk's "Controllers & automation" list is automation *assets*, not rules (`equipment-desk.tsx:1339-1401`) |
| Capability labels and legend | no | no | no | No surface distinguishes perform/advise/check; the engine only has execution reasons and no-op codes (`automation.ts:116-129`) |
| Fixed order, rules then passes | no | no | no | Night automations run inside the scheduler's night pass (`scheduler/index.ts:2236-2245`); the order is never shown |
| Ordered Night brief timeline | no | no | no | `DayRecapDialog` renders generic delta lines (`day-recap-dialog.tsx:23-47`) |
| Outcome chip per rule | no | no | partial | `AutomationExecution` carries `applied` and `reason` (`automation.ts:67-75`); `AUTOMATION_EXECUTED` notices are appended (`scheduler/index.ts:2244-2270`) but not in `TurnContext`; only `get_power_status` exposes `lastNightExecutions` (`registry/operations.ts:930`) |
| Proposed order linked | no | no | no | `activationTargetId` exists on the execution (`automation.ts:71-74`); nothing links it |
| Advisory styled differently | no | no | no | No UI shows "advised" versus "performed" |
| Capital automation section | no | no | no | Capital automation is engine-side (`automation-assets.ts:147`, `automation-effects.ts:799`); no UI groups it |
| Pre-night summary | no | no | no | Advancing into night is a plain "Next day"/"Finish phase" button (`GameScreen.tsx:804-820`) |
| Empty state | no | no | no | Nothing lists rules, so nothing can be empty |

Legend: yes = a player-facing surface exists; partial = only raw data or a specialist tool; no = nothing in the UI.

## Gaps

- No component in `src/_astro/src/components/game/` renders standing rules or their night outcomes. `automation-plan.ts` is a different feature: it summarizes equipment controller records (`automation-plan.ts:39-237`), not `automation.rules`.
- `lastAutomationNight` is persisted with `executions` (`automation.ts:53-60,812-824`) but only read by the `get_power_status` tool (`registry/operations.ts:930`). The player never sees it.
- Execution reasons are developer text: `already_scheduled`, `no_execution_seam`, `field_missing`, `above_threshold`, `power_unavailable`, `automation_stale`, `asset_executed:<kind>`, `needs_activation: ...` (`automation.ts:540-700`). None is mapped to a player sentence or a capability label.
- An advisory outcome and a performed outcome can look identical in the data: both are `applied: false` with a reason, so the UI must derive the capability from the rule kind and executor, not from `applied`.
- No pre-night summary exists; "Next day" crosses the night without saying which rules are enabled.
- The day recap cannot attribute any line to a rule or a scheduler pass, so the player cannot tell automation from weather or market.

## Proposed UX

- **Standing Rules panel (Guided Farm, one collapsible card above the day controls):** rule cards in a compact list - "Irrigation timer · field F-12 · performs work · last night: proposed WO-44", "Fence check · checks only · last night: quiet". Each card has an enable toggle and an edit verb; no separate page.
- **Capability chips (three, always in the same order):** "Performs work" (filled icon), "Advises only" (outline icon), "Checks" (magnifier). Text plus icon, never color alone.
- **Pre-night summary on the advance control:** "Tonight: 3 rules perform work, 2 advise only, 1 checks. Scheduler passes run after." Shown in the confirm step of "Next day".
- **Night brief (inside the existing day recap dialog, not a new screen):** after the delta lines, two headed sections - "Standing rules" with numbered entries, then "Scheduler passes" with numbered entries. Each entry: outcome chip, one-line result, and a link when an order was proposed.
- **Outcome chips:** "Proposed order #44" (link), "Changed field 4", "Checked - nothing to do", "Advised - not automated", "Couldn't run - no free slot". Advisory entries use "suggested" wording and never an order id.
- **Capital group:** capital rules listed under the same two labels, "Acted" or "Advised only", with the ledger line when money moved.
- **Empty state:** "No standing rules. Add one, or let the scheduler passes run the night alone." with an "Add a rule" verb.
- **Manual:** the rule form is the existing specialist `set_automation` form; add the capability label to its header. **AI cockpit:** one log line per rule - order number, rule id, executor, outcome - with no motion.

## Data and server needs

- Project `automation.rules` (id, kind, target, enabled, assetId) and `lastAutomationNight.executions` into `TurnContext` or a `desks.automation` slice; both already exist in engine state (`automation.ts:53-75`).
- Publish the engine's execution order for the night (rules then passes) so the brief cannot invent one; the scheduler already has it at `scheduler/index.ts:2236`.
- Map each rule kind to a capability (`performs | advises | checks`) in one shared table owned by the engine or catalog, and map execution reasons to player sentences (`no_execution_seam` -> "isn't automated yet", `above_threshold` -> "nothing to do").
- Carry `enablingTool` and `activationTargetId` through to the brief so a proposed order is one click away (`automation.ts:71-74`).
- Expose the scheduler pass list for the same night from the existing night-run result; do not reconstruct it in the client.

## Accessibility

- Capability is text plus icon; advisory entries use wording ("suggested"), not just a lighter tone.
- The brief is an ordered list with headings, navigable by keyboard, each entry announcing its outcome.
- Order numbers are tabular and copyable.
- Reduced motion: entries appear in order without stagger; the night transition is a text change.
- Sound is opt-in: a soft page-turn per brief section and a quiet morning chime.

## Player mental model and learnability

- **Prerequisites:** the student knows some tasks can be automated and some only suggested.
- **Likely misconception:** "A rule named Auto-repair repaired something." The capability label and the advisory styling correct it.
- **First success:** reading one brief entry that matches the rule card's "last night" line.
- **Teaching order:** rule kind -> capability label -> night brief order -> proposed order -> advisory entry -> scheduler pass.
- **Safe practice:** Practice mode; rules can be disabled, and a night can be replayed from a fixed seed.

## Usability risks

- **An advisory rule looks like an executed one** - prevention: distinct wording, styling and no order id; recovery: the entry explains what it suggested.
- **The brief order is wrong or unlisted** - prevention: sections and sequence numbers come from the engine's execution order; recovery: the AI cockpit log shows the same order for comparison.
- **A rule kind silently does nothing** - prevention: every kind has a capability label and a "last night" outcome; recovery: the brief marks it as advisory or unimplemented.
- **Trust risk - capital automation appears to spend but only notices** - prevention: capital entries carry the same capability labels; recovery: the ledger shows no spend when none happened.

## Emotional experience and pacing

- **Before:** quiet preparation - setting the farm up for the night.
- **During:** calm reading of an orderly log.
- **After:** trust when every line matches what the rules promised; curiosity when an advisory rule points at real work.
- **Peak and ending:** the peak is a rule that did exactly what its label said; the ending is the morning plan. Remove the feeling of magic or of being lied to by automation.

## Juice and feedback moments

- **Night begins** (level 1): the standing rules collapse into the night queue; reduced motion: instant collapse; sound: one low note, opt-in.
- **Rule outcome settles** (level 1): the outcome chip stamps onto the brief entry; reduced motion: static chip; sound: none.
- **Morning brief opens** (level 2): the two sections unfold in order and proposed orders glow once; reduced motion: sections already open; sound: a gentle morning chime, opt-in.

## Open questions

- Should the player ever see the raw rule kind ids, or only the plain names?
- How should an advisory rule be promoted into a real executor - a code change, or a player-authored rule?
- Is the Night brief a morning surface, a journal entry, or both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every registered rule appears in the brief in the engine's execution order.
- [ ] Each entry is labeled as performed, proposed, advised or checked - never ambiguous.
- [ ] A rule kind that only emits a notice is visibly advisory and never shows a created order.
- [ ] Capital rules show real effects or an honest advisory label.
- [ ] Scheduler passes appear after standing rules, in order.

## Core dependencies (out of scope)

- The engine owns the rule kinds, their executors, the night runner and the pass order (`automation.ts`, `scheduler/index.ts`); the UI reports outcomes and never claims an effect.
- Capital automation behavior is engine authority (`automation-assets.ts`, `automation-effects.ts`); the brief displays what settled.
- The Night phase boundary belongs to the four-phase clock; the brief is generated from the night run.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - No component in `src/_astro/src/components/game/` renders standing rules or their night outcomes. `automation-plan.ts` is a different feature: it summarizes equipment controller records (`automation-plan.ts:39-237`), not `automation.rules`.
  - `lastAutomationNight` is persisted with `executions` (`automation.ts:53-60,812-824`) but only read by the `get_power_status` tool (`registry/operations.ts:930`). The player never sees it.
  - Execution reasons are developer text: `already_scheduled`, `no_execution_seam`, `field_missing`, `above_threshold`, `power_unavailable`, `automation_stale`, `asset_executed:<kind>`, `needs_activation: ...` (`automation.ts:540-700`). None is mapped to a player sentence or a capability label.
  - An advisory outcome and a performed outcome can look identical in the data: both are `applied: false` with a reason, so the UI must derive the capability from the rule kind and executor, not from `applied`.
  - No pre-night summary exists; "Next day" crosses the night without saying which rules are enabled.
  - The day recap cannot attribute any line to a rule or a scheduler pass, so the player cannot tell automation from weather or market.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
