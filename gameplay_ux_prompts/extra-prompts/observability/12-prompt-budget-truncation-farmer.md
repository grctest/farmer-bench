# Prompt-budget-truncation farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md`. Focus: the Delegate-the-Day experience of seeing when the model's prompt window was trimmed, what was cut, and whether the one approaching deadline and its enabling tool survived.

## Player fantasy

You are the farmer who hands the day's plan to an AI advisor. Before you accept its plan, you want to see the world the advisor actually saw: if the prompt was too big and got trimmed, you want a plain list of what was cut - notices, transcript, yesterday - and a guarantee that the one deadline that mattered, and the tool that handles it, were still in front of it. You never want to approve a plan that failed because the advisor was quietly blindfolded.

## Goals

- **Disclose the trim**: the player sees when the model's view exceeded its window and which sections were cut.
- **Protect the critical**: the approaching deadline and its enabling tool survive trimming on a busy late-season day.
- **Report exactly**: the trimmed-sections list matches what was actually removed from the prompt.
- **Flag a degraded window**: a fallback budget that silently shrinks the view is labelled, not hidden.
- **Keep the evidence**: the run's transcript artifact shows what the model received and whether it acted on the deadline.
- **Make approval informed**: the player can approve, edit or reject the plan with the trim disclosure in view.

## Where it appears

- **Guided Farm:** the Delegate-the-Day review sheet, the "What the advisor saw" summary, the trim disclosure list, the pinned deadline card, the available-tools line, and the plan-approval footer.
- **Guided Farm:** a day-recap note when the prompt was trimmed, with a link to the transcript.
- **Manual:** the prompt inspector form - budget source, sections, tool list - for expert inspection of the assembled day prompt.
- **AI cockpit:** the job view shows the discovered budget, the trim steps in order, the final prompt size, and the transcript entries that mention the deadline and its tool.

## Core loop

1. **Notice** the delegate verb and the model's proposed plan.
2. **Open** "What the advisor saw" before approving.
3. **Read** the trim disclosure: which sections were cut and how much.
4. **Confirm** the pinned deadline and its tool are present in the final view.
5. **Choose** approve, edit or reject the plan.
6. **See** the result: the plan runs and the transcript records the decision.
7. **Review** the day recap's trim note if anything was cut.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Delegate the day | Farm desk | Advisor on / off | Requests a plan from the model |
| Open advisor view | Review sheet | - | Shows the assembled prompt summary and trim list |
| Inspect a section | Trim list | Section | Shows what was kept and what was cut |
| Pin check | Review sheet | - | Confirms the deadline and tool are in the final text |
| Approve / edit / reject | Review footer | Plan | Commits, edits or discards the proposed day |
| Open transcript | Day recap | - | The run artifact with the final prompt evidence |

## Screens and panels

- **Advisor view sheet:** budget source ("model-derived", "explicit", or "fallback: 12k"), final size, and the trim list.
- **Trim list:** one row per section - notices, alerts, transcript, postings, events, yesterday - each "kept N of M" or "dropped".
- **Pinned deadline card:** the approaching deadline, its due day and its enabling tool, with a present / missing check against the final prompt text.
- **Tools line:** "Available tools: ..." with the named enabling tool highlighted and the total count.
- **Approval footer:** Approve / Edit / Reject, with the trim disclosure summarized above the buttons.
- **Empty state:** "No delegate plan yet. Ask the advisor for today's plan." with the delegate action.

## Feedback and consequences

- **Before commitment:** the review sheet is the preview - it shows what the advisor saw and what it proposes before anything runs.
- **After commitment:** the plan's work orders appear in the queue, and the transcript records the approval.
- **Trimming:** whenever a section is cut, the day recap carries a note and the sheet's trim list is the source of truth.
- **Degraded budget:** a fallback window is labelled in amber with what it means - "the advisor saw less than usual".
- **Deadline loss:** if the deadline or its tool is missing from the final text, the approve button is blocked with the reason and a "retry with a smaller day" action.
- **Never hide:** a trimmed section, a degraded budget, a missing deadline, or a tool line that dropped the enabling tool.
- **Trust:** the pin check reads the final prompt text, not the untrimmed observation.

## Progression and unlocks

- **New player:** delegate is off; the advisor view is read-only when first shown.
- **First delegation:** the trim list appears only when a trim actually happens.
- **Mid season:** the pin check and the transcript link unlock.
- **Later:** the player can compare busy days and see how often the deadline survived.

## Failure and recovery

- "The advisor's view was trimmed and the deadline is missing." -> approval is blocked, the missing item is named, and the player can retry with a shorter day or handle it manually.
- "The window fell back to 12k." -> the sheet says so and suggests the explicit budget setting.
- "The transcript shows the deadline but the plan ignored it." -> the player can reject the plan and note why.
- "The tool line is capped." -> the count is shown and the named tool's presence is checked separately.
- Every blocked approval keeps the plan visible for editing.

## Workers and automation

The advisor is an automation the player directs: its plan becomes work orders only after approval when the player chooses review mode. Auto-approve is opt-in, labelled, and still records the trim disclosure in the day recap.

## Accessibility and comfort

- The review sheet is keyboard operable; Approve is never focused by default.
- Trim rows use text counts, not color alone.
- Prompt sizes use readable units - "18.4k of 20k characters" - not raw byte counts.
- Reduced motion removes the sheet transition.
- "Prompt window", "trim" and "fallback" are explained in plain words on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows an AI advisor reads a summary of the farm rather than the farm itself.
- **Likely misconception:** "The advisor sees everything I see." The trim list teaches that its view has a budget and can be cut.
- **First success:** finding the pinned deadline and its tool in the advisor's view before approving.
- **Teaching order:** delegate -> advisor view -> trim list -> pinned deadline -> tool line -> transcript.
- **Safe practice:** practice mode; rejecting a plan costs nothing, and the transcript is always readable.

## Usability risks

- **A trimmed view is approved blindly** - prevention: the trim disclosure sits above the approve button; recovery: the day recap links back to the sheet.
- **The deadline is cut from a busy day** - prevention: the pin check blocks approval when it is missing; recovery: retry with a shorter day or handle it manually.
- **A fallback window silently shrinks the view** - prevention: the budget source is labelled; recovery: an explicit budget setting.
- **Trust risk: the summary says "kept" but the final text disagrees** - prevention: the pin check reads the final prompt text; recovery: the transcript is the evidence.

## Emotional experience and pacing

- **Before:** the convenience of delegating mixed with the need to stay responsible.
- **During:** a short, legible audit of a machine's view.
- **After:** confidence when the plan is approved with eyes open; caution when the trim list is long.
- **Peak and ending:** the peak is catching a missing deadline before approving; the ending is the day recap with the plan done and the trim note. Remove the feeling of outsourcing without oversight.

## Juice and feedback moments

- **Trim disclosure appears** (level 1): the trim rows settle with counts; reduced motion: instant; sound: none.
- **Pin check passes** (level 2): the deadline card and tool line align with a check; reduced motion: static check; sound: none.
- **Plan approved** (level 3): the work orders land in the queue and the sheet folds away; reduced motion: instant; sound: quiet chime, opt-in.

## Open questions

- Should the player ever see the full raw prompt, or only the structured summary?
- Is a blocked approval the right response to a missing deadline, or should it ask for confirmation?
- How often will busy late-season days trim at all in a normal student run?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The advisor view names the budget source and flags a degraded fallback.
- [ ] The trim list reports exactly the sections that were cut, with kept and total counts.
- [ ] On a busy late-season day, the one approaching deadline still appears in the final prompt text.
- [ ] The tool named by that deadline still appears in the final available-tools line.
- [ ] Approval is blocked with a plain reason when the deadline or its tool is missing.
- [ ] The run's transcript artifact is inspectable from the day recap.

## Core dependencies (out of scope)

- Prompt-window discovery and the fallback budget are engine-owned.
- The trim-step order, per-section caps and the tool-name cap are engine contract.
- The transcript artifact format is engine/runner output.
- If a deadline is not a protected slice, that is an engine trimming fix; the UI can only disclose and block.
