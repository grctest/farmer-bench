# Option position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-04-option-position.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - an option already appears as a legible row with premium, break-even, engine mark and expiry, and `settle_option` is a real curated action, but there is no Decide comparison, the engine chooses exercise by moneyness and ignores the player's choice, the premium-spent lesson is never printed, and the options domain has no dry-run preview.

## What the prompt asks for

- A row that makes one option legible at a glance: crop icon, Put/Call, size, strike, expiry countdown, premium paid, current value and a worded status pill.
- A detail sheet with one plain sentence, what was paid, what it protects, break-even, what happens next, glossary tips and the source of every market number.
- A Decide sheet comparing `Exercise now` against `Let it expire` with honest net numbers, a rise/flat/fall scenario strip and `Exercise` disabled with a printed reason when it cannot run.
- Reminders and a Deadline wall item that show the amount at stake, with one Inbox notice instead of a nightly stream of duplicates.
- Receipts for exercise and expiry that separate gross, premium already paid, fee and net, and that stay in the dialog with a link to the journal line.
- Standing and pledged-collateral / covenant warnings shown before the decision, never after.
- Records > Options with filters, totals and a `Why this number?` drawer, plus a teaching empty state.
- An AI-cockpit option book and a per-position timeline (opened -> marked -> decided -> settled) that cannot change terms.
- A progression path: one simple put after the first harvest sale, then two expiries, then standing and collateral effects, then a mastery badge.
- Failure copy for cash shortfalls, already-settled positions, a missed expiry and a pledged asset, each with one next step and no state change on rejection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Option row with crop, Put/Call, size, strike, premium and mark | partial | partial | no | `PositionBook` option list (`market-depth.tsx:1331-1386`); the row leads with the raw id (`:1334`), prints a raw status string (`:1343`) and a bare expiry day (`:1371-1375`) |
| Detail sheet with a plain sentence and glossary | no | no | no | Only the generic record inspector (`market-desk.tsx:1206-1230`); the glossary has an Options entry (`glossary.ts:418-423`) but nothing links it to a position |
| Exercise versus expire comparison | no | no | no | `settle_option` derives exercise from moneyness and pushes caller `exercise` into `ignoredArgs` (`advanced-systems.ts:1255-1275`); the catalog still says "Exercise or let an option expire" (`action-catalog.ts:873-878`) |
| Preview before commit | no | no | no | `options` is absent from `DRY_RUN_DOMAINS` (`registry.ts:234-246`), so Review cannot dry-run the settlement |
| Cash needed to exercise and shortfall | no | no | no | `OptionPositionView` carries no cash-to-exercise or margin field (`protocol.ts:1151-1166`); the engine settles intrinsic in cash without a strike payment (`options.ts:426-478`) |
| Premium, break-even and current value | yes | partial | no | Premium total and mark in the row (`market-depth.tsx:1345-1370`); break-even is client-side strike ± premium (`:1352-1364`) while the engine owns marks (`options.ts:354-365`) |
| Expiry deadline with amount at stake | partial | partial | no | Deadline is pushed with a null amount (`observe-alerts.ts:659-668`) and the obligations panel shows it as a countdown (`finance-desk.tsx:1683-1800`) |
| Receipt with gross, premium, fee and net | partial | partial | no | Settlement returns reason, cash, fee and realized (`advanced-systems.ts:1358-1376`); the generic receipt prints humanized money keys (`action-dialog.tsx:883-960`) and distinguishes neither expiry from exercise nor premium from gross |
| Records > Options with a `Why this number?` drawer | partial | partial | no | Market records are one kind-grouped search list with a raw field inspector (`market-desk.tsx:1170-1230`); there is no option table, total or drawer |
| AI-cockpit option book and timeline | no | no | partial | Transcript lists tool names only (`RunDetail.tsx:655-680`); the trace groups `open_option` and `settle_` into one market bucket (`decision-trace.ts:77,80`) with no position identity or mark |
| Empty state | partial | yes | yes | "No open futures or option positions" (`market-depth.tsx:1207-1215`); no explanation of what an option is |
| Pledged-collateral or covenant warning in the decision path | no | no | no | `PositionBook` and the option actions never read lien or covenant state (`market-depth.tsx:1200-1390`; `action-catalog.ts:866-879`) |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **No Decide surface.** The engine publishes the settlement terms (`advanced-systems.ts:1358-1376`) but the player only sees them after the fact through a generic outcome banner (`outcome-banner.tsx`).
- **The choice is promised and refused.** `action-catalog.ts:876` says the action exercises or expires, while the tool ignores a caller `exercise` boolean (`advanced-systems.ts:1272-1275`); the player cannot choose, and an early manual settle of an out-of-the-money long option silently forfeits remaining time value because `shouldExerciseOption` returns false (`options.ts:415-424,439-444`).
- **No preview.** With `options` outside `DRY_RUN_DOMAINS` (`registry.ts:234-246`) the dialog can only say the tool does not accept a dry run (`action-dialog.tsx:470`).
- **Break-even is browser arithmetic.** `market-depth.tsx:1352-1364` adds or subtracts the per-unit premium, so the number a student trusts is not engine-owned; there is no quote view.
- **Expiry is a bare day.** `expiresYearIndex` exists (`protocol.ts:1162`) but the row prints only `day N` (`market-depth.tsx:1371-1375`), with no `expires in Nd` chip and no crop-year disambiguation.
- **Settled positions vanish from the book.** The projection filters to `status === 'open'` (`observe-views.ts:1360-1364`), so after an auto-settle the receipt and lesson line exist only in notices, and the notice prints raw cents (`financial-lifecycle.ts:137-147`).
- **The premium lesson is never printed.** An expiry and an exercise both close the row; nothing says "premium spent, no further cost" or shows net after premium in the player's words.
- **The margin and pnl fields are dropped.** `pnlCents` and `marginFloorCents` are in the view (`protocol.ts:1163-1164`) but unused by `PositionBook`, and a short option's posted margin is not on the view at all even though a nightly margin call can post it (`market-system.ts:2136-2196`).
- **The auto-exercise rule is silent.** At expiry the engine exercises any in-the-money option (`financial-lifecycle.ts:84-95`) and posts `OPTION_AUTO_SETTLED`; the player is never told the rule beforehand.
- **No reminder control, no option-specific suggestion.** `suggestions.ts:428-438` offers only a generic deadline reminder and `hints.ts:3-36` has no option hint.
- **The AI cockpit cannot replay a decision.** `open_option` and `settle_option` collapse into the market group (`decision-trace.ts:77,80`) with no position, mark or settlement line.

## Proposed UX

- **Market desk > Positions:** option rows sorted by expiry, each with a crop glyph, a `Put`/`Call` pill, size, strike, an `Expires in 12d` chip, premium paid, engine mark, a thin value bar with a text alternative ("mark $620 of $2,100 premium") and a worded status pill (`Open`, `Expiring`, `Exercised`, `Expired`). The id moves to a secondary mono line, never the headline.
- **Option detail sheet:** one engine-built sentence ("You paid $2,100 for the right to sell 5,000 bu of corn at $4.80. Today's engine mark is $4.55."), then `What you paid`, `What it protects`, `Break-even`, `What happens next`, glossary chips and a `source: engine mark` line. One primary `Decide` button, disabled with a reason when the position is not open.
- **Decide sheet:** two large cards. `Exercise now` shows intrinsic gross, premium already paid as a memo, exchange fee and net cash; `Let it expire` shows `Premium $2,100 lost · no further cost`. A three-row strip (`market rises / flat / falls`) shows each choice's net at each engine mark, and a footer states "the exchange exercises automatically at expiry if it is in the money". No cash-short disable is invented while the engine settles cash-only; if a strike purchase is ever added the button must print `$X needed, $Y on hand`.
- **Confirm and receipt:** one sentence restating the card, then an in-dialog receipt with gross, premium memo, fee, net and cash after; the expiry receipt adds one lesson line comparing strike with mark.
- **Reminder control:** a bell on the row offering 7 / 3 / 1 days, writing one Inbox reminder and one deadline chip, deduplicated by position and day.
- **Deadline chip:** `Option expires · day 324 · 12d · $2,100 at stake` with an `Open option` link instead of the bare line.
- **Records > Options:** status and crop filters, totals for premium paid, mark and realized, and a `Why this number?` drawer that only echoes engine fields.
- **Empty state:** "You have no options. An option is a way to lock a price without being forced to trade. See how it works." with one `Open an option` button.

## Data and server needs

- Extend `OptionPositionView` (`protocol.ts:1151-1166`) with `markPriceCents`, `intrinsicValueCents`, `breakEvenCentsPerUnit`, `marginCents`, `daysRemaining`, `settlementPreviewCents` and `enablingTool`; `get_options` already computes intrinsic and mark (`advanced-systems.ts:198-280`).
- Enable dry-run for the `options` domain or add a read-only `preview_option_settlement` route that returns the same fields as the real settlement (`advanced-systems.ts:1358-1376`).
- Put the option's amount at stake and enabling tool on its deadline (`observe-alerts.ts:659-668`, `finance.ts:279-282`).
- Project a per-position timeline (opened terms, nightly mark, decision, settlement) into the transcript so the AI cockpit can replay it without changing terms.
- Expose the posted short-option margin and the nightly option margin call as position fields and a notice (`market-system.ts:2136-2196`), not only a ledger line.
- Keep settled positions in a bounded record list with status, realized and the settlement reason so the receipt survives the next turn.

## Accessibility

- Keyboard path row -> detail -> Decide -> card choice -> confirm; focus is trapped in each sheet and returns to the row on close.
- Put/Call and status are words plus an icon, never colour alone; the value bar has an accessible text alternative.
- The countdown is phase-based days (`12d`), not a real-time timer, so a student can pause and think.
- Money keeps `$`, thousands separators and `bu`; the scenario strip is a real table with headers; reduced motion removes the sheet rise but keeps every number.
- At 360 px the two Decide cards stack as single-column rows with 44 px targets and the scenario table becomes labelled rows, not sideways-clipped text.

## Player mental model and learnability

- **Prerequisites:** the student knows a price can move and that a contract is a commitment; an option is a right, not an obligation.
- **Likely misconception:** the premium is refundable when the option expires unused; the detail must say the premium was paid on day N and is spent either way, and `Let it expire` must read as premium lost with no further cost.
- **First success:** buy one small put on an already-harvested crop, read the summary and see both Decide cards before choosing.
- **Teaching order:** what an option is, premium and break-even, the expiry countdown, exercise versus expiry, then cash, collateral and standing effects.
- **Safe practice:** one small contract in practice mode with a reminder set, where a deliberate expiry is a legitimate, unpunished outcome.

## Usability risks

- **Settling early without realizing it forfeits time value** - prevention: the Decide sheet names the engine's exercise rule and shows time value inside the mark; recovery: `Let it ride to expiry` stays available.
- **Missing the expiry** - prevention: row countdown, an `Expiring` group, one Inbox reminder and the deadline chip; recovery: the automatic outcome appears with a receipt and lesson line.
- **Reading the mark as a guaranteed sale price** - prevention: `engine mark, not a sale price` beside every mark, plus break-even; recovery: the scenario strip shows the mark moving.
- **Trust risk: the game decides silently** - prevention: the auto-exercise rule is stated before expiry and the receipt names the rule that fired; recovery: the receipt links the journal line and the strike-versus-mark comparison.
- **A settled row looks like a missing row** - prevention: settled positions stay visible read-only; recovery: the receipt is reachable from the record list.

## Emotional experience and pacing

- **Before:** curiosity with a little market tension as the row nears expiry.
- **During:** weighing two honest cards, with the engine's automatic rule visible rather than discovered.
- **After:** satisfaction at a good call or calm acceptance of a spent premium.
- **Peak and ending:** the Decide confirm is the peak; the net-after-premium receipt is the ending.

## Juice and feedback moments

- **Option opened** (level 1): the row rises in with premium and countdown; reduced motion: instant row; sound: none.
- **Decide sheet** (level 1): the two net outcomes settle side by side; reduced motion: same; sound: none.
- **Exercise settled** (level 3, milestone only): receipt lines count up to the settled net; reduced motion: final receipt; sound: none.
- **Expiry** (level 1): the row closes with a quiet "premium spent" note; reduced motion: same; sound: none.

## Open questions

- Does the automatic exercise-by-moneyness rule teach the decision better than an explicit choice, or does it hide the decision the prompt wants the player to make?
- Is one put on a harvested crop enough for "right, not obligation" to stick, or does it need one deliberate expiry first?
- Should the game push a reminder at every expiry, or let a student miss one on purpose as the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The option row shows crop, Put/Call, size, strike and `expires in Nd` without leading with an id.
- [ ] The Decide sheet shows the exercise net, the expire outcome and what happens if the player does nothing.
- [ ] The option's market value is labelled as the engine mark, never as a sale price.
- [ ] A missed expiry produces a clear receipt, never a silent loss or a crash.
- [ ] A pledged-asset or covenant block names the reason and the release path before the decision.
- [ ] The AI cockpit can replay the option decision without changing the farm.
- [ ] A test names the early-settle time-value warning and the settled-row read-only rule.

## Core dependencies (out of scope)

- The premium curve, exercise rule and settlement amounts are engine-owned (`options.ts`); the UI cannot invent a player-chosen exercise while the engine ignores it.
- A read-only quote view with intrinsic value, break-even and net settlement is needed so the Decide sheet is not client-side arithmetic.
- Nightly expiry and margin-call notices must carry the position, amount and enabling tool into the Inbox and deadline list.
- Standing-based premium and margin gates need structured reasons with an enabling tool.
- A dry-run preview for the options domain is required before the Decide sheet can promise numbers.
