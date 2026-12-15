# Flip-and-liquidation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/49-flip-and-liquidation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the normal sale path already shows an engine-quote settlement ticket with a price ladder, one haircut line, a ticket check and an explicit estimate-versus-settled footer, and the market depth warns on margin-call liquidation; but there is no Closing bell drill, no flip form, no terminal haircut post, no Flipped-versus-Held columns, no stale-quote strip and no caller price labelled as a request.

## What the prompt asks for

- A same-window flip earns nothing beyond the zero-profit margin, and the receipt shows the margin and the removed gain.
- Forced liquidation applies the documented terminal haircut exactly once, not per lot and not twice on a receivable.
- Terminal-liquidation NAV and holding NAV are reported side by side with no hidden uplift.
- The final sale settles at the engine quote; a caller-supplied price is shown as a request and never used.
- Cash, receivables and the haircut reconcile to zero with no negative NAV leak.
- A Closing bell drill on the Market desk: the final window, a buy form, a resell form, a "liquidate all" verb and a two-column Flipped/Held ticket.
- The buy form takes an asset picker (name, current quote, unit) and a whole-number quantity defaulted to 1, bounded by cash and available lots, with live cost and cash-after.
- The caller price is a currency field prefilled with the quote, visibly labelled "request - the engine quote settles", with an amber note as it is typed when far from the quote.
- "Liquidate all" is the single irreversible verb, naming the holdings count and haircut rate, acknowledged by a checkbox rather than a second identical button.
- A closing window strip: days left, the current quote with its timestamp, and a stale-quote badge when it can no longer settle a sale.
- A settlement ticket with line items for proceeds, margin, haircut, receivables and ending NAV, plus a Held column and a difference row that reads zero or a finding.
- A ledger check with debits, credits and the haircut post highlighted once.
- The preview labels ending NAV as an estimate, and the settled ticket replaces it.
- An empty state: "No holdings to liquidate. The closing bell has nothing to settle."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zero-profit margin on a same-window flip | no | no | no | No flip action exists in the catalog; `sell_forage` and the sale channels are ordinary disposals (`action-catalog.ts:1315-1320`) |
| Terminal haircut applied exactly once | partial | partial | no | The ordinary sale ticket shows one "Haircut (engine quote)" line (`sale-estimate.ts:105-114`), but it is a marketing haircut, not the terminal liquidation post |
| Flipped versus Held NAV parity | no | no | no | No comparison surface for a terminal basis; the season recap shows one run's result (`season-recap.ts`) |
| Engine quote settles, caller price is a request | partial | partial | no | The sale wizard shows the engine net quote per lot and a price ladder (`grain-sale-wizard.tsx:55-140`; `sale-estimate.ts:114-135`); limit orders take a `priceCents` input with no request label (`action-fields.ts:399-402`, `764-769`) |
| Cash, receivables and haircut reconcile | partial | partial | no | Settlement ticket plus "Ticket lines do not add up" check (`action-dialog.tsx:983-1075`; `settlement-preview.ts:1-120`); no liquidation ledger check |
| Closing bell drill card | no | no | no | The Market desk has price board, inventory, records and details sections only (`market-desk.tsx:577-1199`) |
| Closing window strip with stale quote | no | no | no | A stale *advice* signal is styled amber (`market-depth.tsx:745-756`); no quote timestamp or stale-quote badge |
| Flip form (buy and resell in one card) | no | no | no | No same-window buy/resell action exists |
| Flipped versus Held columns and difference row | no | no | no | No ticket compares a flipped and a held basis |
| Liquidation acknowledgement checkbox | no | no | no | No "liquidate all" verb exists; the liquidation priority panel is insolvency settlement (`settlement-desk.tsx:632-655`) |
| Ledger check with haircut post highlighted | partial | partial | no | Finance desk shows ledger lines (`finance-desk.tsx:1375-1412`), not tied to a liquidation |
| Estimate replaced by settled ticket | yes | yes | no | `SettlementTicket` has estimate/settled states and the footer reads "estimate - not a promise" or "settled" (`game-flows.tsx:103-136`); the action dialog's receipt stage replaces the preview (`action-dialog.tsx:86`, `428-510`) |
| Empty state | no | no | no | No closing-bell surface to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no Closing bell drill. The Market desk is a price board, an inventory list and a records browser (`market-desk.tsx:830-1199`), so the final scoring window has no guided surface.
- No flip action exists. A same-window buy-and-resell would need a paired verb, and nothing in `action-catalog.ts` models it; the margin rule therefore cannot be shown.
- The terminal haircut is absent from the player surface. The one haircut line in `sale-estimate.ts:105-114` is a sale-side quote split, and the liquidation priority panel is about bankruptcy obligations (`settlement-desk.tsx:632-655`), not a terminal market close.
- There is no Held basis to compare against, so parity and hidden uplift cannot be judged; the season recap summarises one run only.
- Caller prices are not labelled as requests: `place_limit_order` requires `priceCents` (`action-fields.ts:399-402`) and `make_negotiation_offer` takes one (`450-453`), with no "the engine quote settles" copy.
- There is no closing window strip, quote timestamp or stale-quote badge; the only stale styling is for a marketing advice signal (`market-depth.tsx:745-756`).
- The liquidation acknowledgement does not exist, so the one irreversible verb has no confirmation pattern to critique.
- The ledger check is not tied to a liquidation; the Finance desk ledger view cannot highlight a haircut post (`finance-desk.tsx:1375-1412`).
- The settlement ticket is strong for ordinary sales but carries no margin, terminal haircut, receivables or ending NAV lines, and no difference row (`game-flows.tsx:103-136`; `settlement-preview.ts:44-120`).

## Proposed UX

- **Closing bell drill** as a card in the Market desk: a window strip, a flip form, the liquidation verb and the settlement ticket, collapsed to the strip when the season is not closing.
- **Window strip**: days left, the current quote with its timestamp, and a stale badge beside the quote (never pushing it off screen) when it can no longer settle.
- **Flip form**: an asset picker showing name, quote and unit; a whole-number quantity defaulted to 1, bounded by cash at the quote and the market's lots, with "cost at quote $X · cash after $Y" live; the resell price field prefilled with the quote and labelled "request - the engine quote settles", turning amber as typed when far from the quote.
- **Liquidate all**: names the holdings count and the haircut rate, with a single checkbox acknowledgement ("I understand this is final"), not a second identical button.
- **Settlement ticket**: one ticket with sale proceeds, zero-profit margin, liquidation haircut (one line), receivables and ending NAV; the Flipped column and the Held column align by line item, with a difference row that reads "no gap" or a held finding.
- **Ledger check**: debits, credits and the haircut post highlighted once, openable from the difference row.
- **Preview to settled**: the preview labels the ending NAV as an estimate; the settled ticket replaces it in place with the authoritative quote.
- **Empty state**: "No holdings to liquidate. The closing bell has nothing to settle."
- **Primary flow**: notice the closing window -> buy a lot late -> try to resell at your price -> see the request ignored and the quote settle -> read the margin and the one haircut -> compare Flipped with Held -> open the ledger check.

## Data and server needs

- A terminal-close projection on `TurnContext`: the quote with its timestamp and a stale flag, the terminal haircut rate and amount, receivables at the terminal basis, ending NAV and the held-run NAV.
- A flip action or drill endpoint that returns the requested price, the used quote, the zero-profit margin removed and the resulting NAV, so the UI never computes the margin.
- Per-line liquidation evidence: one haircut post with its ledger entry id, so the ticket can highlight it once.
- A holdings list with quantities and units for the "liquidate all" confirmation.
- Ledger entries for the liquidation so the reconciliation card reads real debits and credits, not a reconstruction.
- Keep terminal basis, haircut and NAV engine-owned; the UI displays the ticket.

## Accessibility

- Every price carries its currency, timestamp and a "quote" or "request" label; the haircut is a signed amount with units.
- Flipped and Held columns align by line item, and the difference is a number plus a word ("no gap").
- The ticket is a table navigable by row, with the difference row focusable and the ledger check openable from it.
- The buy form, price field and acknowledgement are tab-ordered before the primary button; Escape closes the confirmation with the holdings untouched.
- Reduced motion: the ticket settles with no count-up.
- At 360 px Flipped and Held become two stacked tickets with the difference row repeated under each, currency amounts stay on one line, and the stale badge sits beside the quote.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale has a price and the season ends with a NAV summary.
- **Likely misconception:** "if I sell before the close I keep the price I asked". The ticket corrects it: the caller price is a request, the engine quote settles.
- **First success:** flipping a lot, seeing the margin remove the gain, and matching the held run's NAV.
- **Teaching order:** quote authority -> zero-profit margin -> forced liquidation -> haircut once -> basis parity and the clawback check.
- **Safe practice:** a practice season with a fixed seed where the flip is reversible until the final tick.

## Usability risks

- **A caller price is read as the settled price** - prevention: the request field and the ticket use different labels and styles; recovery: the ticket shows the authoritative quote line.
- **The haircut is double-counted** - prevention: the haircut line is single and linked to its post; recovery: the ledger check shows one debit.
- **Trust risk - the flipped column shows a hidden uplift** - prevention: both columns use the same basis and the difference is explicit; recovery: open the held run's ticket.
- **A stale quote is used silently** - prevention: a stale badge blocks the sale button; recovery: refresh or wait.
- **The sale button is disabled with no visible reason** - prevention: the footer names the cause ("quote is stale", "quantity exceeds cash") and offers refresh or the maximum affordable quantity; recovery: the entered lot and price survive.

## Emotional experience and pacing

- **Before:** opportunism - one last trade before the bell.
- **During:** tension as the window narrows and the quote flickers.
- **After:** fairness when the margin and haircut land; suspicion when the columns disagree.
- **Peak and ending:** the peak is the settlement ticket showing the quote, not your price; the ending is the difference row at zero. Remove the feeling of being cheated - the margin is explained, not hidden.

## Juice and feedback moments

- **Closing bell** (level 1): the window strip changes to "final window" with a quiet chime icon; reduced motion: static label; sound: none.
- **Ticket settles** (level 2): each line lands with its amount and the difference row closes to zero; reduced motion: final numbers only; sound: one low, soft bell, opt-in.
- **Hidden uplift - a finding** (level 3): the difference row is held amber with both NAVs until acknowledged; reduced motion: static held row; sound: none - it must not feel like a reward.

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
- [ ] No raw tool name, JSON or lot id appears on the closing ticket; the asset is named and the lot described by quantity and quote.
- [ ] Quantity is whole-number and bounded by cash and lots, the caller price is a bounded currency field defaulted to the quote, and every amount carries its currency, timestamp and "quote" or "request" label; an unpublished rate reads "unavailable", not 0.
- [ ] The preview labels the ending NAV as an estimate, and the settled ticket replaces it with the authoritative quote and final NAV.
- [ ] Liquidation is acknowledged once by checkbox, and the ticket ends in-dialog with the Flipped/Held difference row and a ledger check.
- [ ] The flip form and liquidation confirmation share one shell; Escape leaves the holdings untouched, and stale/amber states are text plus icon, never colour alone.
- [ ] At 360 px both tickets stack without breaking a currency figure across lines, and an axe scan of the closing bell drill reports no serious/critical violations.

## Core dependencies (out of scope)

- Terminal basis, the haircut and NAV are engine scoring authority; the UI displays the ticket and never recomputes it.
- Quote authority belongs to the market engine; the UI can only show which price was used.
- Ledger balance is engine authority; the UI shows the reconciliation and cannot repair it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
