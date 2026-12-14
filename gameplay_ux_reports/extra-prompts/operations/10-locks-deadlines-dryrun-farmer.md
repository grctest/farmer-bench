# Locks-deadlines-dryrun - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/10-locks-deadlines-dryrun-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Guided Farm has a Review stage with a real dry-run preview, Manual lists deadlines and offers previews, and the dispatcher enforces a three-strike phase lock, but no lock banner or strike indicator reaches the player, the desk has no deadline rail, and the preview panel never states "nothing has changed" or why a preview is unavailable.

## What the prompt asks for

- Deadline chips with days remaining and the consequence, visible before the player acts, sorted by urgency.
- A lock banner naming the locked action, the attempts used and the phase that unlocks it.
- A three-strike indicator on the action's own card ("one more and this locks") with a text equivalent.
- A Preview button beside Commit in every action dialog, running the same inputs through the engine's dry run.
- A preview panel with a distinct frame, a "Preview - nothing has changed" stamp, the would-be result, cost and affected entities.
- Clear boundaries: only genuinely previewable tools offer the button; the rest say why not ("depends on a hidden draw") while Commit stays available with a warning.
- A locked attempt that still allows reads and previews, and says so.
- Post-commit feedback: the receipt, the updated deadline rail, and strike dots cleared on success.
- Honest recovery for a deadline that passes mid-decision and for a preview that cannot complete.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Deadline chips on the desk | no | yes | partial | `DeadlineList` groups overdue / 7 / 30 / later with an enabling tool (`evidence-lists.tsx:272-330`, `PlayScreen.tsx:989`); Guided only shows them in the journal tab (`journal-panel.tsx:58-66,360-380`) and finance desk (`finance-desk.tsx:220-224,1021-1040`) |
| Lock banner with unlocking phase | no | no | partial | Locks exist in dispatcher telemetry only (`dispatcher.ts:560-620`), with clearing phase and recovery tick (`:149-158`); nothing in `TurnContext` or `protocol.ts` exposes them |
| Three-strike indicator | no | no | no | `failureCounts` is internal to the session (`dispatcher.ts:1074-1082,1252-1260`); no UI reads it |
| Preview beside commit | yes | yes | partial | `ActionWizard` Details/Review calls `onPreview` (`action-dialog.tsx:126-151`, `GameScreen.tsx:1103-1111`); Manual has "Preview effect" and staged "Preview" (`PlayScreen.tsx:828-834,959-970`) |
| Faithful preview panel | partial | partial | partial | `PreviewTicket` groups money/effect/risk/timing rows, marks estimates and shows changed sections (`preview-ticket.tsx:106-190`); no "nothing has changed" stamp |
| Explain non-previewable tools | partial | partial | partial | The server returns `DRY_RUN_UNSUPPORTED` (`manager.ts:712-724`, `dispatcher.ts:1130-1140`, `tool-validation.ts:292-300`); the badge appears only in the Manual tool list (`PlayScreen.tsx:773-775`) and the schema form hides `dry_run` (`schema-form.tsx:807`) |
| Locked attempt still allows reads/previews | partial | partial | partial | Preview invokes the tool directly and is not gated by `lockedCalls` (`manager.ts:697-760`), but no copy says so |
| Deadline detail with consequence | no | partial | partial | `DeadlineObservation` carries `daysUntil`, `amountCents`, `enablingTool`, `severity`, `affectedIds` (`observe.ts:1759-1780`); Manual lists them but no "what happens if missed" copy |
| No-change guarantee shown | no | no | no | The dry-run command path returns the unchanged state (`commands.ts:71-101`), but the panel never says so |
| Empty state | no | yes | no | Manual "No deadlines." (`evidence-lists.tsx:305-307`); Guided has no rail to be empty |

Legend: yes = a player-facing surface exists; partial = only raw data or a specialist tool; no = nothing in the UI.

## Gaps

- The lock is entirely invisible. `session.lockedCalls` and `failureCounts` gate the next identical call (`dispatcher.ts:1074-1082,1252-1260`), but the player sees only a failed action, with no "locked until Evening" and no attempts count.
- There is no guided deadline rail. `context.deadlines` is typed only as `unknown[]` (`protocol.ts:1198`) and rendered in the journal's deadlines tab and finance desk; the Guided Farm header has no chips.
- The preview panel is not visually distinct. The Review stage reuses the same dialog frame (`action-dialog.tsx:126-151`) and `PreviewTicket` is a plain bordered card (`preview-ticket.tsx:174-190`); there is no dashed frame, no stamp, no "affected entities" summary.
- Non-previewable actions still present Review as if a preview would come: the button always advances the stage and calls `onPreview` (`action-dialog.tsx:144-148`), and a `DRY_RUN_UNSUPPORTED` result arrives as a refused ticket.
- The dry-run toggle is hidden from the generic form (`schema-form.tsx:807`), so Manual users must remember the Preview button; the "dry-run" badge in the tool list is the only hint of support (`PlayScreen.tsx:773-775`).
- No consequence text for deadlines and no per-chip link in Guided Farm, even though `enablingTool` and `severity` are published (`observe.ts:1759-1780`).

## Proposed UX

- **Deadline rail (Guided Farm, under the HUD as one wrapping strip):** "Harvest F-12 by day 40 - 6 days left" with a crop icon, a tone by urgency, and a click that opens the record or the enabling action. Sorted by `daysUntil`; overdue uses "2 days overdue" and the word, not red alone. Empty: "No deadlines this week. The desk is clear."
- **Lock banner (above the action list, not a modal):** "Locked until Evening: this action failed 3 times. You can still read, plan and preview." with a link to the deadline rail. It appears only for the locked tool and disappears when the phase clears it.
- **Strike dots on the action row:** three dots plus "2 of 3 attempts" as text, with "one more and this locks". On success the dots clear.
- **Preview panel (inside the existing Review stage):** a dashed-border frame, a stamp "Preview - nothing has changed", the would-be result grouped as money/effect/risk/timing, the affected entities, and a footer "These are the engine's dry-run numbers. Commit uses the same inputs."
- **Unavailable preview:** replace the stamp with "This action can't be previewed because [reason]" and keep the commit button with a warning tone; the reason comes from the tool's own dry-run refusal, never invented.
- **Locked-attempt copy on the dialog:** "Locked until Evening - preview still works, commit is refused." with the phase name from `clearingPhase`.
- **Deadline-passed recovery:** "That deadline passed while you were deciding. Harvest is now late by 1 day; the next action is still available." shown in the dialog and journal.
- Primary flow: read the rail and any lock -> open an action -> Preview -> read the stamped panel -> Commit -> read the receipt and the updated rail -> see the strike dots clear.
- **Manual:** keep the existing preview buttons; add the no-change stamp and the per-tool dry-run reason to the same ticket. **AI cockpit:** one line per call - tool, code, `lockedUntilPhase` when present, and whether a dry run was used.

## Data and server needs

- Expose the three-strike lock in the turn or session protocol: `phaseLocks[] { tool, failureCount, clearingPhase, expectedRecoveryTick }` from `sessionOperatorTelemetry` (`dispatcher.ts:560-620`), which already computes it (`phaseLockRecovery`, `:149-158`).
- Expose per-tool dry-run support in `ToolView` (the Manual list already reads `tool.acceptsDryRun`, `PlayScreen.tsx:773`), plus a short reason for tools that do not support it.
- Add a `previewDigest` (state hash before) to `PreviewResult` so the panel can prove nothing changed; the dispatcher already computes one for advance previews (`dispatcher.ts:1305-1315`).
- Type `deadlines` in `TurnContext` with `DeadlineObservation` (`observe.ts:1759-1780`) and add the consequence copy to the observation if the engine can state it.
- Keep the lock rule and dry-run safety engine-owned; the UI displays `lockedUntilPhase` and never unlocks locally.

## Accessibility

- Locks and deadlines are icon plus text plus a date; never color alone.
- The preview panel is announced as "Preview, no changes applied" and is dismissible with Escape.
- Strike dots have a text equivalent ("2 of 3 attempts").
- Countdowns use tabular figures with units ("6 days", "day 40").
- Reduced motion: the preview appears without a zoom and the lock banner does not shake.
- Sound is opt-in: a soft lock click and a gentle preview whoosh.

## Player mental model and learnability

- **Prerequisites:** the student knows actions can fail and some work is due by a day.
- **Likely misconception:** "A lock means I can't do anything" or "Preview is the same as doing it." The banner lists what still works, and the preview stamp is explicit.
- **First success:** previewing an action, seeing the result, and confirming nothing changed.
- **Teaching order:** deadline chip -> preview -> commit -> failure -> strike dots -> lock banner -> unlock.
- **Safe practice:** Practice mode; previews are free and locks expire with the phase.

## Usability risks

- **A lock hides what still works** - prevention: the banner lists reads and previews as available; recovery: the locked action links to alternatives.
- **A preview secretly mutates state** - prevention: the panel shows the unchanged cards behind it and a no-change stamp; recovery: a diff of the session before and after the preview is available in the receipt.
- **The lock has no unlocking time** - prevention: `lockedUntilPhase` is displayed when the engine provides it; recovery: otherwise "until the next phase" with the phase name.
- **Trust risk - the preview disagrees with the commit** - prevention: both use the same input snapshot and the preview is labeled as the engine's dry run; recovery: "Report a mismatch" keeps the inputs and the result.

## Emotional experience and pacing

- **Before:** attentiveness - the desk is asking for care.
- **During:** safety while previewing; mild friction at a lock, never punishment.
- **After:** confidence on commit; patience on a lock with a clear reason.
- **Peak and ending:** the peak is a preview that prevents a mistake; the ending is a cleared deadline rail. Remove shame from the lock experience.

## Juice and feedback moments

- **Preview opens** (level 1): the dashed frame draws around the would-be result and the stamp lands; reduced motion: static frame; sound: a soft page turn, opt-in.
- **Lock engages** (level 1): the strike dots fill and the drawer handle turns; reduced motion: static dots and banner; sound: one low click, opt-in.
- **Lock releases** (level 2): the banner clears and the action's button returns; reduced motion: instant return; sound: a short unlocking chime, opt-in.

## Open questions

- Should previews ever count toward the three-strike lock?
- Are deadlines a student-facing mechanic or an operator setting?
- How much of the lock rule should be explained up front versus learned by encounter?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A locked action names the phase that unlocks it, when the engine provides it.
- [ ] Deadlines are visible before the player acts, with days remaining and the consequence.
- [ ] A dry run returns a faithful preview and leaves live state unchanged.
- [ ] Only tools the engine marks as dry-runnable offer a preview, and the rest explain why not.
- [ ] Observations reflect lock and deadline state after each call.

## Core dependencies (out of scope)

- The engine owns result codes, lock metadata and the three-strike rule (`runner/dispatcher.ts`); the UI displays them.
- Dry-run support and side-effect freedom are tool and dispatcher properties (`farmbench/tools/dry-run.ts`, `runner/tool-validation.ts`); the UI offers previews only where the engine says they are safe.
- Deadline state is engine state (`engine/observe.ts`); the rail is a view of what the engine publishes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - The lock is entirely invisible. `session.lockedCalls` and `failureCounts` gate the next identical call (`dispatcher.ts:1074-1082,1252-1260`), but the player sees only a failed action, with no "locked until Evening" and no attempts count.
  - There is no guided deadline rail. `context.deadlines` is typed only as `unknown[]` (`protocol.ts:1198`) and rendered in the journal's deadlines tab and finance desk; the Guided Farm header has no chips.
  - The preview panel is not visually distinct. The Review stage reuses the same dialog frame (`action-dialog.tsx:126-151`) and `PreviewTicket` is a plain bordered card (`preview-ticket.tsx:174-190`); there is no dashed frame, no stamp, no "affected entities" summary.
  - Non-previewable actions still present Review as if a preview would come: the button always advances the stage and calls `onPreview` (`action-dialog.tsx:144-148`), and a `DRY_RUN_UNSUPPORTED` result arrives as a refused ticket.
  - The dry-run toggle is hidden from the generic form (`schema-form.tsx:807`), so Manual users must remember the Preview button; the "dry-run" badge in the tool list is the only hint of support (`PlayScreen.tsx:773-775`).
  - No consequence text for deadlines and no per-chip link in Guided Farm, even though `enablingTool` and `severity` are published (`observe.ts:1759-1780`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
