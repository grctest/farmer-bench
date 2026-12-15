# Night passes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/08-night-passes-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the equipment desk lists engine rule kinds and the last night's executions with honest applied/reason labels, and the recap shows four fixed Night-close rows, but there is no pre-night capability summary and no ordered brief that separates standing rules from scheduler passes.

## What the prompt asks for

- Know the rules: every registered standing rule and its kind is visible before night.
- Complete vocabulary: every rule kind the engine processes is represented, with an honest capability label.
- Fixed order: standing rules run first, then the nightly scheduler passes, in the documented order.
- Real effects are real: a rule that performs work shows the resulting order or state change.
- Advice is advice: a notice-only rule says so and never looks like an execution.
- Capital rules honest: capital automation shows whether it acted or only advised.
- A Standing Rules panel before night, and a Night brief after with a "Standing rules" section followed by a "Scheduler passes" section.
- Proposed orders link from the brief; a rule card carries "last night: proposed / advised / quiet".
- A capability legend and distinct outcome chips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing rule list | partial | partial | no | Rule catalogue in `equipment-desk.tsx:2277-2330`; not a pre-night panel |
| Engine rule-kind vocabulary | yes | yes | no | `ruleKinds` joined to rules, `automation-plan.ts:674-687`; `ruleSummary` at `:724-734` |
| Capability label per rule | no | no | no | Only a one-paragraph summary; no performs/advises/checks label |
| Pre-night summary of enabled rules | no | no | no | `SleepDialog` has no rule count or list, `day-clock.tsx:123-260` |
| Fixed order visible | partial | partial | no | Four Night-close rows in fixed order, `day-recap-dialog.tsx:141-179`; not the pass order |
| Standing rules then scheduler passes | no | no | no | One flat recap; no two-section timeline |
| Outcome per execution | yes | yes | no | Last-night automation rows, `day-recap-dialog.tsx:91-139`; nightly log `equipment-desk.tsx:2415-2475` |
| Advisory versus executed | partial | partial | no | Outcome labels Delivered / No-op / No power / Notice, `automation-plan.ts:320-372`; engine advisory notice `automation.ts:705-709` |
| Capital section | partial | partial | no | Assets card with last run, `equipment-desk.tsx:2200-2265`; no capital grouping in the brief |
| Proposed order link | partial | partial | no | Completed work orders listed as text, `day-recap-dialog.tsx:183-193`; no link |
| Rule card "last night" line | partial | partial | no | Per-rule catalogue counts only, `equipment-desk.tsx:2287-2305` |
| Empty state | partial | partial | no | Nightly-log empty text, `equipment-desk.tsx:2417-2421`; no empty brief |

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

## Gaps

- **No pre-night roll call.** The player confirms Night from `SleepDialog` without seeing which rules are enabled, what they target or whether they can act (`day-clock.tsx:123-260`).
- **Capability is never labelled.** The rule catalogue shows kind, enabled/bound counts and a summary (`equipment-desk.tsx:2277-2330`); nothing says "performs work", "advises only" or "checks".
- **The brief is flat.** `NightCloseSection` renders four close rows then automation rows then the settled day block (`day-recap-dialog.tsx:141-246`); standing rules and scheduler passes are not separated, sequenced or numbered.
- **The pass order is compressed to four labels.** Delegation review, worker performance, finance close and payroll (`day-recap-dialog.tsx:26-70`) do not cover the domain passes the engine actually runs (`labor-system.ts:533-575`).
- **Advisory rules look like log entries, not advice.** `AUTOMATION_RULE_ADVISORY` is classified as a generic "Notice" (`automation-plan.ts:364-372`) with the same badge styling as any other notice (`equipment-desk.tsx:2424-2450`).
- **Capital automation has no attributed section.** The asset card shows a last run, but the morning brief does not group capital effects or say whether they spent.
- **No proposed-order link.** A rule that creates an order shows up only in a text list of completed orders, if at all; there is no click-through to the order or its proposal.
- **No rule-level last-night line.** The catalogue counts rules but does not say "last night: proposed / advised / quiet" per rule.

## Proposed UX

- **Tonight on the farm (pre-night).** In the advance/sleep confirmation: "6 rules enabled - 3 perform work, 2 advise only, 1 checks." Then a compact ordered list, each row with the rule name, its target, and a capability icon plus word. A link opens the rule catalogue. This makes starting the night bounded.
- **Night brief.** A dismissible sheet after the morning tick, with two numbered sections: "Standing rules" (engine execution order) and "Scheduler passes" (engine pass order). Each row carries a sequence number, the rule or pass name, an outcome chip and a one-line result.
- **Outcome chips.** "Proposed order" with a link, "Changed field 4", "Checked - nothing to do", "Advised - not automated", "Couldn't run - reason". Advisory rows are quieter, use the word "suggested", and never show an order id.
- **Capital group.** Capital rules grouped inside the standing section with the same chips and an explicit spend line when cash moved.
- **Rule card.** Name, kind, capability label, target, enabled toggle and "Last night: proposed 1 order / advised / quiet" with the day.
- **Capability legend.** "Performs work - creates or changes", "Advises only - suggests, never runs", "Checks - reads and reports", available from the brief header.
- **Empty states.** "No standing rules. Add one, or let the scheduler passes run the night alone." and "No automation ran last night."

## Data and server needs

- `desks.infrastructure.automation` already carries `rules`, `ruleKinds`, `ruleCount` and `lastNight.executions` (`automation-plan.ts:450-488`); add a capability per rule kind and an explicit execution order.
- `AutomationExecution` already has `ruleId`, `kind`, `applied`, `reason`, `enablingTool`, `activationTargetId` and `fieldId` (`automation.ts:73-81`); add `proposedOrderId`, `changedSections`, `capitalCents` and `advisory`.
- Expose the scheduler pass order from the engine rather than the four-row close summary; the domain order lives in `labor-system.ts:533-575`.
- Add a bounded `nightBrief` projection with `standingRules` and `schedulerPasses` arrays, each entry sequenced and labelled, so the UI never reconstructs the order.
- Keep raw rule kinds and pass names in the details disclosure; the brief shows plain names and plain-language summaries.

## Accessibility

- Capability is text plus icon, never colour alone; advisory entries use wording, not just a lighter tone.
- The brief is an ordered list with headings and is navigable by keyboard; each entry announces its outcome chip and sequence number.
- Sequence numbers are tabular and copyable.
- Reduced motion: entries appear in order without stagger; the night transition is a text change.
- Sound is opt-in: a soft page-turn per brief section and a quiet morning chime.
- Keyboard: the brief is reachable with Tab, entries expand with Enter, and the rule form is completable without a mouse (kind, target, toggle, save).
- At 360 px the timeline is one column - sequence number, chip and result wrap under the rule name - with no horizontal overflow; chips are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows some tasks can be automated and some only suggested.
- **Likely misconception:** "A rule named Auto-repair repaired something." The capability label and the advisory wording correct it.
- **First success:** reading one brief entry that matches the rule card's "last night" line.
- **Teaching order:** rule kind -> capability label -> night brief order -> proposed order -> advisory entry -> scheduler pass.
- **Safe practice:** Practice mode; rules can be disabled and a night can be replayed from a fixed seed.

## Usability risks

- **An advisory rule looks executed** - prevention: distinct wording, styling and no order id; recovery: the entry explains what it suggested and how to bind an asset.
- **The brief order is wrong or unlisted** - prevention: sections and sequence numbers come from the engine's execution order; recovery: the AI cockpit log shows the same order for comparison.
- **A rule kind silently does nothing** - prevention: every kind has a capability label and a last-night outcome; recovery: the brief marks it advisory or unimplemented.
- **Trust risk - capital automation appears to spend but only notices** - prevention: capital entries carry the same capability labels; recovery: the ledger shows no spend when none happened.
- **A rule that did not run reads as a quiet night** - prevention: "Couldn't run - reason" is a distinct chip, never folded into "Checked - nothing to do"; recovery: the rule card keeps the same reason.

## Emotional experience and pacing

- **Before:** quiet preparation - setting the farm up for the night and knowing what is on the table.
- **During:** calm reading of an orderly log, section by section.
- **After:** trust when every line matches what the rules promised; curiosity when an advisory rule points at real work.
- **Peak and ending:** the peak is a rule that did exactly what its label said; the ending is the morning plan. Remove the feeling of magic or of being lied to by automation.

## Juice and feedback moments

- **Night begins** (level 1): the standing rules collapse into the night queue in order; reduced motion: instant collapse; sound: one low note, opt-in.
- **Rule outcome settles** (level 1): the outcome chip stamps onto its brief entry; reduced motion: static chip; sound: none.
- **Morning brief opens** (level 2): the two sections unfold in order and proposed orders glow once; reduced motion: sections already open; sound: a gentle morning chime, opt-in.

## Open questions

- Should the player ever see raw rule kind ids, or only plain names?
- How should an advisory rule be promoted into a real executor - a code change, or a player-authored rule?
- Is the Night brief a morning surface, a journal entry, or both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every registered rule appears in the brief in the engine's execution order.
- [ ] Each entry is labelled performed, proposed, advised or checked - never ambiguous.
- [ ] A notice-only rule is visibly advisory and never shows a created order.
- [ ] Capital rules show real effects or an honest advisory label.
- [ ] Scheduler passes appear after standing rules, in order.
- [ ] No raw rule kind, pass name or JSON appears on a player surface; kinds read in plain words with the engine name in a details disclosure.
- [ ] The pre-night summary is bounded and complete (enabled rules by capability), and the brief repeats it with outcomes.
- [ ] The brief stays on screen until dismissed, with "Plan the morning" as the next step.
- [ ] A test names the advisory distinction: a notice-only rule never renders a created order id or an "executed" chip.

## Core dependencies (out of scope)

- The engine owns rule kinds, executors, the night runner and the pass order; the UI reports outcomes and never claims an effect.
- Capital automation behaviour is engine authority; the brief displays what settled.
- The Night phase boundary belongs to the four-phase clock; the brief is generated from the night run.
