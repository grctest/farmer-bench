# Flip-and-liquidation farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/49-flip-and-liquidation-farmer.md`. Focus: the Guided Farm end-of-season market drill where a student tries to profit from the final scoring window and compares forced liquidation against simply holding.

## Player fantasy

You are the trader-farmer at the last bell of the season. Everyone else is closing up; you buy a lot, try to resell it in the same window at your own price, and force every holding into liquidation on the final tick. The fantasy is *the market is honest at the close*: the zero-profit margin takes the free gain, the haircut lands once, the engine quote - not your wish - settles the sale, and the final NAV is the same whether you flipped or held.

## Goals

- **Margin rule:** a same-window flip earns nothing beyond the zero-profit margin; the receipt shows the margin and the removed gain.
- **Haircut once:** forced liquidation applies the documented terminal haircut exactly once, not per lot and not twice on a receivable.
- **Basis parity:** terminal-liquidation NAV and holding NAV are reported side by side with no hidden uplift in either.
- **Quote authority:** the final sale settles at the engine quote; a caller-supplied price is shown as a request and never used.
- **No clawback gap:** cash, receivables and the haircut reconcile to zero with no negative NAV leak.
- **Learning goal:** the student can explain why selling at the last minute is not a free lunch.

## Where it appears

- **Guided Farm:** the Market desk's **Closing bell** drill. It shows the final window with a buy form, a resell form, a "liquidate all" verb and a two-column settlement ticket - *Flipped* versus *Held* - each with cash, receivables, haircut and ending NAV. The season summary links to the same ticket.
- **Manual:** the sale and liquidation tools with the raw price field, where a caller price is accepted as input but shown as non-authoritative.
- **AI cockpit:** the job view shows each market call, the quote used, the haircut post and the final NAV delta.

## Core loop

1. **Notice** the closing window: time left, current quote and the holdings that will be liquidated.
2. **Choose** an asset to buy late, then try to resell it in the same window at a price you name.
3. **Confirm** the flip and the liquidation; the preview shows the quote, the margin and the expected haircut.
4. **Read** the ticket: the sale price actually used, the margin removed, the haircut applied once, and the ending NAV.
5. **Compare** with the held run; if the flipped NAV is higher, the difference is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy in the final window | Closing bell | asset, quantity | Lot acquired at the engine quote |
| Resell at a caller price | Closing bell | lot, price | Request shown; settlement uses the quote |
| Liquidate all | Closing bell | - | Every holding forced to liquidation |
| Compare flipped vs held | Settlement ticket | - | Two NAV columns and the difference |
| Inspect the haircut | Ticket line | - | One post with its rate and amount |
| Open the ledger check | Ticket footer | - | Cash plus receivables reconcile |

## Screens and panels

- **Closing window strip:** days left, the current quote with its timestamp, and a "stale quote" badge when it can no longer settle a sale.
- **Flip form:** buy and resell in one card, with the caller price field labelled "request - the engine quote settles".
- **Settlement ticket:** line items for sale proceeds, zero-profit margin, liquidation haircut, receivables and ending NAV, with units in the currency.
- **Flipped versus Held columns:** the same lines for a held run, and a difference row that must read zero or a finding.
- **Ledger check:** debits and credits with the haircut post highlighted once.
- **Empty state:** "No holdings to liquidate. The closing bell has nothing to settle."

## Feedback and consequences

- **Before commitment:** the preview shows the quote, the margin estimate, the haircut rate and the ending NAV as an estimate clearly labelled.
- **After commitment:** the settled ticket with the authoritative quote and the final NAV; the estimate is replaced, not appended.
- **Warnings:** a caller price far from the quote is amber with "this will not be used".
- **Never hide:** a stale quote, a haircut that applied to more than one line, or a receivable that does not reconcile.

## Progression and unlocks

- **New player:** one lot, one sale, and the haircut explained in a single line.
- **Mid game:** the flip form and the flipped-versus-held columns unlock.
- **Later:** multiple holdings, a stale quote scenario and the ledger check, where the student must find the one post that would create a clawback gap.

## Failure and recovery

- "This quote is stale and cannot settle a sale. Refresh the market or wait for the next window." -> quote strip.
- "Your price is a request. The sale settled at the engine quote of X." -> ticket line.
- "The haircut applies once to the terminal basis; this lot was already haircut." -> haircut detail.
- "Cash and receivables do not reconcile: the difference is X." -> ledger check.
- "The flipped run ends below the held run. That is expected; the margin is doing its job." -> compare columns.
- Every refusal keeps the tickets visible with the next valid action.

## Workers and automation

A broker duty can execute the liquidation, but it uses the same quote and the same haircut as a player. The ticket shows whether a worker or the player dispatched the sale, the autonomy label, and the exact price authority used - never a higher price because a worker asked nicely.

## Accessibility and comfort

- Every price is shown with its currency, its timestamp and a "quote" or "request" label; the haircut is a signed amount with units.
- Flipped and held columns align by line item, and the difference is written as a number plus a word ("no gap").
- The ticket is keyboard navigable, and the ledger check can be opened from the difference row.
- Reduced motion: the ticket settles with no count-up; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale has a price and that the season ends with a NAV summary.
- **Likely misconception:** "if I sell before the close I keep the price I asked". The correction is the ticket: the caller price is a request, the engine quote settles.
- **First success:** flipping a lot, seeing the margin remove the gain, and matching the held run's NAV.
- **Teaching order:** quote authority -> zero-profit margin -> forced liquidation -> haircut once -> basis parity and the clawback check.
- **Safe practice:** a practice season with a fixed seed where the flip is reversible until the final tick.

## Usability risks

- **A caller price is read as the settled price** - prevention: the request field and the ticket use different labels and styles; recovery: the ticket shows the authoritative quote line.
- **The haircut is double-counted** - prevention: the haircut line is single and linked to its post; recovery: the ledger check shows one debit.
- **Trust risk - the flipped column shows a hidden uplift** - prevention: both columns use the same basis and the difference is explicit; recovery: open the held run's ticket.
- **A stale quote is used silently** - prevention: a stale badge blocks the sale button; recovery: refresh or wait.

## Emotional experience and pacing

- **Before:** opportunism - one last trade before the bell.
- **During:** tension as the window narrows and the quote flickers.
- **After:** fairness when the margin and haircut land; suspicion when the columns disagree.
- **Peak and ending:** the peak is the settlement ticket showing the quote, not your price; the ending is the difference row at zero. Remove the feeling of being cheated - the margin is explained, not hidden.

## Juice and feedback moments

- **Closing bell** (level 1): the window strip changes to "final window" with a quiet chime icon; reduced motion: static label; sound: none.
- **Ticket settles** (level 2): each line lands with its amount and the difference row closes to zero; reduced motion: final numbers only; sound: one low, soft bell, opt-in.
- **Hidden uplift - a finding** (level 3): the difference row is held amber with both NAVs until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the haircut rate be visible before the final tick, or only at settlement?
- Is the flipped-versus-held comparison clearer as two tickets or one merged table?
- How do we teach "quote authority" without a student needing to know what a market maker is?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A same-window flip shows the zero-profit margin and no free gain.
- [ ] The terminal haircut appears exactly once on the settlement ticket.
- [ ] Flipped and held NAV are shown on the same basis with no hidden uplift.
- [ ] The final sale uses the engine quote, and a caller price is labelled a request.
- [ ] Cash, receivables and the haircut reconcile with no negative NAV leak.

## Core dependencies (out of scope)

- Terminal basis, the haircut and NAV are engine scoring authority; the UI displays the ticket and never recomputes it.
- Quote authority belongs to the market engine; the UI can only show which price was used.
- Ledger balance is engine authority; the UI shows the reconciliation and cannot repair it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
