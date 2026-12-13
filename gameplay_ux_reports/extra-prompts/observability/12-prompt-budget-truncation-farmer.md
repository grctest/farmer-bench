# Prompt-budget-truncation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine already records the discovered budget, its fallback source, every trim step, dropped critical alert ids, dropped enabling tools and the final prompt size, but no route, protocol field or screen exposes them, and Guided Farm has no Delegate-the-Day review or approval surface at all.

## What the prompt asks for

- The player sees when the model's view exceeded its window and which sections were cut.
- The approaching deadline and its enabling tool survive trimming on a busy late-season day.
- The trimmed-sections list matches what was actually removed from the prompt.
- A fallback budget that shrinks the view is labelled, not hidden.
- The run's transcript artifact shows what the model received and whether it acted on the deadline.
- The player can approve, edit or reject the plan with the trim disclosure in view.
- The review sheet names the budget source, the final size and the trim list.
- Each trim row reads "kept N of M" or "dropped" for notices, alerts, transcript, postings, events and yesterday.
- A pinned deadline card shows a present/missing check against the final prompt text.
- The tools line highlights the enabling tool and shows the total count.
- Approval is blocked with a plain reason when the deadline or its tool is missing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trim disclosure when the window overflows | no | no | no | Trim steps and `trimmedSections` are recorded (`prompt.ts:693-873`), and the window record is returned (`prompt.ts:909-942`), but nothing reads it |
| Per-section kept/dropped counts | no | no | no | Sections are trimmed in order - alerts, activity, tool transcript, opportunities, weather, reputation, yesterday (`prompt.ts:693-860`) - with no kept/total counts exposed |
| Budget source and degraded fallback label | no | no | no | `discoverObservationChars` returns `source` and `degraded` and falls back to 12k on empty/missing/invalid/error listings (`session.ts:273-351`); the dashboard never shows them |
| Final prompt size in readable units | no | no | no | `estimatedChars` and `maxPromptChars` exist on `PromptWindow` (`prompt.ts:54-97,913-918`); no UI formats them |
| Pinned deadline present/missing check | no | no | no | The floor payload keeps `deadlines` and `nearestDeadlines` (`prompt.ts:426-470`), but no check reads the final prompt text for the deadline or its tool |
| Tools line with enabling tool and count | no | no | no | `visibleToolNames` orders and caps names at `MAX_PROMPT_TOOL_NAMES = 200` (`prompt.ts:212,324-368`); no UI lists them |
| Approve / edit / reject a delegate plan | no | no | no | No delegate-the-day flow exists; Guided Farm is human play and the AI runs in `AIScreen` jobs (`AIScreen.tsx:337-360`) |
| Transcript artifact with prompt evidence | no | no | partial | Provider turns are persisted (`run-store.ts:657-693,773`) but the API returns only a count (`routes/runs.ts:665`); `TranscriptEntryView` exposes seq/tick/phase/round/toolCalls/errorCode (`protocol.ts:270-277`) |
| Day-recap trim note | no | no | no | `day-recap-dialog.tsx:33-52` lists only cash/messages/alerts/deadlines |
| Manual prompt inspector | no | no | no | `PlayScreen.tsx` has tool forms and history, no prompt inspector |
| Blocked approval keeps the plan editable | no | no | no | No approval surface exists |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/farmbench/providers/prompt.ts:909-942` builds a rich window record - budget, estimate, overflow, dropped alerts, dropped critical ids, dropped deadline ids, dropped enabling tools, unobservable critical alerts, trim steps, truncation flag, content hash - and it terminates in `session.ts` evidence with no consumer in `src/_elysia/app/src` or `src/_astro/src`.
- `src/_elysia/app/src/protocol.ts:270-283` models the transcript as tool-call rows only, so the durable provider turn (which carries `promptChars`, `contextSource`, `trimmedSections`) cannot be inspected.
- `src/_astro/src/islands/RunDetail.tsx:597-640` renders those tool-call rows; there is no prompt tab, no window strip and no deadline/tool pin.
- `src/_astro/src/islands/GameScreen.tsx` has no delegate verb, no advisor review sheet and no approval footer, so the whole "informed approval" loop is absent.
- `src/_astro/src/components/game/day-recap-dialog.tsx` has no trim note and no transcript link.
- `src/farmbench/providers/prompt.ts:874-895` truncates to the usable floor (default 4k, `session.ts:262,445`) and records `truncated`, but the dropped-section summary is not itemized into kept-of-total counts.
- `src/farmbench/providers/session.ts:604-609` excludes tool-schema characters from the budget when the source is `default` or a `fallback:*` - the exact "silently shrinks the view" case the prompt warns about, and it is not labelled anywhere.
- `prompt.ts:80-90` records `unobservableCriticalAlerts` with `presentInPrompt: false`; no surface explains that the remedy is absent from the prompt.

## Proposed UX

- **Advisor view sheet ("What the advisor saw"):** a header with the budget source ("model-derived", "explicit" or "fallback: 12k"), the final size ("18.4k of 20k characters") and one plain sentence of meaning.
- **Trim list:** one row per section - notices, alerts, transcript, postings, events, yesterday - each "kept N of M" or "dropped", with an expander showing what was kept; rows appear only when a trim actually happened.
- **Pinned deadline card:** the approaching deadline, its due day, its enabling tool, and a present/missing check computed against the final prompt text, not the untrimmed observation.
- **Tools line:** "Available tools: 47 - including plant_field" with the named enabling tool highlighted and the total count separate.
- **Approval footer:** Approve / Edit / Reject with the trim summary directly above the buttons; Approve is disabled with a plain reason when the deadline or its tool is missing, and "Retry with a smaller day" is offered.
- **Degraded-budget banner:** amber, "The advisor saw less than usual - the window fell back to 12k", with a link to the explicit budget setting.
- **Day recap note:** "The advisor's view was trimmed - open the transcript" with a link to the run artifact.
- **Manual prompt inspector:** a read-only form listing the budget source, sections, tool list and content hash for expert inspection.
- **AI cockpit job view:** discovered budget, trim steps in order, final prompt size, and transcript rows mentioning the deadline and its tool.
- Primary flow: ask for a plan -> open "What the advisor saw" -> read the trim list -> confirm the deadline pin -> approve, edit or reject.

## Data and server needs

- Project the `PromptWindow` record through the app: `maxObservationChars`, `maxPromptChars`, `overflow`, `estimatedChars`, `toolSchemaChars`, `outputReserveChars`, `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools`, `unobservableCriticalAlerts`, `trimmedSections`, `truncated`, `promptContentHash` (`prompt.ts:54-97,909-942`).
- Project the discovered budget `{ maxChars, source, contextTokens, degraded, error? }` from `discoverObservationChars` (`session.ts:273-351`) on `RunDetail` or a job view.
- Compute the pinned-deadline check in the prompt builder (where the final text exists) and return `{ deadlineId, dueDay, enablingTool, presentInText, toolPresentInText }`; the UI must not guess from the untrimmed observation.
- Extend `TranscriptView` (`protocol.ts:279-283`) with prompt evidence rows, or add a sibling `/api/runs/:runRef/prompts` route that reads the stored provider turns.
- Add a delegate/approval route that submits the approved plan through the existing session turn API, and record the approval decision in the transcript.
- Keep seed redaction unchanged; window metadata and tool names are not seed-bearing.

## Accessibility

- The review sheet is keyboard operable; Approve is never focused by default.
- Trim rows use text counts, not colour alone; the amber fallback banner carries an icon and a word.
- Prompt sizes use readable units - "18.4k of 20k characters" - with the exact count available on expand.
- Reduced motion removes the sheet transition; the pin check is a static check.
- "Prompt window", "trim" and "fallback" are explained in plain words on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows an AI advisor reads a summary of the farm rather than the farm itself.
- **Likely misconception:** "The advisor sees everything I see." The trim list teaches that its view has a budget and can be cut.
- **First success:** finding the pinned deadline and its tool in the advisor's view before approving.
- **Teaching order:** delegate -> advisor view -> trim list -> pinned deadline -> tools line -> transcript.
- **Safe practice:** Practice mode; rejecting a plan costs nothing, and the transcript is always readable.

## Usability risks

- **A trimmed view is approved blindly** - prevention: the trim disclosure sits above the approve button; recovery: the day recap links back to the sheet.
- **The deadline is cut from a busy day** - prevention: the pin check blocks approval when it is missing; recovery: retry with a shorter day or handle it manually.
- **A fallback window silently shrinks the view** - prevention: the budget source is labelled and the schema-count exclusion is disclosed; recovery: an explicit budget setting.
- **Trust risk - the summary says "kept" but the final text disagrees** - prevention: the pin check reads the final prompt text; recovery: the transcript is the evidence.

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

## Core dependencies (out of scope)

- Prompt-window discovery and the fallback budget are engine-owned (`session.ts:273-351`).
- The trim-step order, per-section caps and the tool-name cap are engine contract (`prompt.ts:693-873`).
- The transcript artifact format is engine/runner output (`run-store.ts` provider turns).
- If a deadline is not a protected slice, that is an engine trimming fix; the UI can only disclose and block.
