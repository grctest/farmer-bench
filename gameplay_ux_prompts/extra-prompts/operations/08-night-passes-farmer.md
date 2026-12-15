# Night-passes farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/08-night-passes-farmer.md`. Focus: standing night rules run in a visible order, and the morning brief tells the truth about what each rule actually did.

## Player fantasy

You leave standing orders on the farmhouse table before bed. Overnight the rules run in a fixed order, and in the morning the Night brief reads like a well-kept log: this rule proposed that job, this one changed nothing, this one only has advice to offer. No rule ever pretends to have done work it did not do.

## Goals

- **Know the rules:** the player sees every registered standing rule and what kind it is before night.
- **Complete vocabulary:** every rule kind the engine processes is represented, with an honest capability label.
- **Fixed order:** standing rules run first, then the nightly scheduler passes, in the documented order.
- **Real effects are real:** a rule that performs work shows the resulting work order or state change.
- **Advice is advice:** a rule that only emits a notice says so plainly and never looks like an execution.
- **Capital rules honest:** capital automation shows whether it acted or only advised.
- **Learning:** the student learns the difference between automation, suggestion and a no-op.

## Where it appears

- **Guided Farm:** the Standing Rules panel before night (rule cards with kind and capability), and the Night brief after - an ordered timeline with a "Standing rules" section followed by a "Scheduler passes" section. Proposed orders link from the brief.
- **Manual:** the automation rule form with kind, target and enable toggle - brief.
- **AI cockpit:** the night run log with each rule, its executor, its outcome and the pass order - brief.

## Core loop

1. **Notice** the rule list and each rule's label: "performs work", "advises only" or "checks only".
2. **Choose** to add, edit, disable or reorder nothing - order is fixed - and then let night run.
3. **Confirm** advancing into Night with a summary of enabled rules.
4. **See** the Night brief: each rule in execution order with its outcome, then each scheduler pass.
5. **Plan** the morning from the proposed orders and the rules that did nothing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Add a standing rule | Standing Rules panel | Kind, target | Rule registered and listed before night |
| Edit or disable a rule | Rule card | Toggle or fields | Rule changes for the next night only |
| Start the night | Day Clock / Night desk | - | Night runs; the brief is produced |
| Open the Night brief | Morning receipt | - | Ordered outcomes for rules and passes |
| Open a proposed order | Brief entry | - | The work order the rule created |
| Inspect an advisory rule | Brief entry | - | What it suggested and why nothing ran |

- Adding a rule is a kind picker plus a target picker drawn from the farm's own entities, with the capability ("performs work", "advises only", "checks") shown in the form before it is saved - not only after the first night.
- The night summary repeats the affected counts ("3 perform work, 2 advise only") with the enabled rule names, so starting the night is a bounded, reversible-looking decision.

## Screens and panels

- **Rule card:** name, kind, capability label, target, enabled toggle and "last night: proposed / advised / quiet".
- **Capability legend:** "Performs work - creates or changes", "Advises only - suggests, never runs", "Checks - reads and reports".
- **Night brief:** a vertical timeline; section one lists standing rules in order, section two lists scheduler passes in order; each entry has an outcome chip and a one-line result.
- **Outcome chips:** "Proposed order #123", "Changed field 4", "Checked - nothing to do", "Advised - not automated", "Couldn't run - reason".
- **Capital section:** capital rules grouped with the same honest labels.
- **Empty state:** "No standing rules. Add one, or let the scheduler passes run the night alone."

## Feedback and consequences

- **Before commitment:** the night summary counts enabled rules by capability ("3 perform work, 2 advise only").
- **After commitment:** the brief shows the order and outcome; a proposed order is one click away.
- **Advice is styled differently:** advisory entries are quieter, use "suggested", and never show a work-order id as if it were created.
- **Never hide:** a rule that failed, a kind with no executor, or a pass that did not run - the brief names it and the reason.
- **In-dialog receipt:** the night summary the player confirms is answered by the brief that follows - the same counts, now with each rule's outcome - and the brief stays on screen until dismissed, with "Plan the morning" as the next step.
- **Deal visible before commitment:** before Night, the confirmation lists the rules that will run in order with their capability, so the player knows what can and cannot happen while they sleep.

## Progression and unlocks

- **New player:** one simple rule and the brief's outcome chips.
- **First week:** the capability legend appears after the first advisory rule.
- **Mid game:** capital rules and the scheduler pass section.
- **Later:** tuning a small set of rules across a season becomes a strategy.

## Failure and recovery

- "This rule only advises - it suggested order #12 but did not start it." -> "Create it yourself" opens the proposal.
- "A rule couldn't run: no free slot this phase. It will try again tomorrow." -> the brief keeps the entry.
- "This rule kind isn't automated yet." -> the capability label explains it.
- "The night brief is incomplete for this pass." -> "not available" is shown instead of a guessed outcome.
- Every failure is kept in the brief and the rule card's "last night" line.

## Workers and automation

Night rules act through crew and machines, and the brief attributes each effect ("crew 2 repaired the fence", "tractor 1 moved"). Scheduler passes run after the standing rules, and the brief keeps the two sections visually distinct so the player can tell a rule's work from the scheduler's. A rule that only advises never consumes crew or capital.

## Accessibility and comfort

- Capability is text plus icon, never color alone; advisory entries use wording, not just a lighter tone.
- The brief is an ordered list with headings, navigable by keyboard, with each entry announcing its outcome.
- Order numbers are tabular and copyable.
- Reduced motion: entries appear in order without stagger; the night transition is a text change.
- Sound is opt-in: a soft page-turn per brief section and a quiet morning chime.
- Keyboard: the brief is one ordered list reachable with Tab, each entry expandable with Enter, and the rule form is completable without a mouse (kind, target, toggle, save).
- At 360 px the timeline is a single column - sequence number, outcome chip and result line wrap under the rule name - with no horizontal overflow, and outcome chips meet the 44 px target.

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
- **An unimplemented rule looks disabled without a reason** - prevention: its card carries the capability label and "isn't automated yet" in text; recovery: the brief marks it as advisory or unimplemented.
- **A rule that did not run reads as a quiet night** - prevention: "Couldn't run - reason" is a distinct chip, never folded into "Checked - nothing to do"; recovery: the rule card's "last night" line keeps the same reason.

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
- [ ] No raw rule kind, pass name or JSON appears on a player surface; kinds read in plain words with the engine name only in a details disclosure.
- [ ] The pre-night summary is bounded and complete (enabled rules by capability), and the post-night brief repeats it with outcomes so the player can compare.
- [ ] Every brief entry is a receipt line - performed, proposed with its order link, advised, checked or failed with a reason - and the brief stays until dismissed.
- [ ] A test names the advisory distinction: a rule that only emits a notice never renders a created order id or an "executed" chip.

## Core dependencies (out of scope)

- The engine owns the rule kinds, their executors, the night runner and the pass order; the UI reports outcomes and never claims an effect.
- Capital automation behavior is engine authority; the brief displays what settled.
- The Night phase boundary belongs to the four-phase clock; the brief is generated from the night run.
