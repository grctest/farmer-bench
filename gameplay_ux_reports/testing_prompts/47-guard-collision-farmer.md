# Guard-collision farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/47-guard-collision-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity desk already shows guard locks, six probe families, divergence rows and acknowledgeable findings, and the action receipt explains a refusal code beside a state-hash witness; but there is no Collision drill, no four lock chips, no engine-door/dispatcher-door receipt pair, no parity badge and no recovery row.

## What the prompt asks for

- All four guards (round budget, unknown tool, bankruptcy, phase lock) reported on the same call instead of one short-circuiting the rest.
- The direct engine path and the dispatcher path report the same winning code for the same state.
- The rejected call leaves state, ledger and journal unchanged, including nested maps and queues.
- The receipt names the guard that won, not a generic "not found".
- A valid call still succeeds in the next round after the collision.
- A Collision drill card on the Integrity desk with four lock chips, setup controls, and two receipt columns with a parity badge.
- A tool-name picker of real tools plus a deliberate "type a name that does not exist" toggle, with the entered name echoed.
- Lock chips as toggles whose labels state the current value ("Rounds left - 0 of 8", "Phase - Night"), reversible before the attempt, with a reset.
- A bounded mutation form so the call is well-formed apart from the guards under test.
- A preview that names every guard expected to fire and warns that guard order decides the winner.
- An invoke button that reads "Invoke (refused, 4 guards)" rather than a hopeful "Go".
- A state witness: the canonical state hash and ledger total before and after, identical when nothing was applied.
- A divergence card with both codes, the differing field and a link to each code's source.
- A recovery row with the next valid action and its round number.
- An empty state: "No collision has been run yet. Set up two guards or more to begin."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four guards observed on one call | partial | partial | no | Guard state carries only identical-failure locks (`protocol.ts:4128-4143`; `observation.ts:4425-4450`); rounds left appears in the dialog (`action-dialog.tsx:294-297`), and bankruptcy and phase appear only as refusal codes (`language.ts:11-90`) |
| Engine door versus dispatcher door parity | no | no | no | No second call path exists on any player surface; the action dialog invokes one path (`action-dialog.tsx:428-449`) |
| No half-applied mutation | partial | partial | no | The preview shows state hash before/after and "before = after" (`action-dialog.tsx:488-505`); the journal witness records rollback (`integrity-plan.ts:399-427`) |
| Specific winning code | partial | partial | no | Codes are explained in plain language (`language.ts:1-90`; `outcome-banner.tsx:466-548`), but the receipt does not name which guard won |
| Recovery after collision | no | no | no | No recovery row or next-round action is shown after a refusal |
| Collision drill card | no | no | no | The nearest surface is the "Try it - integrity probes" drawer (`integrity-desk.tsx:1880-1949`) with six probe families (`integrity-plan.ts:340-371`), not four guards |
| Lock chips with values | partial | no | no | Guard summary shows tool, failure dots, locked badge and clearing phase (`integrity-desk.tsx:237-279`); no rounds, bankruptcy or phase chips |
| Receipt pair columns with parity badge | no | no | no | Divergence log lists only conflict/rollback/ignored-args rows (`integrity-desk.tsx:1039-1101`); no two-column receipt |
| State witness before/after | partial | partial | no | Preview hash pair (`action-dialog.tsx:488-505`); probe evidence badges print "state before = after" (`integrity-plan.ts:417-425`) |
| Divergence card | partial | no | no | The divergence log names code, day, phase and badges, with no differing field and no link to the code source (`integrity-desk.tsx:1071-1096`) |
| Findings with acknowledge/report | partial | no | no | `FindingsCard` pins probe findings until acknowledged or reported into the journal (`integrity-desk.tsx:1154-1218`) |
| Raw envelope disclosure | no | no | no | The receipt shows the code and its sentence inline (`outcome-banner.tsx:468-548`); there is no "technical detail for support" disclosure |
| Empty state | partial | no | no | The probe drawer says a family with no witness stays untried (`integrity-desk.tsx:1941-1943`); the drill's own copy has no home |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no Collision drill. The Integrity desk's probe drawer is built from past journal entries and dispatcher lock state (`integrity-desk.tsx:1880-1949`; `integrity-plan.ts:435-543`), so a student cannot set up a collision and run it.
- The four guards have no shared surface. `GuardStateView` is only `locks: GuardLockView[]` with tool, failures, locked and clearing phase (`protocol.ts:4128-4143`); rounds left lives in the action dialog (`action-dialog.tsx:294-297`), and bankruptcy and phase only surface as codes after a refusal (`language.ts:11-90`).
- There is no second door to compare against. The receipt renders one call path (`action-dialog.tsx:883-975`), and no route or tool exposes a direct-engine versus dispatcher pair.
- The divergence log is not a divergence card: it lists journal rows with badges and no differing field, no two codes and no source link (`integrity-desk.tsx:1039-1101`).
- Phase lock is shown as a lock chip only when the dispatcher has an identical-failure lock (`integrity-plan.ts:528-543`), so a phase refusal without a prior failure has no chip.
- The state witness is scattered: the preview hash pair is in the action dialog (`action-dialog.tsx:488-505`), the rollback evidence is in probe badges (`integrity-plan.ts:409-413`), and the ledger total is never shown beside the hash.
- Recovery is not designed: after a refusal the receipt offers only "Do another" (`action-dialog.tsx:968-973`), with no next-round valid action or round number.
- The raw envelope has no labelled disclosure, so support detail and the guard catalogue are unreachable from the receipt.
- Findings are generic to integrity probes (`integrity-desk.tsx:1154-1218`) and are not tied to a collision attempt or its parity badge.

## Proposed UX

- **Collision drill card** on the Integrity desk (the desk already exists): a setup strip with four lock-chip toggles, a bounded mutation form, and a two-column receipt area with a parity badge between the columns.
- **Lock chips**: icon, guard name and current value with units ("Rounds left - 0 of 8", "Phase - Night", "Bank - bankrupt", "Tool - does not exist"). Each is reversible until the attempt, with a "reset collision" action.
- **Unknown-tool field**: a picker of real tools plus a "type a name that does not exist" toggle; the entered name is echoed as text.
- **Mutation form**: a tool picker from the valid set and any required number with bounds and a unit, so only the tested guards are wrong.
- **Preview footer**: each expected guard with its current value and the sentence "the first guard in order wins the code"; the primary button reads "Invoke (refused, 4 guards)".
- **Receipt pair**: two columns labelled Engine door and Dispatcher door, each with the winning code, a plain sentence, the guards observed and the state hash before/after; the parity badge sits between them and cannot be dismissed.
- **Divergence card**: when the codes differ, both codes, the differing field and a link to the code that produced each; held until acknowledged.
- **State witness**: one row above the columns showing the canonical state hash and ledger total before and after, with "identical" or the exact delta.
- **Recovery row**: the next valid action with its round number stays on the drill until a valid call succeeds.
- **Empty state**: "No collision has been run yet. Set up two guards or more to begin."
- **Primary flow**: set two locks -> read the expected-guard preview -> invoke -> read both receipts -> compare the parity badge -> acknowledge any divergence -> make the recovery call.

## Data and server needs

- Extend the guard projection beyond identical-failure locks: round budget used and max, bankruptcy verdict, and phase lock with the phase it clears in (`protocol.ts:4128-4143`; `observation.ts:4425-4450`).
- A read-only parity surface that invokes or replays the same mutation through the engine facade and the dispatcher and returns both envelopes, their winning codes and observed guard lists; today neither path is exposed together.
- Canonical state hash and ledger total before and after, from the same witness the journal records (`language.ts:435-436`, `498-502`).
- A guard-order catalogue with each guard's name, plain sentence and precedence, so the drill can explain the winner without asking the student to memorize codes.
- Per-guard observed flags from the runner, not inferred from the final code.
- Keep the raw envelope behind a disclosure; it is support detail, not the lesson.

## Accessibility

- Each guard chip is icon plus name plus value; a winning code is also written as a sentence.
- The receipt pair uses aligned rows and tabular figures, so a code difference is visible without colour.
- Both columns are keyboard reachable as a table navigable cell by cell; the parity badge announces "match" or "divergence" once.
- Reduced motion: no shake on refusal; the receipt appears with the winning code.
- Escape closes the raw envelope disclosure and returns focus to its receipt.
- At 360 px the columns stack Engine above Dispatcher with the parity badge repeated between them, codes wrap instead of truncating, and the state hash is short-form with a copy action.

## Player mental model and learnability

- **Prerequisites:** the student knows a round is a limited resource and that a refusal should leave the farm unchanged.
- **Likely misconception:** "the first error I see is the only problem". The drill shows all four guards were observed and one code won by order.
- **First success:** setting two guards, getting the same specific code from both doors, and seeing the state hash unchanged.
- **Teaching order:** one guard -> two guards on one door -> all four guards -> the second door -> parity -> recovery.
- **Safe practice:** the drill runs on a disposable practice state; nothing here can bankrupt the real farm.

## Usability risks

- **One guard hides the others** - prevention: the receipt lists every guard observed, not only the winner; recovery: the guard catalogue explains the order.
- **A generic code is read as "the tool is broken"** - prevention: the receipt names the winning guard and links to it; recovery: the envelope shows the raw code for support.
- **Trust risk - two doors silently disagree** - prevention: the parity badge is always shown and cannot be dismissed; recovery: the divergence card keeps both codes until acknowledged.
- **Recovery is forgotten after the collision** - prevention: the recovery row stays until a valid call succeeds; recovery: the journal keeps the round number.
- **The invoke button is disabled without a stated cause** - prevention: the footer names the missing setup ("set at least two guards, or choose a tool"); recovery: locks and tool stay as set while the missing item is added.

## Emotional experience and pacing

- **Before:** curiosity and a bit of mischief - let us see what breaks first.
- **During:** tension as the locks stack and the two doors are knocked on.
- **After:** respect when both receipts agree; alertness when they do not.
- **Peak and ending:** the peak is the parity badge turning to match with a specific code; the ending is the successful recovery call. Remove frustration: a divergence is a finding to report, not a dead end.

## Juice and feedback moments

- **Four locks light** (level 1): each chip clicks into place with its value; reduced motion: chips appear lit; sound: none.
- **Receipts match** (level 2): the parity badge settles to a check and the two codes align; reduced motion: static check; sound: one quiet, low note, opt-in.
- **Doors diverge - a finding** (level 3): the badge holds amber with both codes until acknowledged; reduced motion: static held badge; sound: none - it must not feel like a reward.

## Open questions

- Is guard order something a student should ever see, or only the winning code?
- Should the two doors be a drill or an expert audit view behind More tools?
- How do we teach "specific code" without asking a student to memorize a code catalogue?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four guards are observed on one call and the receipt lists them.
- [ ] The engine door and the dispatcher door report the same winning code for the same state.
- [ ] The state hash and ledger total are identical before and after the rejection.
- [ ] The winning code names a guard rather than a generic not-found.
- [ ] A valid call succeeds in the next round after the collision.
- [ ] No raw tool name, JSON or guard code appears alone; each code has a plain sentence and guard name, and raw envelopes sit behind a labelled disclosure.
- [ ] Every lock chip shows its value with units, the tool field is a picker with a deliberate unknown-name toggle, and the state hash is short-form with a copy action.
- [ ] The expected guards and the winning-by-order note are visible before the attempt, and the receipt columns replace the preview after it.
- [ ] The parity badge is permanent and the divergence card holds both codes until acknowledged.
- [ ] Both doors share one receipt grammar; Escape returns focus from the disclosure, and parity is text, never colour alone.
- [ ] At 360 px the receipt columns stack without truncating a code, and an axe scan of the drill reports no serious/critical violations.

## Core dependencies (out of scope)

- Guard order, limits and envelopes are runner authority; the UI displays the winning code and the guards observed.
- Bankruptcy determination belongs to the engine scoring path; the UI shows its verdict.
- Transactional rollback is dispatcher behaviour; the UI can only compare the before and after witness.
- Exposing both call paths for the same mutation is server/runner work, not a UI invention.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
