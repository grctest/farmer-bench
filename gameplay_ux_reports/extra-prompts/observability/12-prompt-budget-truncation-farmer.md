# Prompt-budget truncation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - an "Advisor view" already discloses the discovered budget, its source, a degraded fallback, the largest prompt and per-turn trim steps with dropped alert, deadline and enabling-tool ids; but it lives in Office › History, has no per-section kept counts, no pin check against the final prompt, no tools line, no approve/edit/reject plan, no receipt and no day-recap note.

## What the prompt asks for

- The player sees when the model's view exceeded its window and which sections were cut.
- The approaching deadline and its enabling tool survive trimming on a busy late-season day.
- The trimmed-sections list matches what was actually removed from the prompt.
- A fallback budget that silently shrinks the view is labelled, not hidden.
- The run's transcript artifact shows what the model received and whether it acted on the deadline.
- The player can approve, edit or reject the plan with the trim disclosure in view.
- An advisor view sheet names the budget source, final size and trim list.
- One trim row per section - notices, alerts, transcript, postings, events, yesterday - each "kept N of M" or "dropped".
- A pinned deadline card with due day and enabling tool, checked present or missing against the final prompt text.
- A tools line with the named enabling tool highlighted and the total count.
- An approval footer summarizing "18.4k of 20k - 2 sections trimmed - deadline protected" above Approve/Edit/Reject.
- A trim note in the day recap linking the transcript, and a receipt after approval that matches the note.
- Approval blocked with a plain reason and "retry with a smaller day" when the deadline or its tool is missing.
- A bounded explicit budget setting, a labelled advisor toggle, and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trim disclosed with sections cut | yes | partial | no | Office › History › "Advisor view" (`office-dialog.tsx:228,280`) renders `PromptBudgetRow` with "Trimmed in order: a → b" (`history-desk.tsx:253-310`, `:277-281`) from `prompt-budget.ts:56-59,95` |
| Per-section kept of total | partial | no | no | Only section names are projected, capped at 16 (`prompt-budget.ts:6,56-59`); no kept/total counts exist on the wire |
| Deadline and enabling tool survive | partial | no | no | Dropped deadline alert ids and dropped critical enabling tools are shown as badges (`history-desk.tsx:293-306`, `protocol.ts:602-610`); there is no check against the final prompt text and no tools line |
| Report exactly | partial | partial | no | The rows are bounded to the last 50 trimmed turns (`prompt-budget.ts:5,183`) and ids to 12 (`:7,60-71`) with no "showing N of M" line in the panel |
| Degraded window labelled | yes | no | no | `budgetSourceLabel` renders "fallback window (12k)" (`history-desk.tsx:243-251`) and a destructive badge reads "Fallback window - the advisor saw less than usual" (`:346-354`); `prompt-budget.ts:170-172` sets `degraded` |
| Budget source and final size | yes | partial | partial | Source, usable chars and context tokens are badges (`history-desk.tsx:335-343`); largest prompt is a sentence (`:357-360`); each row shows `promptChars of maxPromptChars` (`:263-267`); `toolSchemaChars` and `outputReserveChars` are projected (`protocol.ts:595-597`) but never rendered |
| Keep the transcript evidence | partial | no | partial | The transcript route serves `promptBudget` (`runs.ts:791-821`, `protocol.ts:612-637`); `RunDetail` renders entries and provider-turn count (`RunDetail.tsx:628-680`) but not the budget; nothing links it from a day recap |
| Informed approval of the plan | no | no | no | No Delegate-the-Day plan, advisor toggle, or approve/edit/reject surface exists in the dashboard |
| Blocked approval on missing deadline | no | no | no | No approval flow exists to block |
| Explicit budget setting | no | no | no | No budget control exists in Settings or the session view (`protocol.ts:1001-1035` carries no budget) |
| Read-only first, progressive unlock | no | no | no | The Advisor view tab is fully available from the first open; no read-only stage |
| Compare busy days over a season | no | no | no | The panel shows one session's turns only |
| Empty state | yes | n/a | no | `history-desk.tsx:322-329` reads "No provider turns recorded yet, so there is no advisor view to review." |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/history-desk.tsx:312-380` is the only advisor surface, and it sits three clicks deep (Office → History → Advisor view); there is no review sheet tied to a plan, and no plan approval exists anywhere.
- `src/_elysia/app/src/prompt-budget.ts:39-109` drops every field it does not project; per-section kept counts, the final prompt size against the budget, the tools list and a deadline-presence result are simply absent from the wire.
- `src/_elysia/app/src/protocol.ts:602-610` carries only dropped ids for alerts, deadlines and enabling tools; a deadline that survived is indistinguishable from one that was never at risk.
- `src/_astro/src/components/game/history-desk.tsx:263-267` renders the per-turn size, but `toolSchemaChars` and `outputReserveChars` (`protocol.ts:595-597`) have no row, so the "why is my budget smaller than my window" question is half-answered.
- `src/_elysia/app/src/prompt-budget.ts:183` slices the last 50 trimmed turns silently; `PromptBudgetPanel` never says older trims are hidden.
- `src/_astro/src/components/game/history-desk.tsx` shows no digest or copy for a turn, no final prompt text, and no link to the transcript entry that records the model's decision.
- `src/_astro/src/islands/RunDetail.tsx:628-680` shows transcript entries and the provider-turn count but ignores `transcript.promptBudget` even though the protocol carries it.
- The day recap (`day-recap-dialog.tsx:248-338`) has no trim note and no link to the advisor view, so a trimmed day is invisible at the moment the player reads what happened.
- No settings control lets the player set an explicit budget; `prompt-budget.ts` can only report `explicit` if the engine was configured elsewhere.
- The degraded state uses a destructive badge rather than an amber warning, but the copy is specific; the missing piece is the suggested remedy ("set an explicit budget").

## Proposed UX

- **Advisor view chip in the HUD (Guided Farm):** a one-line summary next to the deadline badge - "Advisor view: 18.4k of 20k - 2 sections trimmed - deadline protected" - with a receipt icon. It is hidden when no turn was trimmed, so a normal day stays quiet.
- **Advisor view sheet:** opens from the chip (and from the day recap note). Header: budget source ("model-derived", "explicit", "fallback: 12k"), final size, and the degraded line in amber - "The advisor saw less than usual - set an explicit budget".
- **Trim list:** one row per section - Notices, Alerts, Transcript, Postings, Events, Yesterday - each "kept N of M" or "Dropped", with a disclosure that shows what was kept. Counts come from the engine; nothing is recomputed in the client.
- **Pinned deadline card:** the nearest deadline, its due day and its enabling tool, with "Present in the advisor's view" or "Missing" read from the final prompt text, not the untrimmed observation.
- **Tools line:** "Available tools: 34 - includes Pay lease" with the enabling tool highlighted.
- **Approval footer (when a delegate plan exists):** the deal line above the buttons - "18.4k of 20k - 2 sections trimmed - deadline protected" - and Approve / Edit / Reject. Approve is disabled with a plain reason and a "Retry with a smaller day" action when the deadline or its tool is missing. Approve is never focused by default.
- **Receipt:** approving shows the trim summary, the deadline and tool check, and the work orders created; the day recap's trim note links to the same receipt.
- **Day recap note:** "The advisor's view was trimmed on day 87 (2 sections). Deadline protected. Open the advisor view."
- **Advisor toggle:** a labelled switch with its consequence ("Advisor plans your day; you approve it"), not an icon.
- **Explicit budget:** a bounded whole number in characters in Settings, with the fallback value shown beside it.
- **Manual:** a prompt inspector form - budget source, sections, tools, per-turn size - for an expert read of the assembled prompt.
- **AI cockpit:** the job view shows the discovered budget, the trim steps in order, the final size, and transcript entries that mention the deadline and its tool.
- **Empty state:** "No delegate plan yet. Ask the advisor for today's plan." with the delegate action.
- **Progression:** delegate off for a new player; the advisor view is read-only when first shown; the trim list appears only when a trim happens; the pin check and transcript link unlock mid-season.

## Data and server needs

- Extend `PromptBudgetTurnView` (`protocol.ts:583-610`) with per-section `{ section, kept, total }`, the final prompt size against `budgetChars`, `availableTools` and `enablingToolsPresent`, and a `deadlineCheck: { id, dueDay, tool, present }` read from the final text.
- Add the explicit budget to session configuration and `SessionView` (`protocol.ts:1001-1035`), and a route to set it.
- Expose an approval action for a delegate plan (approve, edit, reject) with the trim disclosure attached to the receipt; no such plan flow exists today.
- Publish a transcript entry id (or deep link) per advisor turn so the sheet can open the evidence.
- Keep the bounded caps but state them in the payload ("showing last 50 of 140 trimmed turns") instead of slicing silently (`prompt-budget.ts:183`).
- `redactSeeds` stays unchanged; prompt sizes, section names and tool names are not seed-bearing.

## Accessibility

- The sheet is keyboard operable; Approve is never focused by default; Escape closes and returns focus to the chip.
- Trim rows use text counts, not colour alone; "kept 3 of 4" is written out.
- Prompt sizes use readable units - "18.4k of 20k characters" - with the exact number available on expand (`formatChars`, `history-desk.tsx:238-241`).
- Reduced motion removes the sheet transition; `fb-rise` is suppressed by `global.css:263-269`.
- "Prompt window", "trim" and "fallback" are explained in plain words on first use.
- At 360 px the sheet is a single column, the trim list scrolls inside itself, the approval footer is sticky, there is no horizontal overflow, and footer buttons keep 44 px targets.
- Axe is clean with the sheet open; the pin check's accessible name reads "Deadline present: lease rent, day 140, tool Pay lease" and matches the visible card.

## Player mental model and learnability

- **Prerequisites:** the student knows an AI advisor reads a summary of the farm rather than the farm itself.
- **Likely misconception:** "The advisor sees everything I see." The trim list teaches that its view has a budget and can be cut.
- **First success:** finding the pinned deadline and its tool in the advisor's view before approving.
- **Teaching order:** delegate → advisor view → trim list → pinned deadline → tools line → transcript.
- **Safe practice:** Practice mode; rejecting a plan costs nothing and the transcript stays readable.

## Usability risks

- **A trimmed view is approved blindly** - prevention: the summary sits above Approve and the sheet opens from it; recovery: the day recap links back to the sheet.
- **The deadline is cut from a busy day** - prevention: the pin check blocks approval when it is missing; recovery: retry with a shorter day or handle it manually.
- **A fallback window silently shrinks the view** - prevention: the budget source is labelled and amber; recovery: an explicit budget setting.
- **Trust risk - the summary says "kept" but the final text disagrees** - prevention: the pin check reads the final prompt text; recovery: the transcript is the evidence and both are kept.
- **A blocked approval has no way forward** - prevention: the blocked state names the missing item and shows "Retry with a smaller day" beside it; recovery: the plan stays editable and the manual path is offered.
- **The section list is silently capped** - prevention: "showing last N of M" on the list; recovery: the transcript keeps the older turns.

## Emotional experience and pacing

- **Before:** the convenience of delegating mixed with the need to stay responsible.
- **During:** a short, legible audit of a machine's view.
- **After:** confidence when the plan is approved with eyes open; caution when the trim list is long.
- **Peak and ending:** the peak is catching a missing deadline before approving; the ending is the day recap with the plan done and the trim note. Remove the feeling of outsourcing without oversight.

## Juice and feedback moments

- **Trim disclosure appears** (level 1): the trim rows settle with counts; reduced motion: instant; sound: none.
- **Pin check passes** (level 2): the deadline card and tools line align with a check; reduced motion: static check; sound: none.
- **Plan approved** (level 3): the work orders land in the queue and the sheet folds away; reduced motion: instant; sound: a quiet chime, opt-in.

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
- [ ] The footer summarizes final size, trimmed sections and the deadline check directly above the approve button.
- [ ] Approving produces a receipt that matches the day recap's trim note, including the pinned deadline and its tool.
- [ ] A blocked approval keeps the plan visible and offers a retry-with-smaller-day action.
- [ ] At 360 px the sheet has no horizontal overflow, the trim list scrolls within itself, and footer buttons keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the sheet open; the pin check's name matches the visible deadline card.

## Core dependencies (out of scope)

- Prompt-window discovery and the fallback budget are engine-owned.
- The trim-step order, per-section caps and the tool-name cap are engine contract.
- The transcript artifact format is engine/runner output.
- If a deadline is not a protected slice, that is an engine trimming fix; the UI can only disclose and block.
- Deadline presence in the final prompt text must be computed where the prompt is assembled, not inferred in the client.
