# Concurrent-rollback snapshot - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, leaning toward not supported on the player surface. The server does publish the raw material: a batch row carries `rolledBack`, `dedupeOutcome`, a before/after state hash and before/after NAV (`src/_elysia/app/src/protocol.ts:4790-4810`), and `RunDetail` renders a committed-snapshot table, a state-invariant verdict with an honest "not published" branch, and a ledger-balanced badge (`src/_astro/src/islands/RunDetail.tsx:857-879, 930-984`). What is absent is the entire experience the prompt asks for: there is no Session Console for two contending sessions, no seam checklist, no rollback result reading "restored N of N", no monotonic counter row, no transcript diff and no labelled failure probe. The player can inspect a run after the fact; they cannot see a batch fail and be shown that the farm was put back exactly.

## What the prompt asks for

- **Disclose the risk:** session limits, failing-batch risk and the seams a snapshot covers before calls are issued.
- **Restore every seam:** identity, counters, failure counts, locked calls, idempotency envelopes, transcript, grid and store checkpoint.
- **Keep the lock:** strikes and locked calls stay monotonic so a 3-strike lock survives a restore.
- **Copy, don't alias:** the grid is deep-copied and the rollup cache cleared.
- **Keep the transcript:** no line lost or duplicated by the rollback.
- **Show evidence:** restored state equals the pre-batch snapshot except for intentional monotonic counters.
- **Surfaces:** Session Console, seam checklist, rollback result, monotonic counter row, transcript diff, Integrity rollback evidence.
- **Feedback:** batch preview names seams and kept strikes before Start; the result stays on the console until dismissed.
- **Honest states:** a skipped seam is a finding; an unpublished before/after says "unavailable", never "restored".
- **Accessibility:** keyboard seam list with Enter/Escape, tabular counters, text-first diff, stacked cards at 360 px, 44 px targets.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two session cards with calls/limit and strikes | no | partial | partial | The Runs page is a run table, not a session console (`src/_astro/src/islands/RunsScreen.tsx:66-177`); Play and AI show one session's status only (`src/_astro/src/islands/PlayScreen.tsx:483-507`; `src/_astro/src/islands/AIScreen.tsx:118-`) |
| Batch preview naming seams and kept strikes | no | no | no | The generic Review step shows tool inputs and a dry-run digest, not a seam plan (`src/_astro/src/components/game/action-dialog.tsx:474-506, 516-556`) |
| Seam checklist with restored/skipped per seam | no | no | no | No seam vocabulary exists in the client; `RunDetail` offers an invariant verdict only (`src/_astro/src/islands/RunDetail.tsx:857-879`) |
| Rollback result "restored N of N" | no | no | partial | A per-row `rolledBack` boolean is published (`src/_elysia/app/src/protocol.ts:4807-4810`) but is not rendered as a result anywhere |
| Monotonic counter row (before/after/expected) | no | no | no | `GuardStateView` lists per-tool failure counts and lock state (`src/_elysia/app/src/protocol.ts:4682-4694`), rendered as a guard summary (`src/_astro/src/components/game/integrity-desk.tsx:228-255`), with no before/after across a restore |
| Transcript diff: lost/duplicated lines and final length | no | no | partial | The replay panel lists frames and an inspector (`src/_astro/src/islands/RunDetail.tsx:390-512`); no line-level diff is computed or shown |
| Grid deep-copy and rollup-cache check | no | no | no | RunDetail prints grid status as field/record counts (`src/_elysia/app/src/protocol.ts:240-243`; `src/_astro/src/islands/RunDetail.tsx:234`) with no copy-vs-alias verdict |
| "Unavailable" seam value instead of zero | partial | no | no | The "Not published" pattern exists in Integrity (`src/_astro/src/components/game/integrity-desk.tsx:300-308`) but no seam cell uses it |
| Failure probe labelled as a test | partial | no | no | The Integrity "Try it" dialog offers probe families (`src/_astro/src/components/game/integrity-desk.tsx:1923-1987`) but has no batch/fail probe |
| Committed snapshots inspected | partial | no | partial | A captioned table of seq/tick/clock/state hash (`src/_astro/src/islands/RunDetail.tsx:930-966`) |
| State invariant verdict | partial | no | partial | "State invariant verdict: not published (no snapshot to check)" / pass / rejected with error (`src/_astro/src/islands/RunDetail.tsx:857-879`); the engine does not publish per-boundary pass rows |
| Ledger balance after the batch | partial | no | partial | A `ledger balanced` badge and posting count (`src/_astro/src/islands/RunDetail.tsx:971-984`) |
| Guard/strike state visible | partial | no | partial | `GuardSummary` lists locked tools and counts (`src/_astro/src/components/game/integrity-desk.tsx:228-255`) |
| Skip seam shown as a finding | partial | no | no | `FindingsCard` holds open findings with Acknowledge/Report (`src/_astro/src/components/game/integrity-desk.tsx:1153-1212`), not wired to restore results |
| Accessible keyboard seam list and 360 px cards | no | no | no | No seam list exists; RunDetail uses wide tables (`src/_astro/src/islands/RunDetail.tsx:930-966`) |

## Gaps

- **[Critical] There is no Session Console.** The Runs page lists runs with status, profitability and manifest/archive/card badges (`RunsScreen.tsx:66-177`), not two live sessions with `calls used / limit`, strikes and "batch in progress". A player cannot even see a concurrent session, let alone a rollback.
- **[Critical] `rolledBack` is published but never shown.** The tool envelope carries `rolledBack?: boolean`, `dedupeOutcome: 'fresh' | 'cached' | 'conflict'`, `stateHashBefore` and `navCentsBefore` (`protocol.ts:4796-4810`), yet the decision trace reduces a turn to humanized tool names, domains and error counts (`decision-trace-panel.tsx:78-150, 350-410`) and the receipt stage renders top-level detail primitives (`action-dialog.tsx:984-1012`). A failed batch with a successful rollback is invisible.
- **[Critical] No seam checklist or "restored N of N" result.** There is no seam field anywhere in `TurnContext` or the client views (`protocol.ts:4723-4788`). RunDetail's invariant verdict is a single yes/no with an explicit note that per-boundary pass rows are not published (`RunDetail.tsx:875-878`), which is honest but cannot answer the prompt's nine seams.
- **[High] No monotonic counter or transcript evidence.** `GuardLockView` has `failures`, `locked` and `clearingPhase` (`protocol.ts:4683-4689`) but no before/after across a restore. The replay inspector shows frames, tick, day, phase and a state hash (`RunDetail.tsx:418-463`) but no line-level transcript diff or final length against a limit.
- **[High] No grid alias or rollup-cache check.** Grid status is a pair of counts (`protocol.ts:240-243`; `RunDetail.tsx:234`). A deep copy versus an alias is a server-side invariant that is not projected, so the UI cannot prove "copy, don't alias".
- **[Medium] The failure probe is not a batch probe.** The Integrity "Try it" dialog offers probe families built from journal wire witnesses and dispatcher guard state (`integrity-desk.tsx:1923-1987`), but it explicitly says an intentionally invalid order cannot be submitted server-side (`integrity-desk.tsx:310-315`), so there is no labelled way to force a failure.
- **[Medium] Findings and rollback are not connected.** `FindingsCard` and the report action are clipboard/local-storage based (`integrity-desk.tsx:1153-1212, 1298-1305`), so a skipped seam cannot become a durable finding with a reference.
- **[Medium] Session status vocabulary is generic.** Play and AI show `status`, `day`, `phase`, rounds and autonomy label (`PlayScreen.tsx:483-507`); there is no "holding the lock", "waiting", "failed", "rolled back" language.

## Proposed UX

- **Session Console on the Runs page.** Reuse the existing runs table shell (`RunsScreen.tsx:66-177`) for a two-card console: session label, calls used/limit, strikes, lock holder and a "batch in progress" word. The other session's row shows "waiting for lock". No new desk; this extends Runs.
- **Batch preview before Start.** Reuse the ActionDialog Review stage (`action-dialog.tsx:474-506`) with a batch-specific block: "This batch will snapshot 9 seams. A failure restores them. Strikes 1 -> 2 kept." Start stays disabled until the preview is shown.
- **Failure probe as a labelled test.** Add a clearly marked "Fail probe" control in the console, styled as a test, with a call index; the confirmation states that it will fail and roll back. The existing "Try it" dialog (`integrity-desk.tsx:1923-1987`) is the pattern to follow, but the probe needs a server path the current Integrity dialog says does not exist (`integrity-desk.tsx:310-315`).
- **Rollback result on the console.** A result card stays until dismissed: "Batch failed at call 4. Restored 9 of 9 seams. Strikes 1 -> 2 (kept)." It links to a seam checklist built from a server-published list, each row `restored / skipped / unavailable` with before and after values.
- **Monotonic counter row.** A three-column table for strikes and locked calls: before, after, expected, with a "kept" word and a finding if any value decreased. This reuses the guard summary's data (`integrity-desk.tsx:228-255`) plus a published before value.
- **Transcript diff.** A text-first view with line numbers, a "lost 0 / duplicated 0" line and final length against the engine's limit; no colour-only highlights. Reuse the replay panel's frame list (`RunDetail.tsx:390-512`) as the entry point.
- **Integrity rollback evidence.** Extend the Findings flow (`integrity-desk.tsx:1153-1212`) so a skipped seam or a non-monotonic counter becomes an open finding with a reference, and the report action posts instead of only copying (`integrity-desk.tsx:1298-1305`).
- **Plain copy and empty state.** "put back" and "kept" before "restore" and "monotonic"; "No concurrent sessions yet. Start a second session to see the console."

## Data and server needs

- Keep `rolledBack`, `dedupeOutcome` and before/after hashes from `ToolEnvelopeSummary` (`protocol.ts:4796-4810`) as the settlement source; the client must not infer a rollback from a hash change.
- A new `RollbackResultView` is needed: `restoredCount`, `totalSeams`, `seams[]` with `id`, `label`, `state: restored|skipped|unavailable`, `before`, `after`, `reason`, `monotonic: boolean`, plus `transcriptBefore`, `transcriptAfter`, `transcriptLimit`, `lostLines`, `duplicatedLines` and `gridCopied`/`cacheCleared` verdicts.
- The nine seams (identity, round/reflection counters, failure counts, locked calls, idempotency envelopes, transcript length, grid, store checkpoint) are engine-owned; the UI can only list what the engine publishes. Missing values must be `unavailable`, never zero (`integrity-desk.tsx:300-308`).
- Strike before/after needs a published pre-batch snapshot of `GuardStateView` (`protocol.ts:4682-4694`); current guard state is live only.
- A fail-probe endpoint and a rollback-evidence export with a reference are server capabilities; the current Findings report is clipboard-only (`integrity-desk.tsx:1298-1305`).
- Redaction: session and transcript ids are internal; show a short human label plus a copyable reference, never operator tokens or prompt bodies.

## Accessibility

- The seam checklist is a semantic list (`ul`/`li`) with Enter opening a row's before/after and Escape returning focus to that row; the compare view closes with Escape and a Close button and returns focus to Compare. No such path exists today - the closest is the replay slider (`RunDetail.tsx:426-463`).
- Counters use `tabular-nums` with units (`ticks`, `lines`, `seams`) and a word: "kept", "restored", "skipped". Today guard counts are bare numbers (`integrity-desk.tsx:243-250`).
- The transcript diff is text-first with line numbers, not colour-only highlights; the seam rows carry icon + word, never colour alone.
- Reduced motion: rollback is a static checklist, not a spinner; the console keeps old data with a "rolling back" word. Juice stays at level 0-1 in evidence surfaces (`src/_astro/src/game/juice.ts:6-16`).
- At 360 px the checklist and counter rows stack name over value with no horizontal scroll; Compare and Export are 44 px targets. RunDetail's wide tables (`RunDetail.tsx:930-966`) are not the model to copy. Axe cleanliness is `unverified static` until run.
- Focus must not move because an SSE batch event arrives; results are announced politely through the existing live-region pattern in the toaster (`src/_astro/src/components/common/toaster.tsx`).

## Player mental model and learnability

- **Prerequisites:** the student knows a batch can fail halfway and that a snapshot can put things back; the replay panel already teaches that a run has frames and hashes (`RunDetail.tsx:418-463`).
- **Likely misconception:** "rollback means nothing happened." The monotonic counter row is the correction: the strike goes 1 -> 2 and is kept.
- **First success:** a labelled fail probe that returns all nine seams restored with the strike kept, visible on one console card.
- **Teaching order:** two sessions -> batch preview -> failure -> seams -> counters -> transcript -> export.
- **Safe practice:** Practice mode exists at session start (`PlayScreen.tsx:501-507`); the fail probe should be gated to a practice run and labelled as a test, since a real batch failure is consequential.

## Usability risks

- **A half-posted row survives unnoticed** - prevention: "restored N of N" with the full seam list and a before/after value per row; recovery: compare the two snapshots. Today there is only a single invariant verdict (`RunDetail.tsx:857-879`).
- **A strike is rolled back** - prevention: the monotonic counter row with before/after/expected; recovery: file the finding. Today guard state has no before value (`protocol.ts:4683-4689`).
- **Grid aliasing leaks state** - prevention: a published deep-copy verdict; recovery: report the field path. Today grid status is two counts (`protocol.ts:240-243`).
- **Trust risk: a "restored" badge that skips a seam** - prevention: N of N plus an explicit `skipped` row with a reason; recovery: open the skipped seam. Today no seam list exists.
- **The compare dialog traps focus** - prevention: Escape, Close and focus return to Compare; recovery: the diff is also exportable. No compare dialog exists for rollback today.
- **A missing seam value reads as zero** - prevention: "unavailable" in before or after; recovery: the export keeps both values and the gap (`integrity-desk.tsx:300-308`).
- **Two sessions are assumed to share strikes** - prevention: an explicit per-session/shared policy word on the console; recovery: the counter row names which session kept what. The current guard view has no session dimension (`protocol.ts:4682-4694`).

## Emotional experience and pacing

- **Before:** alert - two writers on one farm is a risk; the console discloses it before Start.
- **During:** tense attention on the failing batch, with calm at the decision point (juice level 1 maximum).
- **After:** steady when the rollback restores and the lock survives; the result card is the release beat.
- **Peak and ending:** the peak is "Restored 9 of 9, strikes kept"; the ending is an evidence bundle with no skipped seam and no unsent finding. Remove the fear of a silently corrupted farm.

## Juice and feedback moments

- **Rollback completes** (level 2): the seam checklist closes with "Restored 9 of 9" and a static stamp; reduced motion: static list; sound: one low note, opt-in.
- **Strike kept** (level 1): the counter row holds its value with a "kept" word; reduced motion: same; sound: none.
- **Evidence bundle clean** (level 3): a stamped report with the seam and counter summary; reduced motion: static stamp; sound: quiet completion, opt-in. In AI cockpit and Manual this is capped at level 0-1 (`juice.ts:6-16`).

## Open questions

- Should players ever run two sessions, or is this strictly an operator view? The Runs page is run-oriented (`RunsScreen.tsx:66-177`), and the prompt itself asks this.
- How much seam detail is useful before it becomes noise - nine rows, or a summary with a disclosure? RunDetail already hides per-boundary detail behind a single note (`RunDetail.tsx:875-878`).
- What is the right strike policy across two sessions - shared or per session? `GuardStateView` has no session field (`protocol.ts:4692-4694`).
- Does a labelled fail probe teach rollback better than a naturally failing batch, or does it make failures feel theatrical?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Unmet** - there is no console or seam vocabulary.
- [ ] Every irreversible or expensive action has a preview and confirmation. **Unmet** - no batch preview names seams or kept strikes.
- [ ] The result is visible in the journal/inbox and inspectable. **Partial** - snapshot and invariant views exist (`RunDetail.tsx:857-879, 930-966`), but no rollback result is journalled.
- [ ] A failing batch restores every listed mutable seam. **Unmet on the surface** - no seam list is published.
- [ ] Failure counts and locked calls never decrease across a restore. **Unmet** - no before/after guard values (`protocol.ts:4682-4694`).
- [ ] The result reads "restored N of N" and lists every skipped seam with a reason. **Unmet**.
- [ ] The monotonic counter row shows before, after and expected for strikes and locked calls. **Unmet**.
- [ ] The transcript diff reports lost and duplicated lines and the final length against the limit. **Unmet** - replay shows frames only (`RunDetail.tsx:390-512`).
- [ ] An unpublished seam value reads "unavailable", never zero. **Partial** - the pattern exists elsewhere (`integrity-desk.tsx:300-308`).
- [ ] A skipped seam becomes a finding with a reference. **Unmet** - Report is clipboard-only (`integrity-desk.tsx:1298-1305`).
- [ ] The seam checklist is keyboard-operable with Enter/Escape and stacks at 360 px with 44 px targets. **Unmet** - no checklist.
- [ ] A test would fail if a strike count decreased across a restore. **Unmet on the client** - no assertion against a published before/after.

## Core dependencies (out of scope)

- Session snapshot/restore, semaphore ordering, grid deep-copy, rollup-cache clearing and invariant checks are engine authority; the UI displays seam results only.
- Transcript trimming limits are engine-owned; the diff compares against them rather than choosing a limit (`protocol.ts:253-278` supplies frames, not lines).
- The 3-strike lock and clearing phase are engine-owned (`protocol.ts:4683-4689`); the UI never changes a strike count.
- A fail-probe endpoint and a rollback-evidence export with a reference are server capabilities not present today (`integrity-desk.tsx:310-315, 1298-1305`).
- Any seam value the engine does not publish keeps an honest "unavailable" state instead of a UI estimate (`integrity-desk.tsx:300-308`).
