# Night passes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/08-night-passes-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard now has an honest automation vocabulary: `automationLogEntries` classifies engine notices as delivered / no-op / no power / notice with plain outcome labels (`src/_astro/src/game/automation-plan.ts:322-421`), `ruleCatalogue` joins engine-published rule kinds to standing rules and gives each a capability paragraph that says when it only notifies (`automation-plan.ts:673-733`), and the Equipment desk renders a "Nightly farm log" with an enabling-tool fix button (`src/_astro/src/components/game/equipment-desk.tsx:2585-2647`). However, there is no ordered "Standing rules then scheduler passes" brief: the Day recap shows a fixed four-row Night close (`day-recap-dialog.tsx:26-71`, `:176-179`) and a separate "Last night automation" block (`:92-140`). Raw engine codes and tool names are printed on the player surface; the capability labels "performs work / advises only / checks" do not exist as a triad.

## What the prompt asks for

- Show every registered standing rule and its kind before night, with an honest capability label.
- Represent every rule kind the engine processes, never a client-side guess.
- Run standing rules first, then scheduler passes, in the documented order.
- Show real effects as work orders or state changes; show advice as advice, never as execution.
- Capital automation reports whether it acted or only advised.
- A Night brief as an ordered timeline with two sections and outcome chips.
- A rule card with kind, capability, target, enabled toggle and "last night" line.
- A pre-night confirmation that counts enabled rules by capability.
- Advisory entries that never show a created work-order id or an "executed" chip.
- A rule that failed, a kind with no executor, and a pass that did not run are all named with a reason.
- No raw rule kind, pass name or JSON on a player surface; ids live in a details disclosure.
- Keyboard-navigable ordered list, copyable numbers, 44 px chips and no horizontal overflow at 360 px.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing-rule list with kind | partial | partial | no | `ruleCatalogue`, `automation-plan.ts:673-686`; Equipment desk `:2454-2584` |
| Capability label per rule | partial | partial | no | `ruleSummary` paragraphs, `automation-plan.ts:708-733`; no performs/advises/checks triad |
| Engine-owned rule kinds | yes | yes | no | `ruleKinds` from observation, `automation-plan.ts:644-648` |
| Rule enabled toggle / edit | partial | partial | no | `set_automation` opens generic form, `equipment-desk.tsx:2489-2563` |
| "Last night" line on rule/asset | partial | partial | no | "ran / did not run · reason", `equipment-desk.tsx:2404-2409` |
| Outcome classes delivered / no-op / power / notice | yes | yes | no | `automation-plan.ts:322-374`, `equipment-desk.tsx:2609-2623` |
| Nightly log with enabling fix | yes | yes | no | `equipment-desk.tsx:2585-2647` |
| Night brief as ordered two-section timeline | no | no | no | `day-recap-dialog.tsx:26-71`, fixed four-row close `:176-179` |
| Scheduler passes shown in order | no | no | no | No pass list in `nightCloseRows`, `day-recap-dialog.tsx:34-70` |
| Proposed work orders linked from brief | partial | partial | no | Completed/failed lists, `day-recap-dialog.tsx:184-206`; no "proposed" class |
| Advisory entries keep no created order | partial | partial | no | "did not run" text, `day-recap-dialog.tsx:118-129`; `ruleSummary` notice-only, `automation-plan.ts:715-716` |
| Capital rules with honest labels | partial | partial | no | Power/generator notices classified as `power` or `notice`, `automation-plan.ts:347-367` |
| Pre-night confirmation with counts by capability | no | no | no | No such summary; day advance is a plain control |
| Cancelled work orders in the Night brief | no | no | no | `NightCloseView.cancelledWorkOrders` exists (`protocol.ts:4304-4309`) but is never rendered |

## Gaps

- **No two-section Night brief.** `nightCloseRows` (`day-recap-dialog.tsx:26-71`) returns delegation review, worker performance, finance close and payroll - a fixed close order, not standing rules then scheduler passes. The dialog explicitly says "it cannot be reordered from the UI" (`:176-179`).
- **No pre-night confirmation.** Nothing counts enabled rules by capability before a night is started; the cue to "call get_action_capacity" and the day clock are separate surfaces.
- **Capability is prose, not a label.** `RULE_SUMMARIES` (`automation-plan.ts:708-721`) is honest - security is "notice-only", milking "creates no milk by itself" - but there is no "performs work / advises only / checks" chip to scan, and an unknown kind says "No plain-language summary is published" (`:727-733`), not a capability class.
- **Raw codes on the player surface.** The nightly log prints `entry.code` in monospace (`equipment-desk.tsx:2621-2623`) and the Day recap prints `<code>{row.tool}</code>` (`day-recap-dialog.tsx:168-172`). Both violate the no-raw-tool-name criterion.
- **Notices and rule outcomes are mixed.** `AUTOMATION_NOTICE_CODE` includes `POWER_UNAVAILABLE`, `GRID_` and `GENERATOR_` alongside `AUTOMATION_*` (`automation-plan.ts:366-367`); a power event can be labelled `notice` and sit next to a rule execution with no visual separation.
- **No "proposed" class.** Outcome chips can say "Delivered", "No-op", "No power", "Notice" (`automation-plan.ts:369-374`) but never "Proposed order #123". Completed and failed orders appear in the recap (`day-recap-dialog.tsx:184-206`) without an "advised" counterpart.
- **Cancelled orders are published but not shown.** `NightCloseView.cancelledWorkOrders` (`protocol.ts:4304-4309`) is served to the dashboard; `NightCloseSection` renders completed, failed, paused, due and harvested only (`day-recap-dialog.tsx:181-244`). A cancelled night order is invisible in the brief.
- **No reported-rule failure state.** "No-op" and "No power" cover some failures, but a kind with no executor or a pass that did not run has no distinct chip; `AUTOMATION_NOTICE_CODE` cannot tell "couldn't run" from "nothing to do".

## Proposed UX

- **Standing Rules panel before night.** Reuse the Equipment desk's rule catalogue (`equipment-desk.tsx:2454-2584`) but add a capability chip to each row: "Performs work", "Advises only", "Checks only". Source the chip from engine-published capability, not a client list; where absent, show "Capability not published" rather than a guess. Keep the existing `ruleSummary` paragraph as the explanation.
- **Pre-night confirmation.** Before advancing the day, show a bounded summary: "3 rules perform work, 2 advise only, 1 checks only", with enabled rule names in plain words. This is the deal the brief will answer. The action dialog's preview stage (`action-dialog.tsx:506-560`) is the reuse point.
- **Night brief as an ordered timeline.** In `DayRecapDialog`, add two `<ol>` sections - "Standing rules" and "Scheduler passes" - with sequence numbers from the engine's execution order. Keep the existing finance close rows (`day-recap-dialog.tsx:142-247`) as the second section's content rather than inventing pass names. Each entry gets an outcome chip and one line.
- **Outcome chip taxonomy.** Extend `AutomationLogOutcome` with `proposed`, `advised`, `checked` and `couldn't-run`, each with a plain label and a reason line. "Advised" entries never show a created-order id and use quieter styling plus the word "suggested". Reuse `OutcomeBanner` from the action dialog for consistent semantics.
- **Capital section.** Group power/generator notices separately with the same capability labels and the honest line "No spend settled" when the event was only a notice. Link to the Power panel (`power-panel.tsx:130-286`) for the utility state.
- **Cancelled orders.** Render `nightClose.cancelledWorkOrders` (`protocol.ts:4304-4309`) with the same attention as failed ones, attributed to the pass. This closes the current silent gap.
- **Rule card with last night.** Keep the asset card's "ran / did not run · reason" (`equipment-desk.tsx:2404-2409`) and add it to each rule row; a failed rule's chip is "Couldn't run - reason", never folded into "Checked - nothing to do".
- **Mode variants.** Manual keeps the automation rule form; the AI cockpit shows rule, executor, outcome and pass order side by side with the call log. No new desk.

## Data and server needs

- Publish a capability class per rule kind (`performs-work | advises | checks | not-automated`) on `AutomationStatusSlice` (`automation-plan.ts:474-491`), sourced from the engine's executor registry. Today `ruleKinds` is a bare string list (`:644-648`).
- Publish the night pass order as a bounded list of pass names and outcomes, distinct from standing-rule outcomes, so the brief's two sections come from the wire rather than client assumptions.
- Publish proposed work-order ids from advisory rules as `advised` entries with no settlement effect; keep them out of `completedWorkOrders`.
- Surface `NightCloseView.cancelledWorkOrders` (`protocol.ts:4304-4309`) in the `NightCloseSection` renderer - this is a frontend change that needs no new engine data.
- Redaction: keep raw rule kind codes, engine notice codes and tool names off the player card; show plain names with the engine code only in a details disclosure. The current `entry.code` and `row.tool` renderings must be wrapped this way.

## Accessibility

- Capability and outcome are text plus icon, never colour alone; advisory entries use wording ("suggested", "did not run") not just a lighter tone.
- The brief is an ordered list with headings; each entry is expandable with Enter and announces its outcome. Order numbers are tabular and copyable.
- Reduced motion: entries appear in order without stagger; the night transition is a text change. Sound is opt-in: a soft page-turn per section and a quiet morning chime.
- Keyboard: the rule form is completable without a mouse (kind, target, toggle, save), and the brief is one ordered list reachable with Tab.
- At 360 px the timeline is a single column with sequence, chip and result wrapping under the rule name; chips are 44 px targets and there is no horizontal overflow. Axe must be clean with the brief open.

## Player mental model and learnability

- **Prerequisites:** the student knows some tasks can be automated and some only suggested.
- **Likely misconception:** "A rule named Auto-repair repaired something." The capability chip, the advisory wording and the "no-op / no power" labels correct it; `ruleSummary` already does some of this work (`automation-plan.ts:708-721`).
- **First success:** reading one brief entry that matches the rule card's "last night" line. This is achievable today via `equipment-desk.tsx:2404-2409` and `day-recap-dialog.tsx:118-129`.
- **Teaching order:** rule kind -> capability chip -> night brief order -> proposed order -> advisory entry -> scheduler pass.
- **Safe practice:** Practice mode; rules can be disabled and a night can be replayed from a fixed seed.

## Usability risks

- **An advisory rule looks executed** - prevention: distinct wording, styling and no order id; recovery: the entry explains what it suggested. Today "Notice" is too vague to guarantee this.
- **The brief order is wrong or unlisted** - prevention: sections and sequence come from the engine's execution order; recovery: the AI cockpit log shows the same order.
- **A rule kind silently does nothing** - prevention: every kind has a capability class and a "last night" outcome; recovery: the brief marks it advisory or unimplemented.
- **Trust risk - capital automation appears to spend but only notices** - prevention: capital entries carry capability labels and "no spend settled"; recovery: the ledger shows no spend when none happened.
- **An unimplemented rule looks disabled without a reason** - prevention: its card carries "isn't automated yet" in text; recovery: the brief marks it advisory or unimplemented.
- **A rule that did not run reads as a quiet night** - prevention: "Couldn't run - reason" is a distinct chip; recovery: the rule card's last-night line keeps the same reason.

## Emotional experience and pacing

- **Before:** quiet preparation - setting the farm up for the night.
- **During:** calm reading of an orderly log; the current fixed four-row close is legible but does not read like a full night.
- **After:** trust when every line matches what the rules promised; curiosity when an advisory rule points at real work.
- **Peak and ending:** the peak is a rule that did exactly what its label said; the ending is the morning plan. Remove the feeling of magic or of being lied to by automation.
- Raw codes in the log undercut the intended "well-kept log" feeling; they are the highest-value removal.

## Juice and feedback moments

- **Night begins** (level 1): the standing rules collapse into the night queue; reduced motion: instant collapse; sound: one low note, opt-in.
- **Rule outcome settles** (level 1): the outcome chip stamps onto the brief entry; reduced motion: static chip; sound: none.
- **Morning brief opens** (level 2): the two sections unfold in order and proposed orders glow once; reduced motion: sections already open; sound: a gentle morning chime, opt-in.
- Evidence and AI cockpit views stay level 0-1; no celebration for a no-op or advisory entry.

## Open questions

- Should students ever see raw rule kind ids, or only plain names with the engine name in a disclosure?
- How should an advisory rule be promoted into a real executor - a code change or a player-authored rule?
- Is the Night brief a morning surface, a journal entry, or both? The current close is only in the Day recap dialog.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every registered rule appears in the brief in the engine's execution order.
- [ ] Each entry is labelled performed, proposed, advised, checked or couldn't-run - never ambiguous.
- [ ] A rule that only emits a notice is visibly advisory and never shows a created order id.
- [ ] Capital rules show real effects or an honest advisory/no-spend label.
- [ ] Scheduler passes appear after standing rules, in order.
- [ ] No raw rule kind, notice code, pass name, tool name or JSON appears on a player surface.
- [ ] The pre-night summary is bounded and complete (enabled rules by capability) and the brief repeats it with outcomes.
- [ ] Cancelled work orders published in `NightCloseView` are shown in the brief.
- [ ] A test names the advisory distinction: a notice-only rule never renders a created order id or an "executed" chip.
- [ ] At 360 px the timeline has no horizontal overflow and chips meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns rule kinds, their executors, the night runner and the pass order; the UI reports outcomes and never claims an effect.
- Capital automation behaviour is engine authority; the brief displays what settled.
- The Night phase boundary belongs to the four-phase clock; the brief is generated from the night run.
- Capability classes and pass order are not currently projected (`automation-plan.ts:474-491`, `protocol.ts:4278-4328`); publishing them is a server/engine seam, not a client invention.
