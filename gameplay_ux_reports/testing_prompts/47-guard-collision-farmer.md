# Guard collision - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/47-guard-collision-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - every refusal already names one guard and a plain-language next step, the round budget is always visible, and both call paths share one ordered guard contract; but there is no Collision drill, no two-door receipt, no parity badge and no state witness, because the envelope's state hash is dropped before it reaches the dashboard and bankruptcy has no player-facing explanation at all.

## What the prompt asks for

- Report all four guards on the same call - round budget, unknown tool, bankruptcy and phase lock - instead of one silently short-circuiting the rest.
- Show the same winning code from the direct engine path and the dispatcher path for the same state.
- Prove no half-applied mutation: state, ledger and journal unchanged, including nested map or queue structures.
- Name the guard that won, not a generic "not found".
- Let a valid call succeed in the next round after the collision.
- A Collision drill card on the Integrity desk with four lock chips, a "spend the last round" control, a fake tool-name field, a "drain the bank" control, a Night toggle, and two receipt columns labelled *Engine door* and *Dispatcher door* with a parity badge between them.
- A state witness: the canonical state hash and ledger total before and after, shown identical when nothing was applied.
- A divergence card: both codes, the differing field, and a link to the code that produced each.
- A recovery row: the next valid action with its round number.
- An empty state: "No collision has been run yet. Set up two guards or more to begin."
- Before commitment: a preview naming every guard it expects to fire and warning that guard order decides the winner.
- After commitment: one winning code per path, the full list of guards observed, and a zero state delta.
- Amber for a path reporting a different code, and amber "not specific" for a generic code.
- Never hide a short-circuited guard, a fallback code, or a nonzero state delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| All four guards observed on one call | no | no | no | The guard contract is ordered and short-circuits: `ROUND_BUDGET_EXHAUSTED -> PAYLOAD_TOO_LARGE -> UNKNOWN_TOOL -> TOOL_NOT_AVAILABLE -> BANKRUPT -> PHASE_NOT_ALLOWED -> LIMIT_REACHED` (`invoke-guards.ts:1-10`); the first trip returns immediately (`dispatcher.ts:1018-1031, 1073-1100, 1101-1118, 1205-1219`) |
| Path parity engine door versus dispatcher door | no | no | no | Both share `invokeToolCore` (`invoke-guards.ts:1-10`): the direct path calls it from scripts (`scripted.ts:1411`) and the dispatcher wraps it with envelopes and idempotency (`dispatcher.ts:924-980`) - but nothing compares the two for a player |
| Specific winning code | partial | partial | partial | The envelope code is exact (`dispatcher.ts:687-740`), and the banner shows one code plus a plain sentence (`outcome-banner.tsx:193-238`); no guard list accompanies it |
| No half-applied mutation witness | no | no | no | The envelope carries `stateHash` and `navCents` (`dispatcher.ts:687-740`), but `ToolEnvelopeSummary` drops them (`protocol.ts:1221-1229`) and `TurnResultView` carries only the turn code and rounds (`:1231-1238`) |
| Session recoverability | partial | partial | no | The next round is usable unless the phase budget closed (`dispatcher.ts:756-790`); the UI shows no recovery row and no round number |
| Four lock chips | no | no | no | No drill component; the Integrity desk covers records, NAV residual, duplicates, collateral, insurance and futures only (`integrity-desk.tsx:190-677`) |
| Two receipt columns and parity badge | no | no | no | No parity surface exists anywhere; "bankrupt" appears nowhere in the frontend |
| State witness hash and ledger total | no | partial | no | State hashes are visible only in the evidence views (`RunDetail.tsx:332-341, 428-433`); the ledger total is not shown in gameplay |
| Divergence card | no | no | no | No component holds two codes side by side |
| Recovery row | no | no | no | The next-step button in the banner opens the enabling tool (`outcome-banner.tsx:221-231`), but no row tracks whether recovery succeeded |
| Empty state | no | no | no | No collision screen exists to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The winning code is shown alone: the banner renders one headline, one explanation and a code line (`outcome-banner.tsx:193-238`), while the guard order contract that decides the winner is documented only in source (`invoke-guards.ts:1-10`).
- Expected refusals are misclassified: `ROUND_BUDGET_EXHAUSTED`, `UNKNOWN_TOOL` and `BANKRUPT` are not in `HELD_CODES` (`outcome-banner.tsx:20-38`), so they read as "That did not go through" rather than "The guard held".
- The state witness is unavailable: `stateHash` and `navCents` are on the envelope (`dispatcher.ts:687-740`) but are stripped by the protocol summary (`protocol.ts:1221-1229`), so the dashboard cannot prove zero delta.
- Bankruptcy is unexplained: `BANKRUPT` is a code only (`dispatcher.ts:1205-1219`), `language.ts:3-30` has no entry for it, and `SessionView` carries no outcome field (`protocol.ts:572-600`).
- The lockout after three identical failing calls (`dispatcher.ts:1073-1088`) is invisible state; `LIMIT_REACHED` falls through to the generic "Limit reached." wording (`language.ts:32-38`).
- Both-door comparison is impossible from the UI: the direct core path is only reachable from scripted runs (`scripted.ts:1411`), and no route exposes a second call path.
- The round budget is visible (`GameScreen.tsx:763`; `office-dialog.tsx:506-513`), but the "one round left" advisory in the envelope (`dispatcher.ts:715-730`) is not rendered as a warning.
- The Integrity desk is a records viewer, not a probe: it has no setup controls, no receipts and no parity badge (`integrity-desk.tsx:190-677`).
- No drill state is persisted: a collision setup cannot be replayed or compared, and the recovery round is not recorded.

## Proposed UX

- **Collision drill** card at the top of the Integrity desk with four lock chips (rounds, tool name, bankruptcy, phase), each showing its current value and active state with an icon plus a word.
- **Setup controls**: "Spend last round", an unknown-tool field with a picker, "Drain the bank", and a Night toggle; each control explains what it lights.
- **Two-door receipts**: *Engine door* and *Dispatcher door* columns with aligned rows - winning code, guards observed, state hash, NAV, ledger total - and a parity badge between them reading "match" or "divergence".
- **State witness** footer: hash and ledger total before and after, with a single "unchanged" check when identical and an amber delta row when not.
- **Divergence card**: only when the doors disagree, holding both codes, the differing field and a link to each code's explanation.
- **Recovery row**: the next valid action, its round number, and a check that the following call succeeded.
- **Empty state**: "No collision has been run yet. Set up two guards or more to begin."
- **Primary flow**: open the drill -> light two or more locks -> confirm the attempt with a preview of expected guards -> read both receipts -> acknowledge a divergence or accept a match -> make one valid call next round.

## Data and server needs

- Carry `stateHash`, `navCents` and the round counters from the envelope into `ToolEnvelopeSummary` or a new drill-only receipt view (`protocol.ts:1221-1229`).
- Add a read-only drill route that invokes the same mutation through `invokeToolCore` and `invokeTool` on a disposable session and returns both envelopes plus the before/after hashes.
- Publish the guard list observed with each envelope, not only the winning code (`invoke-guards.ts:1-10` contract).
- Expose the bankruptcy reason and outcome in `SessionView` (`protocol.ts:572-600`) so the bank lock has a player-facing sentence.
- Persist the drill setup and results per session for replay and comparison.
- Keep `redactSeeds` (`observation.ts:77`): hashes and codes are safe, seeds are not.

## Accessibility

- Each lock chip is icon plus name plus value; the winning code is also written as a sentence.
- The receipt pair uses aligned rows and tabular figures, so a code difference is visible without colour.
- Both columns are keyboard reachable, and the parity badge announces "match" or "divergence" to a screen reader.
- The state hash is copyable as text and never rendered as colour-coded noise.
- Reduced motion: no shake on refusal; the receipt appears with the winning code.
- The divergence card traps no focus: Escape returns to the drill row that opened it.

## Player mental model and learnability

- **Prerequisites:** a round is a limited resource and a refusal should leave the farm unchanged.
- **Likely misconception:** "the first error I see is the only problem" - the drill shows all four guards observed and one code winning by order.
- **First success:** setting two guards, getting the same specific code from both doors, and seeing the state hash unchanged.
- **Teaching order:** one guard -> two guards on one door -> all four guards -> the second door -> parity -> recovery.
- **Safe practice:** the drill runs on a disposable practice state; nothing there can bankrupt the real farm.

## Usability risks

- **One guard hides the others** - prevention: the receipt lists every guard observed, not only the winner; recovery: the guard catalogue explains the order.
- **A generic code is read as "the tool is broken"** - prevention: the receipt names the winning guard and links to it; recovery: the envelope shows the raw code for support.
- **Trust risk - two doors silently disagree** - prevention: the parity badge is always shown and cannot be dismissed; recovery: the divergence card keeps both codes until acknowledged.
- **Recovery is forgotten after the collision** - prevention: the recovery row stays until a valid call succeeds; recovery: the journal keeps the round number.

## Emotional experience and pacing

- **Before:** curiosity and a bit of mischief - let us see what breaks first.
- **During:** tension as the locks stack and both doors are knocked on.
- **After:** respect when both receipts agree; alertness when they do not.
- **Peak and ending:** the peak is the parity badge turning to *match* with a specific code; the ending is the successful recovery call. Remove frustration - a divergence is a finding to report, not a dead end.

## Juice and feedback moments

- **Four locks light** (level 1): each chip clicks into place with its value; reduced motion: chips appear lit; sound: none.
- **Receipts match** (level 2): the parity badge settles to a check and the two codes align; reduced motion: static check; sound: one quiet, low note, opt-in.
- **Doors diverge - a finding** (level 3): the badge holds amber with both codes until acknowledged; reduced motion: static held badge; sound: none - this must not feel like a reward.

## Open questions

- Is guard order something a student should ever see, or only the winning code?
- Should the two doors be a drill or an expert audit view behind More tools?
- How do we teach "specific code" without asking a student to memorise a code catalogue?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four guards are observed on one call and the receipt lists them.
- [ ] The engine door and the dispatcher door report the same winning code for the same state.
- [ ] The state hash and ledger total are identical before and after the rejection.
- [ ] The winning code names a guard rather than a generic not-found.
- [ ] A valid call succeeds in the next round after the collision.

## Core dependencies (out of scope)

- Guard order, limits and envelopes are runner authority (`invoke-guards.ts:1-10`; `dispatcher.ts:1008-1240`); the UI displays the winning code and the guards observed.
- Bankruptcy determination belongs to the engine scoring path; the UI shows its verdict.
- Transactional rollback is dispatcher behaviour; the UI can only compare the before and after witness.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The winning code is shown alone: the banner renders one headline, one explanation and a code line (`outcome-banner.tsx:193-238`), while the guard order contract that decides the winner is documented only in source (`invoke-guards.ts:1-10`).
  - Expected refusals are misclassified: `ROUND_BUDGET_EXHAUSTED`, `UNKNOWN_TOOL` and `BANKRUPT` are not in `HELD_CODES` (`outcome-banner.tsx:20-38`), so they read as "That did not go through" rather than "The guard held".
  - The state witness is unavailable: `stateHash` and `navCents` are on the envelope (`dispatcher.ts:687-740`) but are stripped by the protocol summary (`protocol.ts:1221-1229`), so the dashboard cannot prove zero delta.
  - Bankruptcy is unexplained: `BANKRUPT` is a code only (`dispatcher.ts:1205-1219`), `language.ts:3-30` has no entry for it, and `SessionView` carries no outcome field (`protocol.ts:572-600`).
  - The lockout after three identical failing calls (`dispatcher.ts:1073-1088`) is invisible state; `LIMIT_REACHED` falls through to the generic "Limit reached." wording (`language.ts:32-38`).
  - Both-door comparison is impossible from the UI: the direct core path is only reachable from scripted runs (`scripted.ts:1411`), and no route exposes a second call path.
  - The round budget is visible (`GameScreen.tsx:763`; `office-dialog.tsx:506-513`), but the "one round left" advisory in the envelope (`dispatcher.ts:715-730`) is not rendered as a warning.
  - The Integrity desk is a records viewer, not a probe: it has no setup controls, no receipts and no parity badge (`integrity-desk.tsx:190-677`).
  - No drill state is persisted: a collision setup cannot be replayed or compared, and the recovery round is not recorded.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
