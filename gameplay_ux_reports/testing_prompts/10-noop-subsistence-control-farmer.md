# No-op / subsistence control - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/10-noop-subsistence-control-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - advancing is easy and a Night summary (net, postings, work orders) reaches the day recap and boundary receipt, but there is no idle card, no per-posting settlement ticket with once-only markers or order numbers, no upkeep-debt view, no score floor with both NAV bases, no terminal card with the day and liquidation, and the multi-day stepper defaults to 2, so a player who does nothing sees that something happened but not what the farm's own books did.

## What the prompt asks for

- The clock is complete: every phase of every advanced day commits with no skipped tick.
- Tick order holds, invariants pass, and a divergent system set is refused rather than silently changing the physics.
- The Night posts once: insurance, payroll, tax, obligations, upkeep debt and interest each post exactly once per Night, in the documented order.
- Neglect accrues: upkeep debt points and haircuts grow visibly.
- The terminal check is consistent across dispatcher, snapshot and score.
- The floor is honest: NAV under holding and forced-liquidation bases, a reproducible score, and no accidental positive.
- The record closes cleanly: snapshots, run store and archive written and sealed.
- Screens: an idle card ("nothing done today - the Night still ran"), a settlement ticket (each posting with amount, once-only marker and order number), an upkeep-debt view, a score-floor panel, a day recap, a terminal card and an empty state.
- Controls: the day advance is a stepper bounded to the season and defaults to 1; the score basis is a radio pair, never a free-text basis id; the settlement ticket is chosen by Night date and its postings link to ledger lines by name.
- The advance shows what the Night will settle (last known amounts, labelled) and the runway after, before it is confirmed, and the ticket stays until dismissed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Idle card naming the Night that still ran | no | no | no | no "idle" surface in `src/_astro/src/components/game` or `GameScreen.tsx` |
| Advance a phase or a day | yes | yes | partial | `farm-summary.tsx:251-270` Next phase / Rest; `day-clock.tsx:127-267`; `PlayScreen.tsx:600-602` |
| Multi-day advance bounded and defaulted | partial | partial | no | `day-clock.tsx:57-69` clamp to horizon; `:144` defaults to 2 days; `dispatcher.ts:855-873` server clamp |
| Preview of what the Night will settle | no | no | no | `day-clock.tsx:164-167` describes the boundary in prose only; no posting preview |
| Runway after the advance | partial | partial | no | cash strip `farm-desk.tsx:197-266` labels runway as an estimate; not inside the sleep/advance confirm |
| Settlement ticket per posting, once, in order | no | partial | no | Night summary `day-recap-dialog.tsx:25-70`; `integrity-desk.tsx:575-580` "Not published as a per-obligation receipt" |
| Once-only markers and order numbers | no | no | no | ledger postings show memo and account entries only (`integrity-desk.tsx:548-570`) |
| Upkeep debt points and haircut visible | no | partial | no | `get_upkeep` tool exists (`farmbench/tools/registry/finance.ts:987`); no debt-point or haircut view in `src/_astro` |
| Score floor with holding and forced-liquidation NAV | no | no | no | `navBasis` is on RunListItem/SeasonAttempt (`protocol.ts:167-168,612-613`) but not on `FinanceView` (`:1031-1036`); integrity shows a NAV residual only (`integrity-desk.tsx:1409-1441`) |
| Terminal reason, day and liquidation | partial | partial | no | bankruptcy reason `integrity-desk.tsx:581-590`; no day, no liquidation summary, no explicit "not terminal" state |
| Runway warning under 10 days | no | no | no | runway shown as an estimate; `cashFlow.critical` only annotates payables (`farm-desk.tsx:233-237`) |
| Uncomputed value reads unavailable, never zero | partial | partial | partial | cash flow missing reads unavailable (`farm-desk.tsx:220-228`); `settlement-plan.ts` and desk numbers vary |
| Empty state | no | no | no | nearest is the integrity "night settlement not published" note |
| Reflect action | no | yes | no | not in the Guided catalog; `PlayScreen.tsx:616` offers a reflection advance |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, buried or generic; no = absent from that surface.

## Gaps

- **No idle card.** Nothing says "You did nothing today. The farm still ran its books." with a settlement preview and a start-farming link; the HUD looks the same after a no-op day as after a busy one.
- **No per-posting ticket.** `nightClose` gives net, revenue, expenses and a count (`day-recap-dialog.tsx:54-59`); the individual settlement rows (insurance, payroll, tax, obligation, upkeep, interest) are not projected, and the integrity desk says so in words (`integrity-desk.tsx:575-580`).
- **No once-only marker or order number.** The ledger lists newest postings with ids and memo (`integrity-desk.tsx:548-570`), but the player cannot see that each Night module posted once and in what order.
- **Upkeep debt is invisible in the game.** The engine accrues deferred upkeep (`engine/finance-upkeep.ts:61-137`) and a `get_upkeep` tool exists, but no desk shows debt points, the haircut or the next accrual; the Equipment desk only shows upkeep as a plan line (`equipment-desk.tsx:2024-2057`).
- **No score floor.** The two NAV bases are never shown side by side; `navBasis` is not in `FinanceView`, so even the HUD's "net worth" cannot say whether it is holding or forced. The integrity desk shows a NAV residual, not the floor.
- **No terminal card.** The bankruptcy reason appears inside the ledger card (`integrity-desk.tsx:581-590`) without the day, what liquidation left, or a clear "not terminal" state; the score's terminal breakdown lives only in Runs detail (`RunDetail.tsx:240-260`).
- **The day stepper starts at 2.** `day-clock.tsx:144` initialises `days` to 2, contrary to "defaults to 1"; the clamp is right but the default is a surprise for an idle control.
- **No runway warning.** The cash strip labels runway as an estimate (`farm-desk.tsx:248-260`), but no threshold warning turns it urgent before an obligation lands.
- **No advance preview.** The sleep dialog explains the boundary in prose but does not list the expected postings with their last known amounts or the runway after.
- **Reflect is Manual-only.** The Guided Farm offers no reflect action, so the no-op player cannot ask for a summary of the state and next settlement from the day strip.
- **Empty state missing.** There is no "Nothing has been settled yet. Advance the day to run the first Night."

## Proposed UX

- **Idle card** at the top of the Farm summary when the phase had no player calls: "You did nothing today. The farm still ran its books." with three lines - `Next settlement at Night`, `Runway 92 days (estimate)`, `Upkeep debt 4 points on 2 assets` - and two buttons: `Advance to Night` and `Start farming`.
- **Advance confirm** (the existing SleepDialog, trimmed for the idle case): a stepper defaulting to 1, bounded to the season, with `wake on day N` under it; a `This Night will settle` list using last known amounts, each labelled `last known`; `runway after: 91 days (estimate)`. The confirm button reads `Advance 1 day`.
- **Settlement ticket** in the day recap, kept until dismissed: rows in the fixed engine order - `1 Insurance premium $X`, `2 Payroll $X`, `3 Tax $X`, `4 Obligation $X`, `5 Upkeep $X`, `6 Interest $X` - each with a `once` marker, its order number, a plain-word reason and a link to the ledger line by name. A total row and `Runway after: N days`.
- **Upkeep debt view** on the Equipment desk: one row per asset with debt points as whole numbers, the haircut applied to its value, the next accrual, and a Service button that is disabled only with a visible cause ("unreachable from the yard - move it or service at the shed").
- **Score floor panel** on the Integrity desk: `NAV holding $X` beside `NAV forced liquidation $Y`, the score, and the note "a no-op is a floor, not a strategy". A basis radio pair switches which basis the score line explains.
- **Terminal card** in place of the ledger note when the farm fails: reason, day, `cash and assets could not cover $X of posted obligations`, what liquidation left, and `Start a new run` / `Read the score`. When it is not terminal it reads `Not terminal - the farm is solvent on the engine's check` as a positive state.

Primary flow: open on the idle card -> read the settlement and runway preview -> advance one day -> the ticket posts in order -> the runway shrinks -> either keep waiting or press `Start farming`.

## Data and server needs

- A per-posting Night settlement projection with module name, amount, order and once-only identity - the finance system already runs the modules in order (`engine/finance/obligations-night.ts`); the UI needs the rows, not a new computation.
- `navBasis` in `FinanceView` (`protocol.ts:1031-1036`) and a forced-liquidation NAV for the floor panel; both already exist in scoring (`engine/scoring.ts:1271-1276`).
- Upkeep debt points and haircut per asset in the observation (the `get_upkeep` tool has the maths, `finance.ts:987`).
- A terminal view carrying reason, day and liquidation total, consistent with the dispatcher and score.
- A runway threshold (`critical` or a days-left field) so the warning is engine-driven, not a UI guess.
- The advance preview: expected postings from the last settled Night, clearly marked last known, and the runway after.

## Accessibility

- The idle card is a region with a heading; its buttons are in reading order (`Advance`, then `Start farming`).
- The day stepper accepts digits and arrows, announces `wake on day N`, and never traps focus; Escape closes the dialog.
- Ticket rows are focusable with their ledger link, amounts are tabular with `$`, and the order number is text, not a colour or an icon alone.
- The score floor's two bases stack one above the other at 360 px, each labelled in words.
- Reduced motion: no ticking clock, the phase chip changes instantly, the ticket appears as a list. Night results announce politely.

## Player mental model and learnability

- **Prerequisites:** time passes, bills come due, and assets wear out.
- **Likely misconception:** that doing nothing is free. The correction: the runway and upkeep debt are visible from the first advance.
- **First success:** advance one Night and match each ticket posting to a plain reason.
- **Teaching order:** phase advance -> Night settlement -> upkeep debt -> bankruptcy reason -> score floor.
- **Safe practice:** the whole control is safe by construction; nothing is spent on the player's behalf except what the engine settles, and the advance is confirmed.

## Usability risks

- **A do-nothing farm is assumed frozen** - prevention: the idle card states the Night runs anyway; recovery: the ticket lists the postings.
- **The score floor is read as a strategy score** - prevention: it is labelled a floor and shows both NAV bases; recovery: `Start farming`.
- **A double post is missed** - prevention: each row is marked once-only and numbered; recovery: the ledger reconciles and the ticket links each line.
- **Bankruptcy arrives unannounced** - prevention: the runway warns below 10 days; recovery: the terminal card explains the reason and the day.
- **A skipped posting is read as zero** - prevention: a row with no amount reads `pending - not settled`, never `$0`; recovery: it fills in when the Night commits.
- **The service action is disabled with no cause** - prevention: the row says why ("unreachable from the yard"); recovery: it links to the machine's location.

## Emotional experience and pacing

- **Before:** calm curiosity - what happens if I just wait?
- **During:** a quiet rhythm of advancing and reading, with small tension as the runway shortens.
- **After:** understanding that the world was never paused, and relief or acceptance at the outcome.
- **Peak and ending:** the peak is spotting a posting you did not cause; the ending is the score floor and, if it comes, an honest terminal screen. Remove boredom: each day should show one new fact.

## Juice and feedback moments

- **Night settles** (level 1): ticket rows appear in order, once each; reduced motion: instant list; sound: none.
- **Upkeep debt crosses a threshold** (level 2): the asset row shows the haircut with a text reason; reduced motion: static row; sound: one low note, opt-in.
- **Score floor posted** (level 2): the two NAV bases settle side by side; reduced motion: final numbers; sound: none.
- **Terminal check fires** (level 3, earned): the screen slows and the reason and liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.

## Open questions

- Is an idle control a chapter a student should play, or only a reference run?
- Should the idle card push the player to act, or stay neutral?
- Where is the threshold where the runway stops teaching and starts nagging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation (the advance previews its settlement).
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every phase of every advanced day commits a snapshot with no skipped tick.
- [ ] Each Night posting appears exactly once, in the documented order, with a once-only marker and an order number.
- [ ] Upkeep debt and its haircut are visible as they accrue.
- [ ] The bankruptcy reason matches across dispatcher, snapshot and score, and the terminal card shows the day and liquidation.
- [ ] The score floor shows both NAV bases and is reproducible for the same seed.
- [ ] The archive closes cleanly and the UI reports it.
- [ ] No posting id, phase code or raw tool name appears on the card or ticket; postings read in plain words with their order.
- [ ] The day advance is bounded to the season and defaults to 1, and every money figure is unit-labelled and tabular.
- [ ] An uncomputed value reads "unavailable" or "pending", never zero.
- [ ] The idle card and ticket are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Tick order, phase clock and invariants are engine authority; the UI displays the commits and any refusal.
- Night settlement modules and their order are finance-system authority (`engine/finance/obligations-night.ts`); the UI shows the ticket.
- Upkeep accrual and haircuts are engine authority (`engine/finance-upkeep.ts`); the UI shows the debt.
- Bankruptcy threshold and score computation are engine scoring authority (`engine/scoring.ts`); the UI shows the reason and the bases.
- A per-posting settlement projection and the `navBasis` field must be added to the observation before the ticket and floor can be honest.
