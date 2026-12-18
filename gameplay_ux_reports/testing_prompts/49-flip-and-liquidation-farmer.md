# Flip-and-liquidation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/49-flip-and-liquidation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The ordinary sale path is the strongest receipt grammar in the dashboard: `estimateSale` computes a single "Haircut (engine quote)" line, `SettlementTicket` has explicit `estimate` and `settled` states with an "estimate - not a promise" footer, the grain-sale wizard shows a price ladder and states that "the engine prices the lot from its quality and standing", and the action dialog replaces a preview with a receipt in place. What the prompt actually tests is absent: no same-window flip action, no terminal-liquidation post, no Flipped-versus-Held columns, no closing-window strip with a timestamped and stale quote, no caller-price "request" label, no "liquidate all" acknowledgement and no liquidation ledger check. Market depth's "stale" styling is for marketing advice, not a quote that cannot settle.

## What the prompt asks for

- Same-window flip earns nothing beyond the zero-profit margin; receipt shows the margin and removed gain.
- Forced liquidation applies the terminal haircut exactly once, not per lot or twice on a receivable.
- Terminal-liquidation NAV and holding NAV reported side by side with no hidden uplift.
- Final sale settles at the engine quote; a caller-supplied price is shown as a request and never used.
- Cash, receivables and haircut reconcile to zero with no negative NAV leak.
- Closing bell drill on the Market desk: final window, buy form, resell form, "liquidate all" verb, two-column Flipped/Held ticket.
- Buy form: asset picker (name, quote, unit), whole-number quantity defaulted to 1, bounded by cash and lots, live cost and cash-after.
- Caller price: currency field prefilled with the quote, stepped in cents, visibly labelled "request - the engine quote settles", amber as typed when far from the quote.
- "Liquidate all": single irreversible verb naming holdings count and haircut rate, acknowledged by a checkbox, not a second identical button.
- Closing window strip: days left, current quote with timestamp, stale-quote badge.
- Settlement ticket: proceeds, zero-profit margin, one haircut, receivables, ending NAV, Held column and a difference row at zero or a finding.
- Ledger check with the haircut post highlighted once; preview labels ending NAV as an estimate and the settled ticket replaces it.
- Empty state: "No holdings to liquidate. The closing bell has nothing to settle."

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zero-profit margin on a same-window flip | no | no | no | No flip action in the catalog; `action-catalog.ts` lists ordinary disposal actions (`sell_forage` at `:1323`) |
| Terminal haircut applied exactly once | partial | partial | no | `estimateSale` keeps one "Haircut (engine quote)" line (`src/_astro/src/game/sale-estimate.ts:29-142`, label at `:110`), a sale-side split, not a terminal post |
| Flipped versus Held NAV parity | no | no | no | No terminal-basis comparison; season recap shows one run's result |
| Engine quote settles; caller price is a request | partial | partial | no | Grain-sale wizard shows engine net quote and price ladder (`grain-sale-wizard.tsx:71-152,179-250`); limit/offer price fields have no request label (`action-fields.ts:803,822`) |
| Cash, receivables and haircut reconcile | partial | partial | no | Settlement ticket with line items (`common/game-flows.tsx:104-136`); no liquidation ledger check |
| Closing bell drill card | no | no | no | Market desk sections contain price board, inventory and records only (`src/_astro/src/components/game/market-desk.tsx:536`) |
| Closing window strip with stale quote | no | no | no | "stale by N days" styling is for a marketing advice signal (`market-depth.tsx:1058`); no quote timestamp or stale-sale badge |
| Flip form | no | no | no | No same-window buy/resell action exists |
| Flipped/Held columns and difference row | no | no | no | No ticket compares a flipped and a held basis |
| Liquidation acknowledgement checkbox | no | no | no | No "liquidate all" verb; "Liquidation priority" is an insolvency panel (`settlement-desk.tsx:656-663`) |
| Ledger check with haircut post highlighted | partial | partial | no | Finance desk has ledger lines (`finance-desk.tsx`), not tied to a liquidation |
| Estimate replaced by settled ticket | yes | yes | no | `SettlementTicket` has estimate/settled states and footer (`game-flows.tsx:104-136`); action dialog receipt stage replaces preview (`action-dialog.tsx:115,477-510`) |
| Empty state | no | no | no | No closing-bell surface to host it |

## Gaps

- There is no Closing bell drill. The Market desk is a price board, inventory list and records browser, so the final scoring window has no guided surface.
- No flip action exists. A same-window buy-and-resell would need a paired verb; nothing in `action-catalog.ts` models it, so the margin rule cannot be shown.
- The terminal haircut is absent from the player surface. The one haircut line in `sale-estimate.ts:110` is sale-side quote math, and `settlement-desk.tsx:656-663` is about bankruptcy obligations, not a terminal market close.
- There is no Held basis to compare against, so parity and hidden uplift cannot be judged.
- Caller prices are not labelled as requests: `place_limit_order` and `make_negotiation_offer` take `priceCents` (`action-fields.ts:803,822`) with no "the engine quote settles" copy.
- There is no closing window strip, quote timestamp or stale-quote badge; the only stale styling is for marketing advice (`market-depth.tsx:1058`).
- The liquidation acknowledgement does not exist, so the one irreversible verb has no confirmation pattern to critique.
- The ledger check is not tied to a liquidation; the Finance desk ledger view cannot highlight a haircut post.
- The settlement ticket is strong for ordinary sales but carries no margin, terminal haircut, receivables or ending NAV lines and no difference row (`game-flows.tsx:104-136`; `sale-estimate.ts:29-142`).

## Proposed UX

- **Closing bell drill** as a card in the Market desk: a window strip, flip form, liquidation verb and settlement ticket, collapsed to the strip when the season is not closing. Reuse the office tab shell (`office-dialog.tsx:76-241`).
- **Window strip:** days left, current quote with timestamp, and a stale badge beside the quote (never pushing it off screen) when it can no longer settle.
- **Flip form:** asset picker showing name, quote and unit; whole-number quantity defaulted to 1, bounded by cash at the quote and market lots, with "cost at quote $X · cash after $Y" live; resell price prefilled with the quote and labelled "request - the engine quote settles", turning amber as typed when far from the quote.
- **Liquidate all:** names the holdings count and haircut rate, with a single checkbox acknowledgement ("I understand this is final"), not a second identical button.
- **Settlement ticket:** one ticket with proceeds, zero-profit margin, liquidation haircut (one line), receivables and ending NAV; Flipped and Held columns align by line item, with a difference row reading "no gap" or holding a finding. Reuse `SettlementTicket` (`game-flows.tsx:104-136`).
- **Ledger check:** debits, credits and the haircut post highlighted once, openable from the difference row.
- **Preview to settled:** the preview labels ending NAV as an estimate; the settled ticket replaces it in place using the action dialog stage pattern (`action-dialog.tsx:115,477-510`).
- **Empty state:** "No holdings to liquidate. The closing bell has nothing to settle."
- **Primary flow:** notice the closing window → buy a lot late → try to resell at your price → see the request ignored and the quote settle → read the margin and one haircut → compare Flipped with Held → open the ledger check.

## Data and server needs

- A terminal-close projection on `TurnContext`: quote with timestamp and stale flag, terminal haircut rate and amount, receivables at terminal basis, ending NAV and the held-run NAV.
- A flip action or drill endpoint returning requested price, used quote, zero-profit margin removed and resulting NAV, so the UI never computes the margin.
- Per-line liquidation evidence: one haircut post with its ledger entry id, so the ticket can highlight it once.
- A holdings list with quantities and units for the "liquidate all" confirmation.
- Ledger entries for the liquidation so the reconciliation reads real debits and credits, not a reconstruction.
- Keep terminal basis, haircut and NAV engine-owned; the UI displays the ticket.

## Accessibility

- Every price carries currency, timestamp and a "quote" or "request" label; the haircut is a signed amount with units.
- Flipped and Held columns align by line item, and the difference is a number plus a word ("no gap").
- The ticket is a table navigable by row, with the difference row focusable and the ledger check openable from it.
- The buy form, caller-price field and acknowledgement are tab-ordered before the primary button; Escape closes the confirmation with holdings untouched.
- Reduced motion: the ticket settles with no count-up; sound is opt-in.
- At 360 px Flipped and Held become two stacked tickets with the difference row repeated under each, currency amounts stay on one line, and the stale badge sits beside the quote.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale has a price and the season ends with a NAV summary.
- **Likely misconception:** "if I sell before the close I keep the price I asked". The ticket corrects it: the caller price is a request, the engine quote settles.
- **First success:** flipping a lot, seeing the margin remove the gain and matching the held run's NAV.
- **Teaching order:** quote authority → zero-profit margin → forced liquidation → haircut once → basis parity and the clawback check.
- **Safe practice:** a practice season with a fixed seed where the flip is reversible until the final tick.

## Usability risks

- **A caller price is read as the settled price** - prevention: the request field and ticket use different labels and styles; recovery: the ticket shows the authoritative quote line.
- **The haircut is double-counted** - prevention: the haircut line is single and linked to its post; recovery: the ledger check shows one debit.
- **Trust risk - the flipped column shows a hidden uplift** - prevention: both columns use the same basis and the difference is explicit; recovery: open the held run's ticket.
- **A stale quote is used silently** - prevention: a stale badge blocks the sale button; recovery: refresh or wait.
- **The sale button is disabled with no visible reason** - prevention: the footer names the cause ("quote is stale", "quantity exceeds cash") and offers refresh or the maximum affordable quantity; recovery: the entered lot and price survive.
- **A missing haircut rate reads as zero haircut** - prevention: an unpublished rate reads "haircut: unavailable" and liquidation waits; recovery: the ticket says why it could not settle.

## Emotional experience and pacing

- **Before:** opportunism — one last trade before the bell.
- **During:** tension as the window narrows and the quote flickers.
- **After:** fairness when the margin and haircut land; suspicion when the columns disagree.
- **Peak and ending:** the peak is the settlement ticket showing the quote, not your price; the ending is the difference row at zero. Remove the feeling of being cheated — the margin is explained, not hidden.

## Juice and feedback moments

- **Closing bell** (level 1): the window strip changes to "final window" with a quiet chime icon; reduced motion: static label; sound: none.
- **Ticket settles** (level 2): each line lands with its amount and the difference row closes to zero; reduced motion: final numbers only; sound: one low, soft bell, opt-in.
- **Hidden uplift - a finding** (level 3): the difference row is held amber with both NAVs until acknowledged; reduced motion: static held row; sound: none — it must not feel like a reward.

## Open questions

- Should the haircut rate be visible before the final tick, or only at settlement?
- Is the flipped-versus-held comparison clearer as two tickets or one merged table?
- How do we teach "quote authority" without a student needing to know what a market maker is?
- Can the existing one-line engine-quote haircut be reused as the terminal post, or must a distinct terminal line be published?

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
- [ ] Quantity is whole-number and bounded by cash and lots, the caller price is a bounded currency field defaulted to the quote, and every amount carries currency, timestamp and "quote"/"request" label; an unpublished rate reads "unavailable".
- [ ] The preview labels ending NAV as an estimate, and the settled ticket replaces it with the authoritative quote and final NAV.
- [ ] Liquidation is acknowledged once by checkbox, and the ticket ends in-dialog with the Flipped/Held difference row and a ledger check.
- [ ] The flip form and liquidation confirmation share one shell; Escape leaves holdings untouched, and stale/amber states are text plus icon, never colour alone.
- [ ] At 360 px both tickets stack without breaking a currency figure across lines, and an axe scan reports no serious/critical violations.

## Core dependencies (out of scope)

- Terminal basis, the haircut and NAV are engine scoring authority; the UI displays the ticket and never recomputes it.
- Quote authority belongs to the market engine; the UI can only show which price was used.
- Ledger balance is engine authority; the UI shows the reconciliation and cannot repair it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
