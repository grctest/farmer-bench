# Option position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-04-option-position.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - options can be opened and settled through `open_option`/`settle_option` and are listed in the Market desk's position book, but there is no option detail or decide sheet, no expiry countdown on the row, no exercise-versus-expire comparison, and the options domain has no dry-run preview.

## What the prompt asks for

- An option legible at a glance: what it is, premium paid, what it protects and the one date that matters.
- A side-by-side comparison of `Exercise` against `Let it expire` with honest numbers before choosing.
- Waiting has a cost and a missed decision has a consequence, shown without ambushing the player.
- The option connected to the rest of the farm: cash needed to exercise, collateral, buyer standing and the NAV line.
- Teaching that the premium is spent whether or not the option pays off, and that exercise is a market decision, never a free price.
- A row with crop icon, Put/Call pill, size, strike, expiry countdown, premium, current value and status.
- A detail sheet with a plain summary, glossary tooltips and the source of every market number.
- A decide sheet with two large cards, a scenario strip, and Exercise disabled with a reason when cash is short.
- Deadline wall item, Inbox receipt, Records > Options table with a `Why this number?` drawer, and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Option appears as an inspectable row | partial | partial | no | `PositionBook` lists open options with id, crop, side/kind, quantity @ strike, status, premium per unit and mark (`market-depth.tsx:716-746`); options also appear as generic records |
| Expiry countdown and one date that matters | no | no | no | `OptionPositionView` has no expiry (`protocol.ts:694-704`); `option:expiry` exists only as a deadline line (`observe-alerts.ts:593-604`, `finance-desk.tsx:1020-1045`) |
| Premium paid, break-even, current value | partial | partial | no | premium per unit and mark value are shown; no total premium, intrinsic value or break-even is rendered, though `get_options` returns intrinsic/mark (`advanced-systems.ts:220-258`) |
| Exercise vs expire comparison | no | no | no | `settle_option` exercises by moneyness and ignores a caller `exercise` (`advanced-systems.ts:1194-1205`); no decide UI exists |
| Decide action discoverable | no | partial | no | Only `open-option` is curated (`action-catalog.ts:617-623`); `settle_option` appears solely as a humanized specialist tool in All farm tools (`action-catalog.ts:1252-1268`) |
| Preview before commit | no | no | no | options is absent from `DRY_RUN_DOMAINS` (`registry.ts:218-230`), so Review returns `DRY_RUN_UNSUPPORTED` (`manager.ts:719-731`) |
| Cash needed / shortfall | no | no | no | Not projected; `INSUFFICIENT_FUNDS` is only known after dispatch (`advanced-systems.ts:1000-1010`) |
| Receipt in journal/inbox | partial | partial | no | Generic `OutcomeBanner` with code and flattened details (`outcome-banner.tsx:197-239`); no premium/net receipt |
| AI-cockpit replay of the option call | no | no | no | Decision trace lives only on the run detail page (`RunDetail.tsx:553`), not beside the farm |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- `OptionPositionView` (`protocol.ts:694-704`) carries no expiry, premium total, break-even or cash-to-exercise, so no screen can show the date or the decision honestly.
- `PositionBook` prints the raw status string and a per-unit premium with no countdown, value bar, or decide affordance (`market-depth.tsx:716-746`).
- `settle_option` has no curated action: the player must find "Settle option" in All farm tools, a tool-name surface the acceptance criteria forbid (`action-catalog.ts:1252-1268`, `tool-index-dialog.tsx:40-46`).
- The options domain is excluded from dry-run (`registry.ts:218-230`), so the ActionDialog Review step can only fail for both `open_option` and `settle_option` (`manager.ts:719-731`).
- Exercise is decided by the engine from moneyness (`advanced-systems.ts:1194-1205`); the UI never explains that the player is not choosing, which contradicts the prompt's Decide fantasy.
- The `option:expiry` deadline is a bare text line with the enabling tool name appended (`finance-desk.tsx:73-81`), not a card with amount at stake and an open link.
- No option-specific empty state, no `Records > Options` filters, no `Why this number?` drawer; Records groups raw records by kind (`records-dialog.tsx`).
- No AI-cockpit option book: the market desk has no read-only positions timeline and the trace panel is not mounted in the game screen.

## Proposed UX

- **Money desk > Market positions:** option rows sorted by expiry, each with crop glyph, `Put`/`Call` pill, size, strike, `Expires in Nd` chip, total premium, engine mark, a value bar with a text alternative, and a status pill (`Open`, `Expiring`, `Exercised`, `Expired`).
- **Option detail sheet:** one plain sentence built from real numbers ("You paid $420 for the right to sell 1,000 bu of corn at $4.80. Today's market is $4.55."), then `What you paid`, `What it protects`, `What happens next`, break-even, and glossary chips for strike, premium and break-even. Every market number carries `engine mark, not a sale price`.
- **Decide sheet:** two large cards. `Exercise now` shows gross, premium already paid, fee and net; `Let it expire` shows `Premium $420 lost · no further cost`. A three-scenario strip (`If the market rises / stays flat / falls`) reads from the engine mark. When cash is short the Exercise card is disabled with `Cash needed $X; you have $Y` and buttons `Sell grain` and `Let it expire`.
- **Confirm:** one sentence restating the choice (`Exercise OPT-1-40-1: 1,000 bu at $4.80, net $4,380 after the $420 premium`), then the receipt with gross, premium, fee, net and cash after.
- **Deadline chip:** `Option expires · 3d · $420 at stake` in the Obligations panel with an `Open option` link; one Inbox reminder at 7 days and one at 1 day, deduplicated rather than nightly.
- **Expiry receipt:** "Option expired. Premium $420 was not recovered." plus a one-line lesson comparing against the market at expiry.
- **Records > Options:** filter by status and crop, totals, and a `Why this number?` drawer per row that only echoes engine fields.
- **Empty state:** "You have no options. An option is a way to lock a price without being forced to trade. See how it works."

## Data and server needs

- Extend `OptionPositionView` (`protocol.ts:694-704`) with `expiresDay`, `expiresYearIndex`, `daysRemaining`, `premiumCents`, `markPriceCents`, `intrinsicValueCents`, `breakEvenCentsPerUnit`, `cashToExerciseCents`, `maintenanceRequiredCents`, `marginCallCents` and `enablingTool`, all already computed or computable from `get_options` (`advanced-systems.ts:206-279`).
- Enable dry-run preview for the options domain (`registry.ts:218-230`) or add a dedicated read-only decide preview; `settle_option` already reports `settlementCashDeltaCents`, `marginReleasedCents`, `feeCents` and `realizedCents` (`advanced-systems.ts:1270-1305`).
- Project a per-position timeline into the run transcript for the AI cockpit: opened (strike, expiry, premium), nightly mark, settled (reason, cash).
- Keep premium, exercise rule and settlement engine-owned; no route may accept a caller price (`advanced-systems.ts:1186-1198`).

## Accessibility

- Keyboard path row -> detail -> Decide -> card choice -> confirm; focus is trapped in the sheet and returns to the row.
- Put/Call and status are text plus shape, never colour alone; the value bar has a text alternative ("current value $120 of $420 premium").
- Countdown is phase-based (`Nd`), not a live timer, so a student can pause; money uses `$`, thousands separators and `bu`.
- The scenario strip is a real table with headers; reduced motion removes the card rise but keeps every number.

## Player mental model and learnability

- **Prerequisites:** the student knows a price can move and that a contract commits them; an option is a right, not an obligation.
- **Likely misconception:** the premium is refundable if the option is not exercised. The detail must say "the premium was paid on day N and is spent either way", and `Let it expire` must read as premium lost, no further cost.
- **First success:** buy one small put on an already-harvested crop, read the summary, and see both decide cards before choosing.
- **Teaching order:** what an option is, premium and break-even, the expiry countdown, exercise versus expire, then cash, collateral and standing effects.
- **Safe practice:** one small contract in practice mode with a reminder set, where letting it expire is a legitimate, non-punished outcome.

## Usability risks

- **Exercising without enough cash** - prevention: the Exercise card is disabled with the shortfall and cash on hand; recovery: `Let it expire`, `Sell grain` or `Deposit margin` buttons.
- **Missing the expiry** - prevention: row countdown, `Expiring` group, one Inbox reminder and the deadline chip; recovery: the automatic outcome appears with a receipt and a lesson line.
- **Reading the mark as a guaranteed sale price** - prevention: `engine mark, not a sale price` on the detail and the three-scenario strip; recovery: break-even is shown beside the mark.
- **Trust risk: double-settling** - prevention: a settled row is read-only and links to its receipt; recovery: `ALREADY_SETTLED` is explained in plain words (`language.ts:6-25`) and the existing receipt is one click away.

## Emotional experience and pacing

- **Before:** curiosity with a little market tension.
- **During:** weighing two honest cards, with the cash constraint visible rather than discovered.
- **After:** satisfaction at a good call or calm acceptance of a spent premium.
- **Peak and ending:** the Decide confirm is the peak; the net-after-premium receipt is the ending.

## Juice and feedback moments

- **Option opened** (level 1): the row rises in with premium and countdown; reduced motion: instant row; sound: none.
- **Decide sheet** (level 1): the two net outcomes settle side by side; reduced motion: same; sound: none.
- **Exercise settled** (level 3, milestone only): receipt lines count up to the settled net; reduced motion: final receipt; sound: none.
- **Expiry** (level 1): the row closes with a quiet "premium spent" note; reduced motion: same; sound: none.

## Open questions

- Does the automatic exercise-by-moneyness rule teach the decision better than an explicit player choice, or does it hide the decision the prompt wants the player to make?
- Is one put on a harvested crop enough for "right, not obligation" to stick, or does it need one deliberate expiry first?
- Should a missed expiry be allowed once on purpose as a safe lesson, or should reminders always intervene?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The option row shows premium, strike, size and `expires in Nd`.
- [ ] The Decide sheet shows the exercise net, the expire outcome and the cash needed.
- [ ] The option's market value is labelled as the engine mark, never as a sale price.
- [ ] A missed expiry produces a clear receipt, never a silent loss or a crash.
- [ ] The AI cockpit can replay the option decision without changing the farm.

## Core dependencies (out of scope)

- The premium curve, exercise rule and settlement amounts are engine-owned (`options.ts`).
- Nightly expiry and margin-call notices must reach the Inbox and the deadline list.
- Standing-based premium and margin gates need structured reasons with an enabling tool.
- A dry-run preview for the options domain is required before the Decide sheet can promise numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - position book
- **Still open** (this report's own Gaps):
  - `OptionPositionView` (`protocol.ts:694-704`) carries no expiry, premium total, break-even or cash-to-exercise, so no screen can show the date or the decision honestly. - still open
  - `PositionBook` prints the raw status string and a per-unit premium with no countdown, value bar, or decide affordance (`market-depth.tsx:716-746`). - still open
  - `settle_option` has no curated action: the player must find "Settle option" in All farm tools, a tool-name surface the acceptance criteria forbid (`action-catalog.ts:1252-1268`, `tool-index-dialog.tsx:40-46`). - still open
  - The options domain is excluded from dry-run (`registry.ts:218-230`), so the ActionDialog Review step can only fail for both `open_option` and `settle_option` (`manager.ts:719-731`). - still open
  - Exercise is decided by the engine from moneyness (`advanced-systems.ts:1194-1205`); the UI never explains that the player is not choosing, which contradicts the prompt's Decide fantasy. - still open
  - The `option:expiry` deadline is a bare text line with the enabling tool name appended (`finance-desk.tsx:73-81`), not a card with amount at stake and an open link. - still open
  - No option-specific empty state, no `Records > Options` filters, no `Why this number?` drawer; Records groups raw records by kind (`records-dialog.tsx`). - still open
  - No AI-cockpit option book: the market desk has no read-only positions timeline and the trace panel is not mounted in the game screen. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
