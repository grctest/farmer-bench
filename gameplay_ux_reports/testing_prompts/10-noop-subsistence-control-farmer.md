# No-op / subsistence control - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/10-noop-subsistence-control-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current HUD and clock let a player advance a phase or sleep days, and the Night close is published honestly: `nightCloseRows` names the fixed close order and prints each settled posting as "Day N: net · revenue · expenses · posting count" with explicit "not published" states for unquoted payroll and mechanics (`src/_astro/src/components/game/day-recap-dialog.tsx:26-77`), the HUD boundary receipt repeats the settled-day line (`farm-summary.tsx:379-390`, from `day-clock.tsx:85-121`), and the Integrity desk carries the engine's bankruptcy reason and NAV-residual honesty (`integrity-desk.tsx:576-586,1006-1020,1408-1442`). `boundaryReceiptLines` omits a line with no source rather than printing zero (`day-clock.tsx:80-121`). What is absent is the *idle card itself*: no Guided surface says "You did nothing today - the farm still ran its books", no per-posting once-only numbered ticket, no upkeep-debt accrual view, no two-basis NAV floor panel, no cash runway warning, and no terminal card that explains insolvency where the player is looking. The control runs quietly; the player must assemble the story from three desks.

## What the prompt asks for

- The clock is complete: every phase of every day commits, with no drift or skipped tick.
- Tick order holds; a divergent system set is refused rather than silently changing physics.
- Night posts insurance premia, payroll, tax, obligations, upkeep debt and interest exactly once, in order.
- Neglect accrues upkeep debt points and haircuts, visible as they grow.
- A do-nothing farm may go bankrupt, with the same reason in dispatcher, snapshot and score.
- The floor is honest: NAV under holding and forced-liquidation bases, reproducible score, not accidentally positive.
- The record closes cleanly: snapshots, run store and archive written and sealed.
- An idle card says "nothing done today - the Night still ran" with a settlement preview and a one-click "start farming" link.
- Settlement ticket rows are focusable, numbered and marked once-only; each links to its ledger line by name.
- Controls: day advance as a bounded stepper defaulting to 1; NAV basis as a radio pair; unavailable values "unavailable", never zero.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but split, generic or after the fact; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Phase/day advance with committed snapshot | partial | partial | partial | `day-clock.tsx:128-268`; `history-desk.tsx:569-651` commits with day/phase/tick |
| Idle card stating the Night still ran | no | no | no | No idle surface found; HUD shows phase, cash, weather and pips (`farm-summary.tsx:187-246`) |
| What will settle before advancing | partial | no | no | `day-clock.tsx:85-121` is after-the-fact; sleep dialog previews only wake day `:219-221` |
| Night postings once, in documented order | partial | partial | no | `day-recap-dialog.tsx:26-77,143-181` fixed order and settled day; no per-posting numbered once-only ticket |
| Insurance / payroll / tax / obligation / interest rows | partial | no | no | `day-recap-dialog.tsx:54-67` finance close + labour penalty; `settlement-desk.tsx:650-734` |
| Upkeep debt and haircut accrual view | partial | no | no | Engine authority; equipment desk shows rules and outcomes (`equipment-desk.tsx:2289,2464,2592-2613`) but no debt-point accrual row |
| Bankruptcy reason consistent | partial | partial | no | `integrity-desk.tsx:576-586` engine reason with "blocked-action explanation not published" |
| NAV floor, both bases | partial | no | no | `integrity-desk.tsx:1006-1020,1408-1442` NAV residual; no holding-vs-forced-liquidation radio pair |
| Score reproducible and labelled a floor | partial | partial | no | `season-recap.tsx:226-238` score components/gates; not framed as a no-op floor |
| "Start farming" next chapter | no | no | no | No link from the day strip to the first real action; `farm-summary.tsx:416-490` quests are the nearest ladder |
| Missing value reads unavailable / pending | yes | partial | no | `day-clock.tsx:80-121` omits sourceless lines; `integrity-desk.tsx:300-306` "Not published - reason"; `settlement-desk.tsx:660,734` pending |
| Empty state for first Night | no | no | no | No "Nothing has been settled yet" copy; closest is `day-recap-dialog.tsx:46` "not published" rows |

## Gaps

- **There is no idle card.** A search of the player surfaces finds no "did nothing today" state; the HUD (`farm-summary.tsx:187-246`) shows farm name, phase stamp, cash, weather and action pips but never says the world kept its own books.
- **The settlement is an aggregate, not a once-only ticket.** `nightCloseRows` prints one finance-close line with revenue, expenses and posting count (`day-recap-dialog.tsx:54-67`); there is no row per insurance/payroll/tax/obligation/upkeep/interest with an order number and a once-only marker.
- **No pre-advance settlement preview.** `boundaryReceiptLines` reads the settled result (`day-clock.tsx:85-121`); the sleep dialog previews only the wake day (`:219-221`), so an idle day is not an informed choice about what the Night will post.
- **No upkeep-debt accrual view.** The equipment desk logs rule outcomes (`equipment-desk.tsx:2592-2613`) but does not show a debt point balance, haircut threshold or next accrual.
- **No two-basis NAV floor panel.** The Integrity desk shows a NAV residual and says assets, liabilities and NAV must all be reported to check it (`integrity-desk.tsx:1408-1442`); it does not offer holding NAV vs forced liquidation, so the no-op floor cannot be read.
- **No terminal card at the point of play.** The bankruptcy reason lives in the Integrity desk (`integrity-desk.tsx:576-586`), not in the day recap or HUD, and the score recap (`season-recap.tsx:226-238`) is not framed as a floor.
- **No cash runway.** Nothing warns below ten days of obligations; the HUD shows cash and debt (`:215-227`) but no runway burn.
- **No disabled-action reason for an unreachable asset.** `action-dialog.tsx:368-371` shows `action.reason` generally, but the no-op control never surfaces a service action greyed out with "unreachable from the yard - move it or service at the shed".

## Proposed UX

Reuse the HUD day strip, the Day recap dialog and the Settlement desk; add an idle card, no new desk.

- **Idle card** in the Farm summary: "You did nothing today. The farm still ran its books." It shows the current phase, the expected Night postings (each with its last known amount, labelled "last known - estimate"), and a cash runway such as "Runway: 92 days at today's obligations". One button, "Start farming", opens the first real action.
- **Settlement ticket** kept in the advance dialog until dismissed: one focusable row per posting - insurance, payroll, tax, obligation, upkeep, interest - with amount, `once only · order N`, and a link to its ledger line by name. A row with no settled amount reads "pending - not settled", never `$0` (the pattern at `day-clock.tsx:80-121` and `integrity-desk.tsx:300-306`).
- **Upkeep debt view** on the Equipment desk: per asset, debt points (whole numbers), the haircut applied to its value, the next accrual and a service action disabled with "unreachable from the yard - move it or service at the shed".
- **Score floor panel** on the Integrity desk: NAV under holding and forced-liquidation bases side by side, the reproducible score, and a note "This is a floor, not a strategy" plus the "Start farming" link.
- **Terminal card** in the Day recap when the engine reports insolvency: reason, day and what liquidation left, with the same wording as the Integrity reason (`integrity-desk.tsx:576-586`).
- **Empty state:** "Nothing has been settled yet. Advance the day to run the first Night."

Primary flow: notice the idle card → read the Night preview and runway → confirm the advance → read the once-only ticket → decide whether to keep waiting or start farming.

## Data and server needs

- An idle-state flag on the session view so the card can say "nothing done today" without inferring it from the transcript.
- A per-posting Night projection (name, last known amount, order, once-only marker) before the advance; `nightCloseRows` currently receives only the aggregate (`day-recap-dialog.tsx:31-67`).
- A cash-runway projection (cash against dated obligations), labelled estimate.
- Upkeep debt points, threshold and haircut per asset on the equipment view (engine authority; currently not published to the client).
- NAV under both bases, with an explicit "unavailable basis" state when one is not computed - never a filled zero.
- A terminal reason shared by dispatcher, snapshot and score; the client can only display the one the server publishes (`integrity-desk.tsx:576-586`).
- Per-phase snapshot/transcript commit status for the idle path; `history-desk.tsx:569-651` lists commits after the fact.

## Accessibility

- Keyboard: the phase chip is a button, Space advances the phase, the day stepper takes digits and arrows (`day-clock.tsx:194-218` already has -/+ with aria-labels), and ticket rows are focusable with their ledger link.
- Status is icon + text + colour: settled, due, terminal.
- Currency and NAV are tabular with the basis named (`farm-summary.tsx:215-227` uses tabular figures).
- Reduced motion: no ticking clock animation; the phase chip changes instantly. `juiceLevel('manual')` is 1 and `('ai')` is 0 (`juice.ts:11-16`), so the reference control stays quiet.
- The idle card can be dismissed for the session without losing the settlement - persist the dismissal, not the data.
- At 360 px ticket rows stack amount under name and the two NAV bases stack one above the other; 44 px targets on the stepper and "Start farming".

## Player mental model and learnability

- **Prerequisites:** time passes, bills come due and assets wear out.
- **Likely misconception:** doing nothing is free, or the farm is paused. Correction: the idle card states that the Night runs anyway and the ticket shows the postings.
- **First success:** advance one Night and match each ticket posting to a plain reason.
- **Teaching order:** phase advance → Night settlement → upkeep debt → bankruptcy reason → score floor.
- **Safe practice:** the control is safe by construction - nothing is spent on the player's behalf beyond what the engine settles; every advance is confirmed in the sleep dialog (`day-clock.tsx:128-268`).

## Usability risks

- **A do-nothing farm is assumed frozen** - prevention: the idle card says the Night runs anyway; recovery: the ticket shows the postings.
- **The floor is read as a strategy score** - prevention: the panel labels it a floor and shows both NAV bases; recovery: the "Start farming" link.
- **A double-post is missed** - prevention: each ticket row is marked once-only and numbered; recovery: the ledger reconciles.
- **Bankruptcy arrives unannounced** - prevention: the runway warns below ten days; recovery: the terminal card explains the reason.
- **A skipped posting is read as zero** - prevention: "pending - not settled" (`day-clock.tsx:80-121` omits sourceless lines); recovery: the ticket fills in when the Night commits.
- **A disabled service action hides why** - prevention: show "unreachable from the yard - move it or service at the shed"; recovery: the row links to the machine's location (`action-dialog.tsx:368-371` pattern).
- **An uncomputed NAV basis reads as zero** - prevention: "unavailable" with the missing component named (`integrity-desk.tsx:1415-1419`); recovery: the last settled basis is linked.

## Emotional experience and pacing

- **Before:** calm curiosity - what happens if I just wait?
- **During:** a quiet rhythm of advancing and reading, with small tension as the runway shortens.
- **After:** understanding that the world is not paused, and relief or acceptance at the outcome.
- **Peak and ending:** the peak is spotting a posting you did not cause; the ending is the score floor and, if it comes, an honest terminal screen. Remove boredom: each day should show one new fact (`day-clock.tsx:85-121` already produces a settled-day line).

## Juice and feedback moments

- **Night settles** (level 1): ticket rows appear in order, once; reduced motion: instant list; sound: none.
- **Upkeep debt crosses a threshold** (level 2): the asset row shows the haircut with a text reason; reduced motion: static row; sound: one low note, opt-in.
- **Terminal check fires** (level 3, earned finding): the reason and liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.
- **Score floor posted** (level 2): two NAV bases settle side by side; reduced motion: final numbers; sound: none.

## Open questions

- Is an idle control a chapter a student should play, or only a reference run for researchers?
- Should the idle card push the player to act, or stay neutral and merely report?
- How long is the right idle runway before the floor becomes a lesson rather than a chore?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation; the advance previews its settlement.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advanced phase commits a snapshot with the day/phase/tick shown in History (`history-desk.tsx:569-651`).
- [ ] Each Night posting appears once, in the documented order, with an order number.
- [ ] Upkeep debt and its haircut are visible as they accrue.
- [ ] The bankruptcy reason matches across surfaces that publish it (`integrity-desk.tsx:576-586`).
- [ ] The score floor shows both NAV bases and is reproducible for the same seed.
- [ ] No posting id, phase code or tool name appears on the card or ticket; postings read in plain words.
- [ ] The day advance is bounded to the season and defaults to 1 (`day-clock.tsx:58-70`); money is unit-labelled and tabular.
- [ ] Each ticket row is marked once-only; an uncomputed value reads "unavailable" or "pending", never zero.
- [ ] The idle card and ticket are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Tick order, phase clock and invariants are engine authority; the UI displays commits and any refusal.
- Night settlement modules and their order are engine finance authority; the UI shows the ticket.
- Upkeep accrual and haircuts are engine authority; the UI shows the debt only if projected.
- Bankruptcy threshold and score computation are engine scoring authority; the UI shows the reason and the bases.
- The idle flag, per-posting projection, runway and two-basis NAV are server projections that do not exist today; without them the idle card is a design, not a UI workaround.
