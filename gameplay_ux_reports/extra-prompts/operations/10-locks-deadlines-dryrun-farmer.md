# Locks, deadlines and dry run - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/10-locks-deadlines-dryrun-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a notable internal contradiction. The server does implement a dry-run preview: `sessions/manager.ts:797-866` invokes tools with `dry_run: true` on a copied state and returns `stateChanged`, `changedSections`, a digest and the live hash; the action dialog renders this as a distinct preview stage with "Would change: ..." and "before = after" (`src/_astro/src/components/game/action-dialog.tsx:506-560`). Yet the operator-facing integrity desk hard-codes the dry-run probe to "not published" and says "the server has no dry-run endpoint" (`src/_astro/src/game/integrity-plan.ts:574`, `src/_astro/src/components/game/integrity-desk.tsx:873-878`) - a stale claim that under-reports real capability. Deadlines are pinned with honest "undated sort last" logic (`deadline-pin.ts:64-81`), and `guards` publishes per-tool failure counts, locked state and `clearingPhase` (`protocol.ts:4682-4694`), but none of that appears on the action card where the prompt wants it.

## What the prompt asks for

- Active locks and upcoming deadlines are visible before the player acts.
- A locked action names the phase that unlocks it, when the engine provides one.
- Any safely previewable action offers a dry run that leaves live state untouched.
- The preview shows the same result, cost and warnings as the real action.
- Only tools genuinely safe to preview offer the button; the rest say why not.
- A Desk rail with deadline chips and a lock banner, plus a dashed preview panel with a no-change stamp.
- A three-strike indicator on the action's own card with a text equivalent.
- Locked attempt copy lists what still works (reads, plans, previews).
- No raw tool name, result code or JSON on a player surface.
- Escape returns focus from the preview to the first field of the dialog.
- A missing days-remaining reads as "due day 40", never "due today" or zero.
- A test that a preview leaves session state unchanged and the cards match the before state.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dry-run endpoint on the server | yes | yes | yes | `sessions/manager.ts:797-866`; `acceptsDryRun` gate `:815-824` |
| Preview stage in the action dialog | yes | yes | no | `action-dialog.tsx:115`, `:506-560` |
| No-change / would-change stamp | partial | partial | no | "Would change: ..." / "Nothing has changed yet", `:530-536`; digest "before = after" `:537-549` |
| Dashed preview frame | yes | yes | no | `PreviewPanel`, `game-flows.tsx:39-69` |
| Non-previewable tool says why | yes | yes | no | `action-dialog.tsx:424-428`, `:516-521`; `tool-form-overrides.ts:173` |
| Strike/lock metadata on the wire | yes | yes | no | `GuardLockView`, `protocol.ts:4682-4694`; `guards` `:4786-4787` |
| Lock banner on the action card | no | no | no | No rendering of `context.guards`; only catalog "locked" labels, `GameScreen.tsx:910-925` |
| Three-strike dots with text equivalent | partial | partial | no | Operator probe card only, `integrity-desk.tsx:885-905`; no action-card dots |
| Deadline rail with chips | partial | partial | no | `nearestDeadline`/`urgentDeadlineCount`, `GameScreen.tsx:280-281`; no rail |
| Undated deadline is never "due today" | yes | yes | no | `deadline-pin.ts:64-81`, `late` flag `:53` |
| Deadline detail with consequence | partial | partial | no | `DeadlinePin` has amount, severity, enabling tool (`deadline-pin.ts:6-15`) but no detail dialog |
| Lock clears by named phase | partial | partial | no | `clearingPhase` on wire (`protocol.ts:4688`); shown only in integrity desk (`:893`) |
| Faithful preview vs commit numbers | partial | partial | no | Preview details from tool data (`manager.ts:840-854`); commit uses full result |
| "Report a mismatch" path | no | no | no | No such action on the preview panel |

## Gaps

- **The lock never reaches the action card.** `context.guards` (`protocol.ts:4786-4787`, shape `:4682-4694`) is not read by `action-dialog.tsx` or `GameScreen.tsx` except for generic "locked" catalog labels (`GameScreen.tsx:910-925`). There is no banner naming `clearingPhase`, no strike dots, and no list of what still works.
- **The strike meter lives on an operator desk.** `probeLockAttempt` (`integrity-plan.ts:535-550`) and `ProbeFamilyCard` (`integrity-desk.tsx:851-905`) produce the honest "N identical failures · clears PHASE" copy, but only in the Integrity desk. A student opening an action sees none of it.
- **No deadline rail.** `deadline-pin.ts` reduces deadlines for a HUD pin (`GameScreen.tsx:280-281`) with a correct "undated sort last" rule (`:64-81`) and a `late` flag (`:53`), but there is no sorted chip row, no "Harvest by day 40 - 6 days left" and no detail on consequence.
- **The dry-run probe is stale and contradictory.** `probeStatus` returns `'not-published'` unconditionally for `dry-run` (`integrity-plan.ts:574`) and the card says "the server has no dry-run endpoint" (`integrity-desk.tsx:873-878`), while `sessions/manager.ts:797-866` implements exactly such an endpoint. The two surfaces disagree about a trust-critical capability.
- **No "no-change" stamp in the player's words.** The dialog says "Would change: ..." or "Nothing has changed yet" (`action-dialog.tsx:530-536`) and shows a hash digest (`:537-549`), but does not stamp "Preview - nothing has changed on the farm" and does not show the unchanged cards behind it.
- **Faithfulness is unproven.** The preview invokes the tool with `dry_run: true` (`manager.ts:826`) and reads `previewChanges`; the integrity desk's own finding is that no witness is kept (`integrity-plan.ts:646-652`). If a preview disagrees with commit, there is no "Report a mismatch" action.
- **Raw names on previews and results.** `PreviewResult.name` and `code` are engine-level (`protocol.ts:4825-4837`) and are used as list keys and labels in the dialog (`action-dialog.tsx:524-550`); the shared receipt prints raw `call.name` and `call.code` (`game-ui.tsx:546-568`).
- **Locked action hides alternatives.** The catalog "locked" label (`GameScreen.tsx:919-925`) does not say reads and previews still work, which the prompt requires.

## Proposed UX

- **Desk rail with deadlines and lock banner.** Add to `GameScreen` a compact rail above the action area: deadline chips sorted by `nearestDeadline`/`urgentDeadlineCount` (`deadline-pin.ts:68-90`), each reading "Harvest by day 40 - 6 days left" with the consequence on focus; an undated deadline reads "due day 40, days remaining not published". When any `guard.locked` is true (`protocol.ts:4684-4688`), show "This action is locked until {clearingPhase}. {failures} attempts used." and list the still-available reads and previews.
- **Three-strike dots on the action card.** Put a text-labelled indicator ("2 of 3 attempts - one more and this locks") beside the action button. Source it from `context.guards`; when no guard exists say "no failures recorded" rather than showing empty dots. Reuse the wording already proven in `integrity-desk.tsx:885-905`.
- **Preview stage, completed.** Keep the dashed `PreviewPanel` (`game-flows.tsx:39-69`) and add a visible stamp: "Preview - nothing has changed on the farm" with the same bounded inputs as commit. Show the would-be result, cost and warnings from `previewDetails` (`manager.ts:840-854`) and the "before = after" digest as a secondary line, not the headline.
- **Preview/Commit parity.** The commit button repeats the preview's key number (cost, affected count) so both stages agree. Add a "Report a mismatch" action that keeps the inputs and the preview digest in the journal.
- **Non-previewable tools.** Keep the explicit reason (`action-dialog.tsx:516-521`) and leave Commit available with a warning; never a silent disabled button. Link the reason to the dependency it names.
- **Correction of the integrity desk.** Replace the hard-coded `dry-run` -> `not-published` (`integrity-plan.ts:574`) and the "no dry-run endpoint" copy (`integrity-desk.tsx:873-878`) with the truthful state: "Preview runs on an isolated copy; no attempt witness is journaled." This is a frontend copy/plan fix, not an engine change.
- **Keyboard and mode variants.** Escape returns focus to the dialog's first field; Preview and Commit are one Tab apart. Manual shows the same readout in the session bar; the AI cockpit shows each call's result code, lock metadata and whether a dry run was used. No new desk.

## Data and server needs

- Project `context.guards` into the action view so each action card can read `tool`, `failures`, `locked` and `clearingPhase` (`protocol.ts:4682-4694`); today it is a global slice only.
- Extend `DeadlinePin` with a plain-language consequence and a due day, keeping `daysUntil` absent when unknown (`deadline-pin.ts:6-15`, `:37`).
- Publish a preview witness (inputs, digest, result, day) into the journal so "faithful preview" can be audited; the preview already returns the digest (`manager.ts:842-854`).
- Translate `PreviewResult.name`/`code` and `GuardLockView.tool` server-side into plain labels, keeping raw values in a details disclosure.
- Redaction: result codes and tool names are operator diagnostics, not player copy; keep them out of the primary preview and receipt lines.

## Accessibility

- Locks and deadlines are icon plus text plus a date, never colour alone; strike dots have a text equivalent ("2 of 3 attempts").
- The preview panel is announced as "Preview, no changes applied" and is dismissible with Escape; focus returns to the first field.
- Countdowns use tabular figures with units; a missing days-remaining shows "due day 40" without a fabricated number.
- Reduced motion: the preview appears without a zoom and the lock banner does not shake. Sound is opt-in: a soft lock click and a gentle preview whoosh.
- At 360 px deadline chips wrap as one row and the preview result/cost list stacks with no horizontal overflow; strike text is visible at every width. Axe must be clean with the preview stage open.

## Player mental model and learnability

- **Prerequisites:** the student knows actions can fail and some work is due by a day.
- **Likely misconception:** "A lock means I can't do anything" or "Preview is the same as doing it." The banner lists what still works and the no-change stamp is explicit; neither exists today on the action card.
- **First success:** previewing an action, seeing the result, and confirming the farm did not change. This is reachable in the current dialog but unlabelled.
- **Teaching order:** deadline chip -> preview -> commit -> failure -> strike dots -> lock banner -> unlock.
- **Safe practice:** Practice mode; previews are free and locks expire with the phase.

## Usability risks

- **A lock hides what still works** - prevention: the banner lists reads and previews as available; recovery: the locked action links to alternatives.
- **A preview secretly mutates state** - prevention: the panel shows the unchanged cards and a no-change stamp; recovery: a before/after diff is available in the receipt. Today the isolated-copy implementation (`manager.ts:826`) prevents mutation, but the UI does not say so clearly.
- **The lock has no unlocking time** - prevention: `clearingPhase` is displayed when the engine provides it; recovery: otherwise "until the next phase" with the phase name.
- **Trust risk - the preview disagrees with the commit** - prevention: both use the same input snapshot and the preview is labelled as the engine's dry run; recovery: "Report a mismatch" keeps inputs and digest.
- **Preview is disabled with no visible reason** - prevention: the button carries "can't preview - [reason]" and Commit stays available with a warning; recovery: the reason links to the dependency.
- **A missing days-remaining reads as due today** - prevention: an unpublished countdown shows "due day 40"; recovery: the deadline detail states what the engine knows. `deadline-pin.ts:64-81` already gets this right.
- **Trust risk - two surfaces disagree about dry run** - prevention: fix the integrity desk copy to match the working endpoint; recovery: a test asserts the preview endpoint returns a digest without changing live state.

## Emotional experience and pacing

- **Before:** attentiveness - the desk is asking for care; a deadline rail would supply this, the current HUD pin only hints at it.
- **During:** safety while previewing; mild friction at a lock, never punishment.
- **After:** confidence on commit; patience on a lock with a clear reason.
- **Peak and ending:** the peak is a preview that prevents a mistake; the ending is a cleared deadline rail. Remove shame from the lock experience.
- The contradictory integrity copy actively damages trust in an otherwise working safety feature.

## Juice and feedback moments

- **Preview opens** (level 1): the dashed frame draws around the would-be result and the stamp lands; reduced motion: static frame; sound: a soft page turn, opt-in.
- **Lock engages** (level 1): the strike dots fill and the drawer handle turns; reduced motion: static dots and banner; sound: one low click, opt-in.
- **Lock releases** (level 2): the banner clears and the action's button returns; reduced motion: instant return; sound: a short unlocking chime, opt-in.
- Decision surfaces stay at level 1; a lock is friction, never a celebration or a buzzer.

## Open questions

- Should previews count toward the three-strike lock? Today they are isolated and do not.
- Are deadlines a student-facing mechanic or an operator setting? The wire currently treats them as generic unknown entries.
- How much of the lock rule should be explained up front versus learned by encounter?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A locked action names the phase that unlocks it, when the engine provides it.
- [ ] Deadlines are visible before the player acts, with days remaining and the consequence.
- [ ] A dry run returns a faithful preview and leaves live state unchanged.
- [ ] Only tools with `acceptsDryRun` offer a preview and the rest explain why not.
- [ ] Strike dots and the lock banner appear on the action card with a text equivalent.
- [ ] No raw tool name, result code or JSON appears on a player surface; codes live in the details disclosure.
- [ ] The preview is a distinct labelled stage with a no-change stamp and Escape returns focus to the form.
- [ ] The integrity desk copy matches the real preview endpoint - no false "not published" claim.
- [ ] A missing countdown shows "due day 40" or "not published", never zero or "today".
- [ ] A test names dry-run safety: a preview leaves the session state unchanged and post-preview cards match the before state.
- [ ] At 360 px the preview and deadline rail have no horizontal overflow and meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns result codes, lock metadata and the three-strike rule; the UI displays them (`src/farmbench/runner/dispatcher.ts:592`, `:1159`).
- Dry-run support and side-effect freedom are tool properties; the UI offers previews only where `acceptsDryRun` is true (`manager.ts:815-824`).
- Deadline state is engine state; the rail is a view of what the engine publishes.
- A journaled preview witness would need a runner/engine seam; the UI cannot prove faithfulness on its own.
