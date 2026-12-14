# Net worth and forced liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/28-nav-forced-liquidation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** NAV is a single HUD line and one Money-desk panel with asset/liability buckets and a residual check, and the Settlement desk already has insolvency priority, recovery, discharge and recap tabs plus a forced-liquidation-window deadline; but there is no net-worth card with a delta or bucket bar, no book-versus-liquidation columns, no what-if simulator, no asset drawer with comparables and a sell verb, and the NAV basis (holding or forced) never reaches the screen.

## What the prompt asks for

- Net worth as a first-class scoreboard with understandable buckets: cash, crops, animals, equipment, land, credits and debt.
- Book value distinguished from what a forced sale would pay, with the haircut explained.
- A sale that visibly moves value between buckets instead of creating it.
- A season outcome that feels earned and rankable, with the reasons behind the rank.
- A liquidation view usable as a risk tool: "if prices fall, what is my farm worth then?"
- Actions: open the balance sheet, inspect a bucket, run a what-if, sell an asset, view the season outcome.
- Warnings for a deep forced-sale haircut, a realized loss against book, and debt due before season end.
- An honesty rule: the number on the card is the number used at scoring, with no secret second formula.
- Progressive disclosure from cash + inventory - debt to perennials, credits, land and a ranked outcome compared across runs.
- Recovery from a shortfall as ranked options, never a dead-end game-over screen.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Net worth card with total, delta, bucket bar | partial | partial | no | one text line `farm-summary.tsx:80-82` built in `view-model.ts:286-290`; no delta or bar |
| Balance sheet with buckets | partial | partial | no | `finance-desk.tsx:773-809`; buckets parsed in `finance-plan.ts:441-474` |
| Book vs liquidation value per bucket | no | no | no | the NAV panel renders one cents value per bucket (`finance-desk.tsx:275-283`) |
| Haircut explained | no | no | no | haircut table exists only in scoring `scoring.ts:1077-1109` |
| Liquidation what-if simulator | no | no | no | no scenario control anywhere in `src/_astro/src` |
| Asset item drawer with comparables and sell | partial | partial | no | `assetSales` raw slice `market-desk.tsx:729`; `sell-machine` action `action-catalog.ts:527-532` |
| Season outcome with rank and why | partial | partial | no | recap `season-recap.tsx:96-160`, score rows `season-recap.ts:165-232`; `FarmScoreView` has no rank field (`protocol.ts:148-154`) |
| Debt visible with due dates | yes | yes | no | obligations panel `finance-desk.tsx:1020-1045`; finance calendar `finance-desk.tsx:1073-1087` |
| Shortfall ranked recovery options | partial | partial | no | forced window appears as a deadline (`observe.ts:3591-3610`); priority/recovery tabs `settlement-desk.tsx:599-649` |
| NAV basis labelled (holding vs forced) | no | no | no | basis exists in `facade.ts:394-405`; `FinanceView.navBasis` optional `protocol.ts:132-138` but not set by `observation.ts:1035-1043` |
| Journal/inbox link to asset and receipt | partial | partial | no | inbox details `journal-panel.tsx:294-342`; no asset link |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- NAV is demoted: it is appended to the Cash/Debt line (`view-model.ts:286-290`), while the Money desk spends its top panels on Exposure, Credit line and Borrowing base before NAV (`finance-desk.tsx:524-581`), so the scoreboard number is not glanceable.
- There is no liquidation basis in the UI: `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1077-1109`) and `forcedLiquidationNav` (`scoring.ts:1270-1290`) are never projected, so the player cannot see the gap the prompt calls the haircut.
- The NAV panel shows a residual `pass`/`fail` (`finance-desk.tsx:791-806`) but not the holding-minus-forced difference, which is the number that matters when a bank asks what the farm would fetch.
- The basis is silently dropped at the wire: `RunNavSnapshot.navBasis` (`facade.ts:126-140`) exists, `FinanceView.navBasis` is declared (`protocol.ts:132-138`), yet `buildTurnContext` sets only `navCents` (`observation.ts:1035-1043`) - a bankrupt farm could show a forced NAV in the HUD without saying so.
- No bucket inspection: the ledger rows (`finance-desk.tsx:275-283`) are static labels and amounts, with no item list, valuation note, or sale comparables behind them.
- The Settlement desk's priority/recovery/discharge tabs read generic records (`settlement-plan.ts:268-364`), so they stay empty until an insolvency-shaped record exists; there is no "what if I had to sell?" sandbox at all.
- The season rank is not a rank: the recap shows terminal NAV, components and gates (`season-recap.ts:165-232`), but the score payload has only `outcome`, `profitable`, `profitCents`, `opening` and `terminal` (`protocol.ts:148-154`), so no band or comparison to previous runs can be shown.
- A shortfall is a deadline row, not a decision surface: `forcedWindowDeadline` (`scoring.ts:1854-1900`) surfaces as text in the deadline list (`finance-desk.tsx:1021-1045`) with no ranked options, no "sell this first", and no preview.
- The overdraft distress path (`credit.ts:574-650`) posts a fee and a rating downgrade with no dedicated bank-sheet explanation.

## Proposed UX

- **Net worth card** (farm state column, above the journal): large total, a signed delta since last turn with an arrow and plus/minus, a five-segment bucket bar, and a `Liquidation view` toggle. Sub-line: "Holding value" or "Forced-sale estimate - 18% haircut" with the basis named. Clicking any segment opens the balance sheet focused on that bucket.
- **Balance sheet screen** (Money desk, first panel): rows for each bucket with columns Book, Forced, Haircut (both `-$` and `%`), and a note; liabilities in a separate red-toned block with due dates. A footer identity line proves assets - liabilities = NAV and shows the residual as a check, not a score.
- **Liquidation simulator** (inside the balance sheet, one disclosure layer down): a market-conditions slider with three labelled stops (as-is, soft, stressed), a per-bucket haircut preview, and a big "Estimated forced-sale total" stamped `estimate`. It never sells anything; a `Sell an asset` button leaves the sandbox for the chooser.
- **Asset item drawer**: name, condition, book value, last comparable sale, expected realized value, the haircut, and a `Sell` verb with a preview (book, realized, loss) and confirmation. Receipts land in the journal and inbox.
- **Solvency panel** (replaces the raw deadline row when the forced window is imminent): a calm amber card - "Debt due day 212, $18,000; cash + saleable assets $15,400" - with ranked options: sell least-damaging asset, draw the line, renegotiate, or hold. Each option shows its effect on NAV.
- **Season results**: rank band, realized versus book, the "why" list (best and worst decisions with dollar effects), and one lesson; a negative season gets the same fair explanation.
- **Primary flow**: HUD card -> balance sheet -> bucket -> item -> what-if or sell -> preview -> confirm -> bucket update with delta -> season results.

## Data and server needs

- Add `navBasis` to the turn-context finance view (`observation.ts:1035-1043`) from `navSnapshot` (`facade.ts:394-405`).
- Project a dual-basis breakdown: per bucket holding cents, forced cents and haircut, plus the totals from `computeNav`/`forcedLiquidationNav` (`scoring.ts:1208-1290`) and `navBasisLabels` (`scoring.ts:178`).
- Expose the liquidation scenario parameters or a server-side what-if endpoint so the simulator cannot invent haircuts; rerun the same `assembleNav` fold with the selected haircut table (`scoring.ts:1048-1059`).
- Add rank and comparison fields to `FarmScoreView` (`protocol.ts:148-154`): rankBand, percentile or prior-run comparison, and the basis used.
- Publish `forcedWindowDeadline`'s amount, severity and affected ids as a typed deadline view - `TurnContext.deadlines` is still `readonly unknown[]` (`protocol.ts:1198`) - plus a ranked-options projection.
- Project asset sale quotes (parcels, structures, machines) already computed in `observe-views.ts:1412-1455` into a typed slice instead of an `unknown` engine slice.
- Route/redaction: keep exact haircut inputs visible in Manual and evidence, and keep competitor or NPC valuations out.

## Accessibility

- Keyboard path: Net worth card -> Balance sheet -> bucket list -> item -> what-if or Sell; the simulator slider supports arrow keys with the value announced.
- Positive and negative deltas use signs, words and arrows, not green/red alone; the bucket bar has a text table alternative.
- Money is tabular, grouped and unit-labelled; large totals offer an optional compact notation with the full number on focus.
- The haircut is readable as both a dollar drop and a percentage, since the prompt asks which one teaches better.
- Reduced motion disables the count-up and the bar shift; the settled value appears at once.
- `estimate` versus `settled` is a text stamp on every projected number; the mode badge stays visible.

## Player mental model and learnability

- **Prerequisites:** assets can be bought and sold, debt must be repaid, and cash is not the same as wealth.
- **Likely misconception:** net worth is the sum of what things cost. Book value and forced-sale value differ by a haircut, and the card shows both on purpose.
- **First success:** open the balance sheet, inspect one bucket, run the what-if, and see the haircut per bucket under an `estimate` label.
- **Teaching order:** NAV card -> buckets -> book versus forced -> what-if -> one sale moving value -> season rank and its "why" list.
- **Safe practice:** early weeks show only cash + inventory - debt; the simulator is a sandbox with a scenario slider and never sells; a sale is always previewed before confirmation.

## Usability risks

- **Reading the what-if as a forecast** - prevention: the panel is stamped `estimate`, lists its scenario assumptions, and keeps the book column visible; recovery: the season results show realized versus book and explain the difference.
- **Expecting a sale to create net worth** - prevention: the preview shows book, realized and the haircut difference; recovery: the bucket update shows where value moved and fees explain the rest.
- **Panicking at negative cash** - prevention: the solvency card offers ranked options instead of a red screen; recovery: selling the least-damaging asset or drawing the line visibly changes NAV.
- **Trusting a different season score than the card** - prevention: the honesty rule is printed on both ("same number as scoring"); recovery: the results page shows realized versus book and the basis labelled holding or forced.

## Emotional experience and pacing

- **Before:** curiosity and a little money anxiety.
- **During:** analytical calm while inspecting buckets; tension at a shortfall.
- **After:** clarity even in a bad year - the loss is explained, not hidden.
- **Peak and ending:** the season rank reveal is the peak; the "why" list with one lesson is the ending. Remove shame: a negative season still gets a fair explanation and a next step.

## Juice and feedback moments

- **Net worth delta** (level 2): after a sale the total counts once to the settled value and the bucket bar shifts; reduced motion: static numbers with a 150ms highlight; sound: none.
- **Liquidation toggle** (level 1): book values crossfade to forced values with haircut labels; reduced motion: instant switch; sound: none.
- **Season rank reveal** (level 3, first completion only): the rank band stamps in with the realized-value basis; reduced motion: static results; sound: a short fanfare, opt-in.
- **Solvency warning** (level 2): an amber card with options, not a red game-over; reduced motion: static card; sound: none.

## Open questions

- Do students understand a haircut better as a percentage or as a dollar drop from book?
- Is the net worth card motivating throughout the season or only at the end?
- Which bucket do students inspect first, and does that reveal whether the mental model is right?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Net worth is visible at all times in Guided Farm and updates after every sale.
- [ ] Each bucket shows book value and liquidation value with the haircut explained.
- [ ] A sale moves value from an asset bucket to cash at the realized price, and the total changes only by the realized difference and fees.
- [ ] The liquidation simulator is clearly labelled as an estimate.
- [ ] Season outcomes show the rank and the realized-value basis.
- [ ] Debt is visible with due dates and consequences.
- [ ] A shortfall gives ranked recovery options instead of a dead end.
- [ ] The result links to the asset and the receipt from the journal/inbox.

## Core dependencies (out of scope)

- Haircut percentages, bucket definitions and scoring formulas are engine and scoring calibration (`scoring.ts:1077-1109`).
- What counts as a saleable asset and its realized price is catalog and market truth.
- Rank thresholds and outcome bands are scoring rules; the UI explains them but cannot change them (`scoring.ts:1318-1330`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - NAV is demoted: it is appended to the Cash/Debt line (`view-model.ts:286-290`), while the Money desk spends its top panels on Exposure, Credit line and Borrowing base before NAV (`finance-desk.tsx:524-581`), so the scoreboard number is not glanceable.
  - There is no liquidation basis in the UI: `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1077-1109`) and `forcedLiquidationNav` (`scoring.ts:1270-1290`) are never projected, so the player cannot see the gap the prompt calls the haircut.
  - The NAV panel shows a residual `pass`/`fail` (`finance-desk.tsx:791-806`) but not the holding-minus-forced difference, which is the number that matters when a bank asks what the farm would fetch.
  - The basis is silently dropped at the wire: `RunNavSnapshot.navBasis` (`facade.ts:126-140`) exists, `FinanceView.navBasis` is declared (`protocol.ts:132-138`), yet `buildTurnContext` sets only `navCents` (`observation.ts:1035-1043`) - a bankrupt farm could show a forced NAV in the HUD without saying so.
  - No bucket inspection: the ledger rows (`finance-desk.tsx:275-283`) are static labels and amounts, with no item list, valuation note, or sale comparables behind them.
  - The Settlement desk's priority/recovery/discharge tabs read generic records (`settlement-plan.ts:268-364`), so they stay empty until an insolvency-shaped record exists; there is no "what if I had to sell?" sandbox at all.
  - The season rank is not a rank: the recap shows terminal NAV, components and gates (`season-recap.ts:165-232`), but the score payload has only `outcome`, `profitable`, `profitCents`, `opening` and `terminal` (`protocol.ts:148-154`), so no band or comparison to previous runs can be shown.
  - A shortfall is a deadline row, not a decision surface: `forcedWindowDeadline` (`scoring.ts:1854-1900`) surfaces as text in the deadline list (`finance-desk.tsx:1021-1045`) with no ranked options, no "sell this first", and no preview.
  - The overdraft distress path (`credit.ts:574-650`) posts a fee and a rating downgrade with no dedicated bank-sheet explanation.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
