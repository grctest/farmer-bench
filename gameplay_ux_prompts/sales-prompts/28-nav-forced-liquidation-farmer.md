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

## Acceptance criteria

- [ ] Net worth is visible at all times in Guided Farm and updates after every sale.
- [ ] Each bucket shows book value and liquidation value with the haircut explained.
- [ ] A sale moves value from an asset bucket to cash at the realized price, and the total changes only by the realized difference and fees.
- [ ] The liquidation simulator is clearly labeled as an estimate.
- [ ] Season outcomes show the rank and the realized-value basis.
- [ ] Debt is visible with due dates and consequences.
- [ ] A shortfall gives ranked recovery options instead of a dead end.
- [ ] The result appears in the journal and inbox and links to the asset and receipt.

## Core dependencies (out of scope)

- Haircut percentages, bucket definitions and scoring formulas are engine and scoring calibration.
- What counts as a saleable asset and its realized price is catalog and market truth.
- Rank thresholds and outcome bands are scoring rules; the UI explains them but cannot change them.
