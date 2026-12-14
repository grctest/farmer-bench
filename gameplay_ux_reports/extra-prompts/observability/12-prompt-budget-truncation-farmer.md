# Prompt-budget truncation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the per-turn budget disclosure is recorded and a read-only "Advisor view" now exists in the game's History desk, but there is no delegate/approve/edit/reject flow, no pinned-deadline present/missing check, no tools line, no blocked approval and no day-recap transcript link.

## What the prompt asks for

- Disclose when the model's view exceeded its window and which sections were cut.
- Protect the approaching deadline and its enabling tool on a busy late-season day.
- Report exactly what was removed, with kept and total counts per section.
- Flag a fallback budget as degraded instead of silently shrinking the view.
- Keep the transcript artifact as evidence of what the model received and whether it acted on the deadline.
- Let the player approve, edit or reject the plan with the trim disclosure in view.
- Advisor view sheet: budget source ("model-derived", "explicit", "fallback: 12k"), final size and trim list.
- Trim list: one row per section - notices, alerts, transcript, postings, events, yesterday - each "kept N of M" or "dropped".
- Pinned deadline card: the deadline, its due day, its enabling tool and a present/missing check against the final prompt text.
- Tools line: "Available tools: ..." with the enabling tool highlighted and the total count.
- Approval footer: Approve / Edit / Reject with the trim summary above the buttons, and an empty state when no plan exists.
- Degraded-budget amber label; a day-recap trim note linking to the transcript.
- Blocked approval with a plain reason and "retry with a smaller day"; the plan stays visible for editing.
- Manual prompt inspector (budget source, sections, tool list); AI cockpit job view (budget, trim steps, final size, deadline/tool transcript rows).
- Keyboard-operable sheet, Approve never focused by default, text counts not colour alone, readable units, reduced motion, plain-word definitions of "prompt window", "trim" and "fallback".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Budget source named | yes | no | no | `budgetSourceLabel` maps explicit / model-context / default / fallback (`src/_astro/src/components/game/history-desk.tsx:239-247`), shown at `:332`; source comes from the latest recorded turn (`src/_elysia/app/src/prompt-budget.ts:125-149`) |
| Degraded fallback labelled | partial | no | no | `degraded` ORs any turn's flag with a fallback latest source (`prompt-budget.ts:170-172`); red badge at `history-desk.tsx:343-347`, not the amber the prompt asks for |
| Usable budget and context tokens | yes | no | no | `history-desk.tsx:333-342`; values from `src/farmbench/providers/session.ts:760-761` |
| Largest prompt and turn count | yes | no | no | `history-desk.tsx:349-352`; `largestPromptChars` computed at `prompt-budget.ts:177-180` |
| Per-turn trim steps | yes | no | no | Raw engine step names joined at `history-desk.tsx:268-272`; steps recorded at `src/farmbench/providers/prompt.ts:868-875` |
| Dropped alert / critical / deadline / tool ids | yes | no | no | Counts and id badges at `history-desk.tsx:273-302`; recorded at `session.ts:769-782` |
| Cut-to-floor marker | yes | no | no | Per-turn badge `history-desk.tsx:264-266` and summary `:367-372`; flag set at `prompt.ts:876-899` |
| Collapsed conversation rounds | yes | no | no | `history-desk.tsx:282-286`; recorded via `conversationEvidence` (`src/farmbench/providers/conversation.ts:217-230`) |
| Honest empty states | yes | n/a | no | No turns `history-desk.tsx:320-323`; no trims `:354-355` |
| Pinned deadline present/missing check | no | no | no | No pin field exists in `PromptBudgetTurnView` (`src/_elysia/app/src/protocol.ts:415-441`) or anywhere in the UI; deadline payload exists only inside the prompt (`prompt.ts:463-470`) |
| Tools line with enabling tool and count | no | no | no | Tools are rendered into the prompt (`prompt.ts:638-642`, cap `:214`) but never recorded on the turn (`session.ts:80-140`) |
| Approve / edit / reject with disclosure | no | no | no | The only "Advisor view" entry is a History tab (`history-desk.tsx:24`) inside the office dialog (`src/_astro/src/components/game/office-dialog.tsx:228,280`); no delegate verb or approval control exists |
| Blocked approval with reason | no | no | no | No approval surface to block |
| Day-recap trim note and transcript link | no | no | no | `src/_astro/src/components/game/day-recap-dialog.tsx:246-310` shows Night Close and suggestions only |
| Transcript artifact with prompt evidence | partial | no | partial | Tool-call rows only in the game (`history-desk.tsx:54-144`) and cockpit (`src/_astro/src/islands/RunDetail.tsx:653` prints the provider-turn count); the budget evidence is a sibling tab, not the transcript |
| Manual prompt inspector | no | no | no | No budget/section/tool form exists in the manual desks |
| Unobservable critical alert disclosure | no | no | no | `unobservableCriticalAlerts` is built (`prompt.ts:84-90,931-933`) but never carried to the store (`session.ts:753-784`) or protocol |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- The review is post-hoc evidence, not a pre-approval sheet: `PromptBudgetPanel` reads the same paged transcript resource as the History tab (`history-desk.tsx:485-488,557`) and has no plan, no approve footer and no delegate action.
- No pinned-deadline check exists, and the data to make one is absent: the final prompt text is built and discarded inside `buildDayPrompt` (`prompt.ts:900-944`); the stored turn keeps only `promptChars` and a fingerprint (`session.ts:499-526`).
- The enabling tool's presence cannot be checked either: the visible tool list is rendered (`prompt.ts:638-642`) but not recorded; the turn records only the tools actually called (`session.ts:114-117`).
- `unobservableCriticalAlerts` (`presentInPrompt: false`) is dropped between the prompt window and `TranscriptEntry` (`prompt.ts:84-90` vs `session.ts:80-140`), so a critical remedy absent from the prompt is invisible.
- The degraded badge can contradict the source badge: `degraded` stays true if any earlier turn was degraded (`prompt-budget.ts:170-172`), while the source shown is the latest (`:125-149`), producing "budget: model-derived" beside "Fallback window" (`history-desk.tsx:332,343-347`).
- No kept-of-total counts: the trim loop records only the step name (`prompt.ts:872`), and the window records only dropped counts for alerts (`prompt.ts:921-927`); notices/transcript/postings/events losses have no counts at all.
- Engine vocabulary leaks into the player view: rows can read `tool-transcript`, `activity`, `infrastructure`, `externalities` (`prompt.ts:695-866`) rather than the prompt's "transcript", "postings", "events".
- `toolSchemaChars` and `outputReserveChars` are projected (`protocol.ts:428-429`; `prompt-budget.ts:73-75,92-93`) but never rendered (`history-desk.tsx:249-305`), so the reserved window is invisible.
- The AI cockpit only counts turns (`RunDetail.tsx:653`); it does not show the budget, trim steps or final size the prompt asks for.
- The day recap carries no trim note and no link to the transcript (`day-recap-dialog.tsx:246-310`), even though the run reference is available in the game context (`history-desk.tsx:481`).
- `formatChars` can print an over-budget size without explanation when the floor exceeds the prompt budget: "4.0k of 3.2k chars" (`history-desk.tsx:257-263`; floor at `session.ts:563-567`).
- Row keys use `day-phase-round` (`history-desk.tsx:361`), which can collide for retried or reflection turns sharing a phase/round and mis-render a row.
- The tablist has `role="tab"` buttons but no roving tabindex or arrow-key handling (`history-desk.tsx:518-541`); only the active panel exists in the DOM (`:543-547`).
- The review is capped at the 50 most recent trimmed turns (`prompt-budget.ts:5,183`) over a 5,000-turn store retention (`src/farmbench/persistence/run-store.ts:111`); older trims silently fall out while `totalTurns` still counts them.

## Proposed UX

- **Delegate verb and review sheet (Guided Farm):** a "Delegate the day" action opens "What the advisor saw" before anything runs; the sheet is a dialog with the budget header, trim list, pinned deadline card, tools line and an Approve / Edit / Reject footer.
- **Budget header:** source in plain words, "18.4k of 20k characters", context tokens, and an amber "the advisor saw less than usual" banner only for the turn being reviewed.
- **Trim list:** one row per cut section using player words with "kept N of M" or "dropped", an expander for what was kept, and rows only when a trim happened.
- **Pinned deadline card:** the approaching deadline, its due day, its enabling tool, and two checks - deadline in final text, tool in final tools line - each shown as present or missing with the checked size.
- **Tools line:** "Available tools: 47 - including plant_field", with the named tool highlighted and the count separate from the cap note.
- **Approval footer:** trim summary directly above the buttons; Approve is disabled with a plain reason when either pin is missing, plus "Retry with a smaller day"; Reject and Edit keep the plan on screen.
- **Day recap note:** "The advisor's view was trimmed - open the transcript" linking to the run artifact, shown only when `trimmedTurns > 0`.
- **AI cockpit budget tab:** the same projection in RunDetail, with trim steps in order, per-turn sizes, and rows that mention the deadline or its tool.
- **Manual prompt inspector:** a read-only form of budget source, section sizes, schema reserve, output reserve and tool list for expert inspection.
- **Degraded accuracy:** mark degradation per turn and keep the run-level banner only when the latest turn is degraded, or label both scopes explicitly.
- Primary flow: ask for a plan -> open "What the advisor saw" -> read the trim list -> confirm both pins -> approve, edit or reject.

## Data and server needs

- Compute the pin check where the final text exists: in `buildDayPrompt` (`prompt.ts:900-944`) return `{ deadlineId, dueDay, enablingTool, deadlinePresent, toolPresent, checkedPromptChars }` and carry it through `windowEvidence` (`session.ts:753-784`), `TranscriptEntry` (`session.ts:80-140`), `PromptBudgetTurnView` (`protocol.ts:415-441`) and `PromptBudgetView` (`:444-460`).
- Or persist a redacted final prompt artifact; today only the entry fields are stored (`session.ts:499-526`) and turns are pruned at `run-store.ts:111`.
- Carry `unobservableCriticalAlerts` (`prompt.ts:84-90`) into the same chain so an absent critical remedy is disclosed with `presentInPrompt: false`.
- Record per-section kept/total counts in the trim loop (`prompt.ts:868-875`) instead of step names only.
- Record the visible tool names (or a hash plus the pinned tool's membership) from the rendered tools line (`prompt.ts:638-642`).
- Fix the degraded projection to be per-turn (`prompt-budget.ts:170-172`) and render `toolSchemaChars` / `outputReserveChars` (`history-desk.tsx:249-305`).
- Add a delegate/approval route that submits the accepted plan through the session turn API and records the decision in the transcript; the game already holds `runRef` (`history-desk.tsx:481`).
- Render `promptBudget` in `RunDetail` (it already fetches the transcript at `RunDetail.tsx:65`) and add the day-recap link in `day-recap-dialog.tsx`.
- Keep seed redaction unchanged; budget metadata, tool names and ids are not seed-bearing.

## Accessibility

- Add roving tabindex and Left/Right handling to the History tablist (`history-desk.tsx:518-541`); tabs are native buttons but currently all tabbable.
- The degraded badge must not rely on the red `destructive` variant alone (`history-desk.tsx:343-347`); keep the words and add the amber treatment the prompt asks for.
- Every size keeps a unit: `formatChars` returns "8.4k" (`:233-236`) and only some call sites append "chars" (`:257-263,350`); make the unit part of the formatter.
- The review sheet is keyboard operable with a focus trap, and Approve is never the default focus; Reject is reachable first.
- Trim rows already use text badges (`:273-302`); keep ids wrapped and readable at narrow widths.
- Reduced motion removes the sheet transition; the pin check is a static check, not an animation.
- Explain "prompt window", "trim" and "fallback" in plain words on first use, next to the badges that use them.

## Player mental model and learnability

- **Prerequisites:** the student knows an AI advisor reads a summary of the farm rather than the farm itself.
- **Likely misconception:** "The advisor sees everything I see." The trim list teaches that its view has a budget and can be cut.
- **First success:** finding the pinned deadline and its tool in the advisor's view before approving.
- **Teaching order:** delegate -> advisor view -> trim list -> pinned deadline -> tools line -> transcript.
- **Safe practice:** Practice mode; rejecting a plan costs nothing, and the transcript stays readable after the plan is discarded.

## Usability risks

- **A trimmed view is approved blindly** - prevention: the trim disclosure sits above the Approve button; recovery: the day recap links back to the sheet.
- **The deadline is cut from a busy day** - prevention: the pin check blocks approval when it is missing; recovery: retry with a shorter day or handle it manually.
- **A fallback window silently shrinks the view** - prevention: the budget source is labelled per turn and the schema reserve is shown; recovery: an explicit budget setting.
- **Trust risk - the summary says "kept" but the final text disagrees** - prevention: the pin check reads the final prompt text and reports the size it checked; recovery: the transcript is the evidence.
- **A size reads as over budget** ("4.0k of 3.2k chars") **with no explanation** - prevention: name the usable floor when the floor exceeds the budget; recovery: expand the exact counts.

## Emotional experience and pacing

- **Before:** the convenience of delegating mixed with the need to stay responsible.
- **During:** a short, legible audit of a machine's view - header, trim rows, two pin checks.
- **After:** confidence when the plan is approved with eyes open; caution when the trim list is long.
- **Peak and ending:** the peak is catching a missing deadline before approving; the ending is the day recap with the plan done and the trim note. Remove the feeling of outsourcing without oversight.

## Juice and feedback moments

- **Trim disclosure appears** (level 1): the trim rows settle with counts; reduced motion: instant; sound: none.
- **Pin check passes** (level 2): the deadline card and tools line align on a check; reduced motion: static check; sound: none.
- **Plan approved** (level 3): the work orders land in the queue and the sheet folds away; reduced motion: instant; sound: a quiet chime, opt-in.

## Open questions

- Should the pin verdict be stored, or the full final prompt text, given the artifact is the evidence the player is asked to trust?
- Is a blocked approval the right response to a missing deadline, or should it ask for a confirmation with the reason?
- How often do busy late-season days trim at all in a normal student run, and does the 50-row cap ever hide a relevant turn?
- Should the degraded banner describe the run or only the turn being reviewed?

## Acceptance criteria

- [x] The advisor view names the budget source (`history-desk.tsx:239-247,332`).
- [ ] The advisor view flags a degraded fallback honestly per turn (`prompt-budget.ts:170-172` can contradict the source).
- [ ] The trim list reports exactly the sections that were cut, with kept and total counts (steps only, `history-desk.tsx:268-272`).
- [ ] On a busy late-season day, the one approaching deadline still appears in the final prompt text (no check exists).
- [ ] The tool named by that deadline still appears in the final available-tools line (no check exists).
- [ ] Approval is blocked with a plain reason when the deadline or its tool is missing (no approval surface).
- [ ] The run's transcript artifact is inspectable from the day recap (`day-recap-dialog.tsx:246-310` has no link).
- [ ] A student can complete the core task without reading JSON or a tool name (raw ids and engine step names are shown).
- [ ] Every expensive or irreversible action has a preview and a confirmation (delegation has no preview).
- [ ] The result is visible in the journal/inbox and can be inspected (transcript exists; the approval result does not).

## Core dependencies (out of scope)

- Prompt-window discovery and the 12k fallback are engine-owned (`session.ts:309-382`).
- The trim-step order, per-section caps and the 200-name tool cap are engine contract (`prompt.ts:219-227,695-866`).
- The final prompt text never leaves the builder, so the pin check needs an engine-side computation or an artifact-format change (`prompt.ts:900-944`).
- `unobservableCriticalAlerts` is engine evidence not carried to the store (`prompt.ts:84-90`).
- Provider-turn retention and pruning are store policy (`run-store.ts:111`).
- If a deadline is not a protected slice, that is an engine trimming fix; the UI can only disclose and block (`prompt.ts:709-725`).

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - The review is post-hoc evidence, not a pre-approval sheet: `PromptBudgetPanel` reads the same paged transcript resource as the History tab (`history-desk.tsx:485-488,557`) and has no plan, no approve footer and no delegate action. - core-blocked
  - No pinned-deadline check exists, and the data to make one is absent: the final prompt text is built and discarded inside `buildDayPrompt` (`prompt.ts:900-944`); the stored turn keeps only `promptChars` and a fingerprint (`session.ts:499-526`). - core-blocked
  - The enabling tool's presence cannot be checked either: the visible tool list is rendered (`prompt.ts:638-642`) but not recorded; the turn records only the tools actually called (`session.ts:114-117`). - core-blocked
  - `unobservableCriticalAlerts` (`presentInPrompt: false`) is dropped between the prompt window and `TranscriptEntry` (`prompt.ts:84-90` vs `session.ts:80-140`), so a critical remedy absent from the prompt is invisible. - core-blocked
  - The degraded badge can contradict the source badge: `degraded` stays true if any earlier turn was degraded (`prompt-budget.ts:170-172`), while the source shown is the latest (`:125-149`), producing "budget: model-derived" beside "Fallback window" (`history-desk.tsx:332,343-347`). - core-blocked
  - No kept-of-total counts: the trim loop records only the step name (`prompt.ts:872`), and the window records only dropped counts for alerts (`prompt.ts:921-927`); notices/transcript/postings/events losses have no counts at all. - core-blocked
  - Engine vocabulary leaks into the player view: rows can read `tool-transcript`, `activity`, `infrastructure`, `externalities` (`prompt.ts:695-866`) rather than the prompt's "transcript", "postings", "events". - core-blocked
  - `toolSchemaChars` and `outputReserveChars` are projected (`protocol.ts:428-429`; `prompt-budget.ts:73-75,92-93`) but never rendered (`history-desk.tsx:249-305`), so the reserved window is invisible. - core-blocked
  - The AI cockpit only counts turns (`RunDetail.tsx:653`); it does not show the budget, trim steps or final size the prompt asks for. - core-blocked
  - The day recap carries no trim note and no link to the transcript (`day-recap-dialog.tsx:246-310`), even though the run reference is available in the game context (`history-desk.tsx:481`). - core-blocked
  - `formatChars` can print an over-budget size without explanation when the floor exceeds the prompt budget: "4.0k of 3.2k chars" (`history-desk.tsx:257-263`; floor at `session.ts:563-567`). - core-blocked
  - Row keys use `day-phase-round` (`history-desk.tsx:361`), which can collide for retried or reflection turns sharing a phase/round and mis-render a row. - core-blocked
  - The tablist has `role="tab"` buttons but no roving tabindex or arrow-key handling (`history-desk.tsx:518-541`); only the active panel exists in the DOM (`:543-547`). - core-blocked
  - The review is capped at the 50 most recent trimmed turns (`prompt-budget.ts:5,183`) over a 5,000-turn store retention (`src/farmbench/persistence/run-store.ts:111`); older trims silently fall out while `totalTurns` still counts them. - core-blocked
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
