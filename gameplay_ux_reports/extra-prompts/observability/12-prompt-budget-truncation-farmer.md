# Prompt-budget truncation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and stronger than the prior audit in one specific way: the advisor-view panel is now explicitly documented as a "Delegate-the-Day budget review" in `src/_astro/src/components/game/history-desk.tsx:425-505`, showing budget source, degraded fallback, per-turn size and trim steps in order with dropped alert, deadline and enabling-tool ids. The server projection `promptBudgetView` (`src/_elysia/app/src/prompt-budget.ts:158-187`) and its typed wire shape (`src/_elysia/app/src/protocol.ts:617-669`) are real and bounded. But the panel still lives three clicks deep in Office → History (`office-dialog.tsx:240,292`), has no per-section kept/total counts, no pin check against the final prompt, no tools line, no approve/edit/reject plan, no receipt and no day-recap note. The transcript route serves `promptBudget` (`src/_elysia/app/src/routes/runs.ts:840-847`) yet `RunDetail.tsx:746-784` renders only entries and a provider-turn count. This is a cockpit/evidence feature: disclosure belongs at juice 0-1, not in Guided Farm celebration.

## What the prompt asks for

- The player sees when the model's view exceeded its window and which sections were cut.
- The approaching deadline and its enabling tool survive trimming on a busy late-season day.
- The trimmed-sections list matches what was actually removed from the prompt.
- A fallback budget that silently shrinks the view is labelled, not hidden.
- The run's transcript artifact shows what the model received and whether it acted on the deadline.
- The player can approve, edit or reject the plan with the trim disclosure in view.
- An advisor view names budget source, final size and a trim list with "kept N of M" per section.
- A pinned deadline card is checked present or missing against the final prompt text, with a tools line.
- An approval footer summarises final size, trimmed sections and the deadline check above Approve.
- Approval is blocked with a plain reason and a retry-with-smaller-day action when the deadline or its tool is missing.
- A trim note in the day recap links to the transcript, and approving produces a matching receipt.
- A labelled advisor toggle, a bounded explicit budget setting and an empty state exist.

## Current UX support

Legend: **yes** = a working player-facing surface exists; **partial** = raw data or a generic form exists but not the described experience; **no** = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trim disclosed with sections cut | no | partial | partial | `PromptBudgetRow` renders "Trimmed in order: a → b" (`src/_astro/src/components/game/history-desk.tsx:386-390`) from `trimmedSections` (`src/_elysia/app/src/prompt-budget.ts:58-61`) |
| Per-section kept of total | no | no | no | Wire carries section names only, capped at 16 (`src/_elysia/app/src/prompt-budget.ts:8,58-61`); no kept/total counts exist |
| Deadline and enabling tool survive | no | no | partial | Dropped deadline alerts and enabling tools shown as badges (`src/_astro/src/components/game/history-desk.tsx:410-419`); no present/missing check against final text |
| Report exactly | no | partial | partial | Rows bounded to last 50 trimmed turns (`src/_elysia/app/src/prompt-budget.ts:7,185`) with no "showing N of M" line in the panel (`history-desk.tsx:429-505`) |
| Degraded window labelled | no | no | partial | `budgetSourceLabel` reads "fallback window (12k)" (`src/_astro/src/components/game/history-desk.tsx:357-365`) and the badge reads "Fallback window — the advisor saw less than usual" (`:461-465`); `degraded` set at `prompt-budget.ts:172-174` |
| Budget source and final size | no | partial | partial | Source, usable chars and context tokens are badges (`history-desk.tsx:449-460`); largest prompt sentence at `:467-470`; `toolSchemaChars`/`outputReserveChars` projected (`prompt-budget.ts:76-77`) but never rendered |
| Keep transcript evidence | no | no | partial | Route serves `promptBudget` (`src/_elysia/app/src/routes/runs.ts:840-847`); `RunDetail.tsx:746-784` shows entries and turn count but not the budget |
| Informed approval of a plan | no | no | no | No Delegate-the-Day plan, advisor toggle or approve/edit/reject surface exists |
| Blocked approval on missing deadline | no | no | no | No approval flow exists to block |
| Explicit budget setting | no | no | no | No budget control in Settings; config reports observability only (`src/_astro/src/islands/SettingsScreen.tsx:129-132`) |
| Read-only first, progressive unlock | no | no | no | The advisor tab is fully available on first open (`src/_astro/src/components/game/office-dialog.tsx:240,292`) |
| Compare busy days across a season | no | no | no | The panel shows one session's trimmed turns only (`history-desk.tsx:476-494`) |
| Empty state | n/a | n/a | yes | "No provider turns recorded yet, so there is no advisor view to review." (`src/_astro/src/components/game/history-desk.tsx:434-444`) |

## Gaps

- `src/_astro/src/components/game/history-desk.tsx:429-505` is the only advisor surface, reached through Office → History (`src/_astro/src/components/game/office-dialog.tsx:240,292`); there is no review sheet tied to a plan and no approval anywhere in the dashboard.
- `src/_elysia/app/src/prompt-budget.ts:40-111` drops every field it does not project: per-section kept counts, final size against budget, available-tool list and a deadline-presence result are absent from the wire.
- `src/_elysia/app/src/protocol.ts:638-640` carries only dropped ids for deadlines and enabling tools; a deadline that survived is indistinguishable from one that was never at risk.
- `src/_astro/src/components/game/history-desk.tsx:451-455` renders `budgetChars` but `toolSchemaChars` and `outputReserveChars` (`src/_elysia/app/src/prompt-budget.ts:76-77`) have no row, leaving "why is my window smaller than my context" half-answered.
- `src/_elysia/app/src/prompt-budget.ts:185` silently slices the last 50 trimmed turns; `PromptBudgetPanel` never says older trims are hidden.
- `src/_astro/src/islands/RunDetail.tsx:746-784` shows transcript entries and the provider-turn count but ignores `transcript.promptBudget` even though the route publishes it (`src/_elysia/app/src/routes/runs.ts:840-847`).
- `src/_astro/src/components/game/day-recap-dialog.tsx:268-310` has no trim note and no link to the advisor view, so a trimmed day is invisible at the moment the player reads what happened.
- The degraded state uses a destructive badge (`history-desk.tsx:461-465`) rather than an amber warning, and offers no remedy such as setting an explicit budget.
- `src/_elysia/app/src/prompt-budget.ts:158-186` computes `largestPromptChars` and `trimmedTurns` but no single "final prompt size vs budget" field for the footer deal line the prompt asks for.

## Proposed UX

Make the existing review panel the evidence annex, and add a Guided Farm review sheet that opens from a quiet chip — no new desk. Reuse the farm desk, plan queue, action dialog, `PromptBudgetPanel`, `decision-trace.ts`, the inbox and the day recap.

- **Advisor-view chip (Guided Farm HUD):** a one-line summary next to the deadline badge — "Advisor view: 18.4k of 20k · 2 sections trimmed · deadline protected" — with a receipt icon. Hidden when no turn was trimmed, so a normal day stays quiet. At level 0-1, it appears without motion or sound.
- **Advisor view sheet:** opens from the chip and from the day-recap note. Header: budget source ("model-derived", "explicit", "fallback: 12k"), final size, and an amber line "The advisor saw less than usual — set an explicit budget" when degraded.
- **Trim list:** one row per section — Notices, Alerts, Transcript, Postings, Events, Yesterday — each "kept N of M" or "Dropped", with a disclosure showing what was kept. Counts come from the engine projection; nothing is recomputed in the client. Use the existing "Trimmed in order" line (`history-desk.tsx:386-390`) as the order cue.
- **Pinned deadline card:** the nearest deadline, its due day and enabling tool, with "Present in the advisor's view" or "Missing" read from the final prompt text, not the untrimmed observation.
- **Tools line:** "Available tools: 34 — includes Pay lease" with the enabling tool highlighted. A capped tool list shows its count and checks the named tool separately.
- **Approval footer (when a delegate plan exists):** the deal line above the buttons — "18.4k of 20k · 2 sections trimmed · deadline protected" — then Approve / Edit / Reject. Approve is disabled with the plain reason "deadline Pay lease is missing from the advisor's view" and a "Retry with a smaller day" action. Approve is never focused by default. "Edit" opens a bounded plan editor that cannot submit an empty plan.
- **Receipt:** approving shows the trim summary, the deadline and tool check, and the work orders created in the plan queue; the day recap's trim note links to the same receipt.
- **Day-recap note:** "The advisor's view was trimmed on day 87 (2 sections). Deadline protected. Open the advisor view."
- **Advisor toggle:** a labelled switch with its consequence — "Advisor plans your day; you approve it" — not an icon.
- **Explicit budget:** a bounded whole number in characters in Settings, with the fallback value shown beside it.
- **Manual:** a prompt inspector form — budget source, sections, tools and per-turn size — for an expert read of the assembled prompt.
- **AI cockpit:** the job view shows the discovered budget, trim steps in order, final size and transcript entries mentioning the deadline and its tool, grouped with `decision-trace.ts` at level 0.

## Data and server needs

- Extend `PromptBudgetTurnView` (`src/_elysia/app/src/protocol.ts:617-643`) with per-section `{ section, kept, total }`, a final-size-against-budget pair, `availableTools` and `enablingToolsPresent`, and a `deadlineCheck: { label, dueDay, tool, present }` read from the final assembled text.
- Add the explicit budget to session configuration and `SessionView` (`src/_elysia/app/src/protocol.ts:1072-1106`) and a route to set it; today config reports observability only (`src/_astro/src/islands/SettingsScreen.tsx:129-132`).
- Expose an approval action for a delegate plan (approve, edit, reject) with the trim disclosure attached to the receipt; no such flow exists today.
- Publish a transcript-entry deep link per advisor turn so the sheet can open the evidence in `RunDetail`.
- State the bounded caps in the payload — "showing last 50 of 140 trimmed turns" — instead of slicing silently (`src/_elysia/app/src/prompt-budget.ts:7,185`).
- Project `toolSchemaChars` and `outputReserveChars` into the panel so the smaller prompt-only window is explained (`src/_elysia/app/src/prompt-budget.ts:76-77`).
- Redaction: prompt sizes, section names and tool names are not seed-bearing and are safe to publish; `redact.ts:40` already treats related settings as non-secret config. Seed values remain digest-only.

## Accessibility

- The sheet is keyboard operable; Approve is never focused by default; Escape closes it and returns focus to the chip.
- Trim rows use text counts, not colour alone: "kept 3 of 4" is written out.
- Prompt sizes use readable units — "18.4k of 20k characters" — with the exact number available on expand; `formatChars` at `src/_astro/src/components/game/history-desk.tsx:351-354` is the existing pattern.
- Reduced motion removes the sheet transition; `fb-rise` is suppressed under `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-217`) and by the manual setting (`:263`).
- "Prompt window", "trim" and "fallback" are explained in plain words on first use.
- At 360 px the sheet is a single column, the trim list scrolls inside itself, the approval footer is sticky, there is no horizontal overflow, and footer buttons keep 44 px targets.
- Axe reports no serious or critical violations with the sheet open; the pin check's accessible name reads "Deadline present: lease rent, day 140, tool Pay lease" and matches the visible card.

## Player mental model and learnability

- **Prerequisites:** the student knows an AI advisor reads a summary of the farm rather than the farm itself.
- **Likely misconception:** "the advisor sees everything I see." The trim list teaches that its view has a budget and can be cut.
- **First success:** finding the pinned deadline and its tool in the advisor's view before approving.
- **Teaching order:** delegate → advisor view → trim list → pinned deadline → tools line → transcript. The cockpit annex is read-only throughout.
- **Safe practice:** practice mode; rejecting a plan costs nothing and the transcript stays readable.

## Usability risks

- **A trimmed view is approved blindly** — prevention: the trim disclosure sits directly above Approve; recovery: the day recap links back to the sheet.
- **The deadline is cut from a busy day** — prevention: the pin check blocks approval when it is missing; recovery: retry with a shorter day or handle it manually.
- **A fallback window silently shrinks the view** — prevention: the budget source is labelled and amber with a remedy; recovery: an explicit budget setting.
- **Trust risk: the summary says "kept" but the final text disagrees** — prevention: the pin check reads the final prompt text; recovery: the transcript is the evidence and both remain inspectable.
- **Disabled-option risk: Approve is disabled with no visible way forward** — prevention: the blocked state names the missing item and shows "Retry with a smaller day" beside it; recovery: the plan stays editable and the manual path is offered.
- **The section list is silently capped** — prevention: "showing last N of M" on the list; recovery: the transcript keeps the older turns.

## Emotional experience and pacing

- **Before:** the convenience of delegating mixed with the need to stay responsible.
- **During:** a short, legible audit of a machine's view on a calm decision surface.
- **After:** confidence when the plan is approved with eyes open; caution when the trim list is long.
- **Peak and ending:** the peak is catching a missing deadline before approving; the ending is the day recap with the plan done and the trim note. Remove the feeling of outsourcing without oversight.

## Juice and feedback moments

This is a cockpit/evidence feature; keep to level 0-1 per `src/_astro/src/game/juice.ts:11-16`.

- **Trim disclosure appears** (level 1 in the review sheet, 0 in the transcript annex): trim rows settle with counts; reduced motion: instant; sound: none.
- **Pin check passes** (level 1): the deadline card and tools line align with a static check; reduced motion: same static check; sound: none.
- **Plan approved** (level 1; a quiet confirmation only, never a ceremony): work orders land in the queue and the sheet folds away; reduced motion: instant; sound: none in the cockpit, opt-in quiet chime only if a Guided Farm teaching variant is introduced at a milestone.

## Open questions

- Should the player ever see the full raw prompt, or only the structured summary?
- Is a blocked approval the right response to a missing deadline, or should it ask for confirmation instead?
- How often will busy late-season days actually trim in a normal student run, and is the chip worth showing if it is rare?

## Acceptance criteria

- [ ] A student can review the advisor's view without reading JSON or a tool name.
- [ ] Expensive or irreversible commitments have a preview and a confirmation.
- [ ] The trim disclosure and its outcome are visible in the journal/inbox and inspectable.
- [ ] The advisor view names the budget source and flags a degraded fallback with a remedy.
- [ ] The trim list reports exactly the sections that were cut, with kept and total counts.
- [ ] On a busy late-season day, the approaching deadline still appears in the final prompt text.
- [ ] The tool named by that deadline still appears in the available-tools line.
- [ ] Approval is blocked with a plain reason when the deadline or its tool is missing, with a retry action.
- [ ] The run's transcript artifact is inspectable from the day recap.
- [ ] The footer summarises final size, trimmed sections and the deadline check directly above Approve.
- [ ] Approving produces a receipt that matches the day recap's trim note, including the pinned deadline and its tool.
- [ ] The bounded "last 50" cap is stated on the list rather than applied silently.
- [ ] At 360 px the sheet has no horizontal overflow, the trim list scrolls within itself, and footer buttons keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the sheet open; the pin check's name matches the visible deadline card.

## Core dependencies (out of scope)

- Prompt-window discovery and the fallback budget are engine-owned.
- The trim-step order, per-section caps and the tool-name cap are engine contract.
- The transcript artifact format and the final assembled prompt text are engine/runner output.
- If a deadline is not a protected slice, that is an engine trimming fix; the UI can only disclose and block.
- Deadline presence in the final prompt text must be computed where the prompt is assembled, not inferred in the client.
- A delegate plan that becomes work orders needs a server-side approval action; there is no such action today, and it is not a presentation-only change.
