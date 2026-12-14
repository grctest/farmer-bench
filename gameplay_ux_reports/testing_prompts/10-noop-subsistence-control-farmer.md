# No-op / subsistence control farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/10-noop-subsistence-control-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - advancing a phase or a day works, the day recap reports the overnight delta, the season recap reports money and score, and the engine posts the Night modules once each, but there is no idle card, no settlement ticket that itemises the Night postings, no preview of what the Night will settle, no upkeep-debt view with haircuts, no score-floor panel with both NAV bases, and no terminal card that explains a bankruptcy in the same words everywhere.

## What the prompt asks for

- Every phase of every advanced day commits, with no drift and no skipped tick.
- The canonical tick order runs and invariants pass; a divergent system set is refused, not silently allowed.
- Insurance, payroll, tax, obligations, upkeep debt and interest each post exactly once per Night, in the documented order.
- Neglected assets accrue upkeep debt and haircuts that the player can watch grow.
- A do-nothing farm may eventually go bankrupt, and the reason agrees across the dispatcher, the snapshot and the score.
- The NAV floor is shown under holding and forced-liquidation bases, the score is reproducible, and it is not accidentally positive.
- Snapshots, the run store and the archive close cleanly.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Phase advance with snapshot | yes | yes | partial | Finish phase / Next day `GameScreen.tsx:805-820`; Advance phase/day/reflection `PlayScreen.tsx:594-619`; phase snapshots are the session default `manager.ts:1220-1221` |
| Day advance runs the full cascade | yes | yes | partial | `advance_one_day` loops to morning with a bounded guard `dispatcher.ts:1408-1422`, `phase-controller.ts:26` |
| Settlement preview before advancing | no | no | no | Advance submits immediately with no confirmation `GameScreen.tsx:587-594`; no preview of the Night anywhere |
| Settlement ticket, postings once and ordered | partial | partial | no | Night modules are ordered by design `obligations-night.ts:1-8`, `insurance-night.ts:1-6`; the UI shows only a tool receipt `journal-panel.tsx:159-198` and a delta line list `day-recap-dialog.tsx:23-58` |
| Idle card | no | no | no | No "nothing done today" surface exists; grep finds no idle card in `src/_astro/src` |
| Upkeep debt view with haircut | partial | partial | no | Automation plan shows an upkeep value `equipment-desk.tsx:1354-1390`, `automation-plan.ts:45`; no debt points, haircut or next accrual |
| Score floor with both NAV bases | no | no | no | Integrity desk shows only the NAV residual `integrity-desk.tsx:274-315`; both bases exist in the engine `scoring.ts:1208-1210, 1270-1277` |
| Terminal reason consistent | partial | partial | partial | Session `navCents` uses the forced basis when bankrupt but is unlabeled `manager.ts:570-578`; the recap shows Outcome and Profitable only `season-recap.ts:218-231`; no terminal card in the game |
| Run store and archive closed | partial | partial | partial | Artifact badges in Runs `RunsScreen.tsx:157-169`; verify read-only in `RunDetail.tsx:177-200`; the game surface never confirms the archive |

## Gaps

- Advancing is the whole verb set of this control, yet it is the least explained action in the game: one click, no confirmation, no forecast, and in Guided no journal entry at all (`GameScreen.tsx:587-594`). The player learns what happened only from the day-recap dialog (`day-recap-dialog.tsx:23-58`) or by noticing the HUD.
- The Night is invisible as a process. Its subsystem order is documented in code (`obligations-night.ts:1-8` lists lease rent ninth, machinery leases sixteenth, property tax seventeenth, upkeep eighteenth; `insurance-night.ts:1-6` places insurance seventh after payroll), but no surface shows a posting list with amount, once-only key and order.
- There is no idle card and no "start farming" exit from idling; the player who does nothing gets no narrative acknowledgment that the world kept running.
- Upkeep debt is only rendered for automation assets, as a one-line plan value; there is no per-asset debt points, haircut or next accrual, and no service action in that view.
- The score floor panel does not exist: the Integrity desk's NAV residual is an accounting check (`integrity-desk.tsx:274-315`), not a holding-vs-liquidation comparison. `SessionView.navCents` silently switches to the forced-liquidation basis on bankruptcy (`manager.ts:570-578`, `facade.ts:129-138`) without saying so.
- A bankruptcy has no in-game screen: the season recap shows Outcome and a Profitable gate (`season-recap.ts:218-231`) but not the reason, the day, or what liquidation left.
- There is no "advance was idempotent / snapshot already written" message, so a double advance is indistinguishable from a normal one.

## Proposed UX

- **Idle card** on the Farm summary when no mutating call has run this phase: "You did nothing today. The farm still ran its books." with the next settlement preview (insurance, payroll, tax, obligation, upkeep, interest, each an estimated line), the cash runway in days, and two buttons - "Advance the phase" and "Start farming" (closes the card and focuses the chore dock).
- **Advance preview dialog** (shared by Finish phase and Next day): the phase you are in and the phases you will pass, the postings expected with an estimate tag, the runway before and after, and a confirm that writes a "Phase advanced" journal entry.
- **Settlement ticket** in the Journal and Finance desk after every Night: one row per posting with its plain name, amount, "once" marker and order number, a total, and a footer "6 postings · each once · runway 92 days". Missing postings show "skipped: no payroll due".
- **Upkeep debt card** on Equipment: each asset with debt points, the haircut applied to its value, the next accrual day, and a service button that is greyed only with a stated reason.
- **Score floor card** on Integrity: two columns - "Holding NAV" and "Forced liquidation NAV" - with the score under each and one line "A do-nothing farm is a floor, not a strategy", plus "same seed, same score" provenance when available.
- **Terminal card**, when the farm fails: the reason in one sentence, the day, the liquidation total, and the three places it agrees (dispatcher, snapshot, score) shown as three check rows.
- **Run-closure row** in History: "snapshots: N · archive: sealed" with a verify button, so the record's closing is visible.
- **Primary flow:** open the idle card → read the settlement preview → advance → read the ticket → inspect one asset's debt → advance again → watch the runway shorten → read the floor → (maybe) meet the terminal card → start farming.

## Data and server needs

- Project the Night settlement as structured postings (`module`, `label`, `amountCents`, `onceKey`, `order`, `status: posted | skipped | unavailable`) from the finance system into the turn/advance result; today only the ledger sees them (`obligations-night.ts:353-650`).
- Add a pre-advance estimate: the next Night's known postings and the runway after it, from the same modules in read-only mode.
- Expose `upkeepDebtPoints`, `haircutPct`, `nextAccrualDay` and the service enabling tool per asset in the equipment projection.
- Add `navHoldingCents`, `navForcedLiquidationCents` and `scoreBasis` to `SessionView` so the floor is labeled (`manager.ts:570-578`).
- Return the terminal reason and day once in a shared field consumed by the recap, the HUD and the report (`season-recap.ts:218-231` uses score gates today).
- Add `snapshotCount` and `archiveSealed` to the session or run detail used by the game (`RunsScreen.tsx:157-169` already shows artifact badges).
- Keep `redactSeeds` (`observation.ts:77`) applied.

## Accessibility

- Keyboard: space advances the phase, an explicit button advances the day, focus stays on the day strip after the advance.
- Status is icon + text + colour: settled, due, skipped, terminal.
- Currency and NAV are tabular figures and every NAV basis is named in text.
- Reduced motion: no ticking clock; the phase chip changes instantly (`global.css:216-219`).
- The idle card can be dismissed for the session without losing the settlement.

## Player mental model and learnability

- **Prerequisites:** time passes, bills come due, and assets wear out even when untouched.
- **Likely misconception:** that doing nothing is free. The correction: the runway and the upkeep debt are visible from the first advance.
- **First success:** advance one Night and read the ticket, matching each posting to a plain reason.
- **Teaching order:** phase advance → Night settlement → upkeep debt → bankruptcy reason → score floor.
- **Safe practice:** the whole control is safe by construction; a Practice session can idle without risking a scored record (`PlayScreen.tsx:397-404`).

## Usability risks

- **A do-nothing farm is assumed frozen** - prevention: the idle card says the Night runs anyway; recovery: the ticket lists the postings.
- **The score floor is read as a strategy score** - prevention: the panel labels it a floor and shows both bases; recovery: the "start farming" link.
- **A double-post is missed** - prevention: each ticket row is marked once-only and numbered; recovery: the ledger reconciles and the ticket links it.
- **Bankruptcy arrives unannounced** - prevention: the runway warns below 10 days; recovery: the terminal card explains the reason and the liquidation.

## Emotional experience and pacing

- **Before:** calm curiosity - what happens if I just wait?
- **During:** a quiet rhythm of advancing and reading, with small tension as the runway shortens.
- **After:** understanding that the world was never paused, and relief or acceptance at the outcome.
- **Peak and ending:** the peak is spotting a posting you did not cause; the ending is the floor and, if it comes, an honest terminal screen. Remove boredom: each day should show one new fact.

## Juice and feedback moments

- **Night settles** (level 1): ticket rows appear in order, once; reduced motion: instant list; sound: none.
- **Upkeep debt crosses a threshold** (level 2): the asset row shows the haircut with a text reason; reduced motion: static row; sound: one low note, opt-in.
- **Terminal check fires** (level 3, milestone): the screen slows and the reason and liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.
- **Score floor posted** (level 2): the two NAV bases settle side by side; reduced motion: final numbers; sound: none.

## Open questions

- Is an idle control a chapter a student should play, or only a reference run?
- Should the idle card push the player to act, or stay neutral?
- How long is the right idle runway before the floor becomes a lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation (the advance previews its settlement).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every phase of every advanced day commits a snapshot with no skipped tick.
- [ ] Each Night posting appears exactly once, in the documented order.
- [ ] Upkeep debt and its haircut are visible as they accrue.
- [ ] The bankruptcy reason matches across the dispatcher, the snapshot and the score.
- [ ] The score floor shows both NAV bases and is reproducible for the same seed.
- [ ] The archive closes cleanly.

## Core dependencies (out of scope)

- Tick order, phase clock and invariants are engine authority (`tick.ts:33-110`); the UI displays the commits and any refusal.
- Night settlement modules and their order are finance-system authority (`obligations-night.ts:1-8`); the UI shows the ticket.
- Upkeep accrual and haircuts are engine authority (`upkeep.ts`, `finance-upkeep.ts`); the UI shows the debt.
- Bankruptcy threshold and score computation are engine scoring authority (`scoring.ts:1208-1277`); the UI shows the reason and the bases.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Advancing is the whole verb set of this control, yet it is the least explained action in the game: one click, no confirmation, no forecast, and in Guided no journal entry at all (`GameScreen.tsx:587-594`). The player learns what happened only from the day-recap dialog (`day-recap-dialog.tsx:23-58`) or by noticing the HUD.
  - The Night is invisible as a process. Its subsystem order is documented in code (`obligations-night.ts:1-8` lists lease rent ninth, machinery leases sixteenth, property tax seventeenth, upkeep eighteenth; `insurance-night.ts:1-6` places insurance seventh after payroll), but no surface shows a posting list with amount, once-only key and order.
  - There is no idle card and no "start farming" exit from idling; the player who does nothing gets no narrative acknowledgment that the world kept running.
  - Upkeep debt is only rendered for automation assets, as a one-line plan value; there is no per-asset debt points, haircut or next accrual, and no service action in that view.
  - The score floor panel does not exist: the Integrity desk's NAV residual is an accounting check (`integrity-desk.tsx:274-315`), not a holding-vs-liquidation comparison. `SessionView.navCents` silently switches to the forced-liquidation basis on bankruptcy (`manager.ts:570-578`, `facade.ts:129-138`) without saying so.
  - A bankruptcy has no in-game screen: the season recap shows Outcome and a Profitable gate (`season-recap.ts:218-231`) but not the reason, the day, or what liquidation left.
  - There is no "advance was idempotent / snapshot already written" message, so a double advance is indistinguishable from a normal one.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
