# Net worth and forced liquidation - gameplay UX prompt

> Adapted from `prompts/sales-prompts/28-nav-forced-liquidation-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Read your farm like a balance sheet: know what you own, what it is really worth if you had to sell it tomorrow, and whether this season is making you richer or just busier.

## Goals

- Make net worth a first-class scoreboard with understandable buckets: cash, crops, animals, equipment, land, credits and debt.
- Distinguish book value from what a forced sale would actually pay, and explain the haircut.
- Let the player see how a sale moves value between buckets instead of magically creating it.
- Make the end-of-season outcome feel earned and rankable, with the reasons behind the rank.
- Use the liquidation view as a risk tool: "if prices fall, what is my farm worth then?"

## Where it appears

- **Guided Farm:** a Net worth card in the farm state column; a Balance sheet screen; a "What if I had to sell?" simulator; the season-end summary.
- **Manual:** the holdings valuation table, the liquidation estimate panel and the scoring readout.
- **AI cockpit:** the model's asset decisions with the NAV change each one caused, and the final rank outcome.

## Core loop

1. **Notice** the net worth card: total, change since last turn, and the largest bucket.
2. **Choose** a bucket to inspect: what is in it, book value, and realistic sale value.
3. **Simulate** a forced liquidation and see the haircut per bucket.
4. **Act:** sell an asset, pay down debt or hold for growth.
5. **Review** at season end: the ranked outcome with a breakdown of what helped and hurt.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open balance sheet | Net worth card | - | Bucket table with book and liquidation values |
| Inspect bucket | Balance sheet > bucket | - | Item list and valuation notes |
| Run liquidation what-if | Balance sheet > What if? | Price scenario | Estimated forced-sale total with haircuts |
| Sell an asset | Bucket > item > Sell | Item, buyer | Cash replaces the asset at realized value |
| View season outcome | Season end > Results | - | Rank, score basis and highlights |

- The asset sell form picks the asset from the bucket's own item list, shows its book value and expected realized value as read-only figures, and bounds the quantity to what the bucket holds; the what-if slider is a bounded number with a unit and a stated default scenario.

## Screens and panels

- **Net worth card:** big total, delta since last turn, mini bar of buckets, and a "liquidation view" toggle.
- **Balance sheet:** rows for each bucket with book value, liquidation value, haircut and note; liabilities shown in red-toned text with amounts.
- **Liquidation simulator:** a slider for market conditions and a per-bucket haircut preview.
- **Asset item drawer:** what it is, how it is valued, last sale comparables and a sell button.
- **Season results:** rank band, realized versus book value, and a "why" list.
- **Empty state:** "Nothing to value yet. Buy or grow your first asset."

## Feedback and consequences

- **Before commitment:** the sale preview shows book value, expected realized value and the haircut difference.
- **After commitment:** the bucket updates, cash rises and the net worth delta animates once.
- **Warnings:** "This asset is worth much less in a forced sale than on paper", "Selling now realizes a loss against book value", "Your debt is due before the season ends".
- **Honesty rule:** the number on the card is the same number used at scoring; there is no secret second formula.
- **In-dialog receipt:** selling an asset ends on a receipt stage in the item drawer - realized price, haircut, fees, cash after and net worth before and after - with a "Back to balance sheet" action; it stays until dismissed.
- **Deal visible before commitment:** the sell preview shows book value, expected realized value, the haircut difference, fees and the net worth after, beside the confirm button, before the sale is committed.

## Progression and unlocks

- **New player:** simple net worth (cash + inventory - debt) for the first weeks.
- **Mid game:** growing crops, perennials and equipment buckets; the liquidation view.
- **Later:** ecosystem credits, land value and the ranked season outcome with comparison to previous runs.

## Failure and recovery

- "You cannot cover the debt payment." -> "Sell an asset" with a list ranked by least damage.
- "This asset has no buyer right now." -> "Try the market later" or "Hold".
- "The liquidation value is below your loan balance." -> a solvency warning with options, not a game-over screen.
- A negative season still ends with a results page that explains the largest losses and one lesson for next time.

## Workers and automation

- Selling and hauling assets are chores; the crew panel shows the effort.
- The bookkeeper can auto-generate a weekly valuation report; the player still approves sales.
- In AI mode the cockpit shows NAV after each decision, so the model's wealth strategy is legible.

## Accessibility and comfort

- Keyboard path: Net worth card > Balance sheet > bucket > item.
- Positive and negative deltas use plus/minus signs and arrows, not green/red alone.
- Money is tabular, grouped and unit-labeled; large numbers use optional compact notation.
- The bucket bar has a text table alternative.
- Reduced motion disables the value-count-up animation.
- Keyboard path is complete: the balance sheet is a navigable table, the what-if slider is arrow-key operable, Escape closes the asset drawer and returns focus to its item row.
- At 360 px bucket rows stack (name, book value, liquidation value, haircut) as labelled pairs; the bucket bar's text-table alternative is the default on phones, and no table forces horizontal scroll.
- Axe is clean (no serious/critical) on the balance sheet and the liquidation simulator, and a bucket row's accessible name includes the bucket name and both values.

## Player mental model and learnability

- **Prerequisites:** the student knows assets can be bought and sold, and that debt must be repaid.
- **Likely misconception:** net worth is the sum of what things cost. Book value and forced-sale value differ by a haircut, and the card shows both on purpose.
- **First success:** open the balance sheet, inspect one bucket, run the liquidation what-if, and see the haircut per bucket with the estimate label.
- **Teaching order:** net worth card, buckets, book versus liquidation value, the what-if simulator, a sale moving value, the season rank and its "why" list.
- **Safe practice:** early weeks show only cash + inventory - debt; the simulator is a sandbox with a scenario slider and never sells anything.

## Usability risks

- **Reading the liquidation what-if as a forecast** - prevention: the simulator is labeled "estimate" with its scenario assumptions; recovery: the book value column stays visible beside it.
- **Expecting a sale to create net worth** - prevention: the sale preview shows book value, expected realized value and the haircut difference; recovery: the bucket update shows where the value went and fees explain the rest.
- **Panicking at a negative cash position** - prevention: the "cannot cover the debt payment" card offers ranked recovery options; recovery: sell the least-damaging asset, take a loan or renegotiate.
- **Trusting a different season score than the card** - prevention: the honesty rule - the card number is the scoring number; recovery: the results page shows realized versus book value and the rank basis.
- **A missing valuation read as zero** - prevention: an item with no market quote shows "not valued - no buyer right now", never $0, and is excluded from the liquidation total with a note; recovery: "Try the market later" or "Hold".
- **A disabled Sell with an invisible reason** - prevention: a sell button blocked by debt or no buyer says why on the button row; recovery: the ranked least-damage list or the debt-payment path.
- **Estimate dressed as settled** - prevention: the what-if total and every liquidation value carry "(estimate)" until an actual sale posts the realized price.

## Emotional experience and pacing

- **Before:** curiosity and a little anxiety about money.
- **During:** analytical calm while inspecting buckets; tension at a shortfall.
- **After:** clarity, even in a bad year - the loss is explained, not hidden.
- **Peak and ending:** the season results rank is the peak; the "why" list with one lesson is the ending. Remove shame: a negative season still gets a fair explanation.

## Juice and feedback moments

- **Net worth delta** (level 2): the total counts once after a sale and the bucket bar shifts; reduced motion: static numbers; sound: none.
- **Liquidation toggle** (level 1): book values crossfade to liquidation values with haircut labels; reduced motion: instant switch; sound: none.
- **Season rank reveal** (level 3): the rank band appears with the realized-value basis; reduced motion: static results; sound: a short fanfare, opt-in.
- **Solvency warning** (level 2): an amber warning panel with options, not a red game-over; reduced motion: static panel; sound: none.

## Open questions

- Do students understand a haircut better as a percentage or as a dollar drop from book value?
- Is the net worth card motivating throughout the season, or only at the end?
- Which bucket do students inspect first, and does that reveal whether the mental model is right?

## Acceptance criteria

- [ ] Net worth is visible at all times in Guided Farm and updates after every sale.
- [ ] Each bucket shows book value and liquidation value with the haircut explained.
- [ ] A sale moves value from an asset bucket to cash at the realized price, and the total changes only by the realized difference and fees.
- [ ] The liquidation simulator is clearly labeled as an estimate.
- [ ] Season outcomes show the rank and the realized-value basis.
- [ ] Debt is visible with due dates and consequences.
- [ ] A shortfall gives ranked recovery options instead of a dead end.
- [ ] The result appears in the journal and inbox and links to the asset and receipt.
- [ ] No bucket id, asset id or JSON appears on the balance sheet; ids are confined to the item drawer's disclosure.
- [ ] Every money figure is unit-labelled and tabular, book and liquidation values are distinguished, and the what-if is labelled an estimate with its scenario assumptions.
- [ ] The sell preview shows book value, realized value, haircut and net worth after beside the confirm button, and the sale ends on an in-dialog receipt.
- [ ] The bucket bar has a text-table alternative and the sheet is axe-clean with no horizontal overflow at 360 px.
- [ ] A test names the honesty rule: the card total and the season score are computed from the same value.

## Core dependencies (out of scope)

- Haircut percentages, bucket definitions and scoring formulas are engine and scoring calibration.
- What counts as a saleable asset and its realized price is catalog and market truth.
- Rank thresholds and outcome bands are scoring rules; the UI explains them but cannot change them.
