# Net worth and forced liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/28-nav-forced-liquidation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - NAV is visible in the header and the Finance desk with a bucketed breakdown and an assets-minus-liabilities-minus-NAV residual check, and the Settlement desk already renders a liquidation priority stack, recovery sources, a discharge plan and a shortfall/surplus recap; but there is no liquidation what-if, no book-versus-forced-sale haircut per bucket, no sell-from-bucket preview and no rank-band outcome with a "why" list.

## What the prompt asks for

- Net worth as a first-class scoreboard with understandable buckets: cash, crops, animals, equipment, land, credits and debt.
- Book value distinguished from what a forced sale would pay, with the haircut explained.
- A sale shown moving value between buckets instead of creating it.
- An end-of-season outcome that feels earned and rankable, with reasons behind the rank.
- The liquidation view used as a risk tool: "if prices fall, what is my farm worth then?"
- Guided Farm: a Net worth card, a balance sheet, a "What if I had to sell?" simulator and a season-end summary.
- Manual: the holdings valuation table, the liquidation estimate panel and the scoring readout.
- AI cockpit: the model's asset decisions with the NAV change each caused, and the final rank outcome.
- Specific controls: an asset picked from the bucket's own item list, read-only book and expected realized figures, a bounded quantity, and a bounded what-if slider with a stated default scenario.
- Warnings for a big forced-sale haircut, a realized loss and debt due before season end; an honesty rule that the card number is the scoring number.
- An in-dialog receipt for an asset sale with a "Back to balance sheet" action, and the deal visible before commitment.
- Accessibility: deltas with plus/minus and arrows, tabular grouped money, compact notation, a text-table alternative for the bucket bar, reduced motion, a navigable table, an arrow-key slider, focus return, 360 px stacking and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Net worth always visible with a delta and largest bucket | partial | partial | no | The farm header prints a muted `debt ... · net worth ...` line (`farm-summary.tsx:226-234`); the Finance desk has a NAV chip and a debt/NAV gauge (`finance-desk.tsx:721-731`, `:984-992`); no delta since last turn and no bucket bar. |
| Balance sheet with buckets, book value and liquidation value | partial | partial | no | Assets and liabilities render as a ledger with a NAV total and a residual check (`finance-desk.tsx:1297-1323`, `finance-plan.ts:441-477`); there is no liquidation column or haircut. |
| Inspect a bucket to its items and valuation notes | partial | partial | no | Records are grouped in generic lists (`finance-desk.tsx:702-714`); there is no bucket-to-item drawer with valuation notes. |
| Forced-liquidation simulator with a price scenario | no | no | no | No simulator exists; the Settlement desk's recovery tab is a static report of records (`settlement-desk.tsx:658-681`). |
| Haircut explained per bucket | partial | partial | no | Recovery rows name asset classes and values (`settlement-plan.ts:142-178`, `settlement-desk.tsx:658-681`); no haircut percentage or book-versus-realized pair. |
| Sell an asset with a preview and receipt | partial | partial | partial | Generic action forms and the receipt stage (`action-dialog.tsx:421-455`, `:883-981`); no bucket context, no book/realized/haircut lines, and no "Back to balance sheet" action. |
| Season outcome with rank and realized-value basis | partial | partial | no | The season recap shows money settled versus estimated and score components/gates (`season-recap.tsx:143-173`); no rank band with a realized-versus-book explanation. |
| Debt visible with due dates and consequences | yes | yes | partial | Deadlines feed the Finance desk's nearest-deadline chip and Obligations panel (`finance-desk.tsx:715-720`, `:992`, `:1544-1546`); the Settlement recap also reports obligations (`settlement-desk.tsx:705-751`). |
| Shortfall gives ranked recovery options | partial | partial | no | The settlement recap states a shortfall in one sentence (`settlement-plan.ts:377-404`) and the priority stack mirrors the insolvency order (`:71-135`); there is no least-damage ranked action list. |
| Honesty rule: card number equals scoring number | partial | partial | no | The Finance residual checks assets against liabilities and NAV (`finance-desk.tsx:1313-1323`) and the Integrity desk repeats it (`integrity-desk.tsx:1409-1433`); no test or UI statement ties the card to the season score. |
| Missing valuation shown as "not valued", never $0 | partial | partial | no | Recovery sources with no reported value are omitted rather than zeroed (`settlement-plan.ts:301-323`); no per-item "no buyer right now" state. |
| Estimate versus settled labelling | partial | partial | no | The season recap separates settled and estimated money (`season-recap.tsx:143-158`); liquidation and what-if values do not exist to label yet. |
| Empty state | yes | n/a | n/a | "No asset or liability buckets reported." (`finance-desk.tsx:1302-1304`) |
| Keyboard, 360 px and axe | partial | partial | no | The finance ledger is a table and the NAV panel is text; no arrow-key slider exists, no 360 px test and no axe test in `src/_astro/tests`.

## Gaps

- The net worth card is one muted line in the header (`farm-summary.tsx:231-234`). There is no prominent total, no change since last turn, no mini bucket bar and no liquidation toggle.
- The balance sheet reports book buckets only. Nothing publishes a forced-sale value or haircut per bucket, so the player cannot see the difference the prompt is built around (`finance-desk.tsx:1297-1323`).
- There is no what-if simulator and no scenario slider; the recovery rows are static record matches (`settlement-plan.ts:301-323`).
- There is no asset item drawer with last-sale comparables, and the sell preview never shows book value, expected realized value, the haircut or net worth after (`action-dialog.tsx:457-511` shows a generic estimate).
- The Settlement priority/recovery/discharge tabs are excellent evidence but sit in a different desk from NAV, with no bridge sentence connecting them to the balance sheet (`settlement-desk.tsx:631-752`).
- A shortfall produces a warning and a sentence, not a ranked least-damage list of actions with each option's effect on NAV (`settlement-plan.ts:377-404`).
- Season results show score rows but not a rank band or a "why" list comparing realized with book value (`season-recap.tsx:160-173`).
- The honesty rule is not stated to the player, and nothing tests that the header NAV and the season score use the same value.
- Debt due dates exist, but there is no "this payment is due before the season ends and here is the cash gap" card combining deadlines with NAV.

## Proposed UX

- **Net worth card** (farm state column): a large NAV total, a signed delta since last turn, a segmented mini bar of buckets and a "Liquidation view" toggle. The toggle cross-fades each bucket to its forced-sale value with a haircut label, never hiding the book value.
- **Balance sheet screen** (Finance desk): bucket rows as labelled pairs - book value, liquidation value, haircut, short note - with liabilities in a separate toned section and total assets, liabilities and NAV summed at the bottom. Rows expand to an item list.
- **What-if simulator**: a bounded scenario slider (for example 70-130% of current prices) with a stated default, a per-bucket haircut preview and an "(estimate)" chip on every resulting number. It never sells anything.
- **Asset item drawer**: what it is, how it is valued, comparables, a Sell button, and a sell preview with book, expected realized, haircut, fees and NAV after beside the confirm.
- **Sale receipt**: realized price, haircut, fees, cash after and NAV before/after, with "Back to balance sheet".
- **Season results**: rank band, realized versus book value, and a "why" list of the three largest movers plus one lesson.
- **Shortfall card**: cash gap, then ranked options - sell these assets (least NAV damage first), draw the operating line, renegotiate - each with its projected NAV after.
- Primary flow: read the NAV card → open a bucket → simulate a downturn → sell or hold → review the ranked outcome.

## Data and server needs

- Per-bucket liquidation values and haircut percentages from the engine; the recovery matcher is a client approximation today (`settlement-plan.ts:142-178`).
- Asset-level comparables and a buyer-availability state so "no buyer right now" is a real state, not an empty row.
- A ranked asset-sale ordering with each option's NAV effect for the shortfall card.
- The season rank band plus its realized-value basis and the "why" components, alongside the existing score rows (`season-recap.tsx:160-173`).
- A NAV delta since last turn, or the opening NAV and settled deltas (the Integrity desk currently says these are not published, `integrity-desk.tsx:1007-1021`).
- A published statement that the header NAV and the season score share one value, so the UI can repeat it honestly.
- The what-if scenario model must come from the engine or be clearly labelled a UI estimate with its assumptions; the UI cannot invent haircut math.

## Accessibility

- Positive and negative deltas use plus/minus signs and arrows, not green/red alone.
- Money is tabular, grouped and unit-labelled; large values offer optional compact notation.
- The bucket bar has a text-table alternative, and on phones the table is the default.
- Keyboard path: Net worth card > Balance sheet > bucket > item; the what-if slider is arrow-key operable; Escape closes the drawer and returns focus to its item row.
- At 360 px bucket rows stack as labelled pairs (name, book, liquidation, haircut), and no table forces horizontal scroll.
- Reduced motion disables count-ups and the toggle crossfade; the values are shown at once.
- Axe-clean balance sheet and simulator, with each bucket row's accessible name including the bucket and both values.

## Player mental model and learnability

- **Prerequisites:** the player knows assets can be bought and sold and that debt must be repaid.
- **Likely misconception:** net worth is what things cost. Book and forced-sale value differ by a haircut, and the card shows both on purpose.
- **First success:** open the balance sheet, inspect one bucket, run the what-if and see the haircut per bucket with an estimate label.
- **Teaching order:** NAV card, buckets, book versus liquidation, the simulator, a sale moving value, the season rank and its "why" list.
- **Safe practice:** early weeks show only cash plus inventory minus debt; the simulator is a sandbox with a scenario slider that never sells.

## Usability risks

- **Reading the what-if as a forecast** - prevention: an "(estimate)" label and the scenario assumptions, with book value still visible beside it; recovery: the assumptions expand.
- **Expecting a sale to create net worth** - prevention: the preview shows book, expected realized and the haircut difference; recovery: the receipt shows where value went and fees explain the rest.
- **Panicking at a negative cash position** - prevention: a shortfall card with ranked options; recovery: sell the least-damaging asset, draw the line or renegotiate.
- **Trusting a season score that differs from the card** - prevention: the honesty rule is stated; recovery: the results page shows realized versus book value and the rank basis.
- **A disabled Sell with an invisible reason** - prevention: the button row says why (debt block, no buyer); recovery: the ranked list or the debt path.
- **Estimate dressed as settled** - prevention: what-if totals and liquidation values carry "(estimate)" until a sale posts the realized price.

## Emotional experience and pacing

- **Before:** curiosity and a little money anxiety.
- **During:** analytical calm while inspecting buckets; tension at a shortfall.
- **After:** clarity, even in a bad year - the loss is explained, not hidden.
- **Peak and ending:** the season rank is the peak; the "why" list with one lesson is the ending. A negative season still gets a fair explanation.

## Juice and feedback moments

- **NAV delta** (level 2): the total counts once after a sale and the bucket bar shifts; reduced motion: static numbers; sound: none.
- **Liquidation toggle** (level 1): book values cross-fade to liquidation values with haircut labels; reduced motion: instant switch; sound: none.
- **Season rank reveal** (level 3): the rank band appears with the realized-value basis; reduced motion: static results; sound: an opt-in short fanfare.
- **Solvency warning** (level 2): an amber panel with options, not a red game-over; reduced motion: static panel; sound: none.

## Open questions

- Do students understand a haircut better as a percentage or as a dollar drop from book value?
- Is the net worth card motivating through the season, or only at the end?
- Which bucket do students inspect first, and does that reveal whether their mental model is right?

## Acceptance criteria

- [ ] Net worth is visible at all times in Guided Farm and updates after every sale.
- [ ] Each bucket shows book value and liquidation value with the haircut explained.
- [ ] A sale moves value from an asset bucket to cash at the realized price; the total changes only by the realized difference and fees.
- [ ] The liquidation simulator is clearly labelled an estimate with its scenario assumptions.
- [ ] Season outcomes show a rank band and the realized-value basis.
- [ ] Debt is visible with due dates and consequences, and a shortfall gives ranked options instead of a dead end.
- [ ] A missing valuation reads "not valued - no buyer right now", never $0.
- [ ] The sell preview shows book, realized, haircut and NAV after, and ends on an in-dialog receipt with "Back to balance sheet".
- [ ] No bucket id, asset id or JSON appears on the balance sheet; ids are confined to the item drawer's disclosure.
- [ ] The bucket bar has a text-table alternative and the sheet is axe-clean with no horizontal overflow at 360 px.
- [ ] A test names the honesty rule: the card total and the season score are computed from the same value.

## Core dependencies (out of scope)

- Haircut percentages, bucket definitions and scoring formulas are engine and scoring calibration.
- What counts as a saleable asset and its realized price is catalog and market truth.
- Rank thresholds and outcome bands are scoring rules; the UI explains them but cannot change them.
