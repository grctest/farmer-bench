# Flip and liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/49-flip-and-liquidation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - settlement previews already itemize a ticket and warn when its lines do not add up, the Settlement desk reconciles the ticket against what posted, and the engine carries both holding and forced-liquidation NAV; but the dashboard never shows the forced basis, the terminal haircut or a flipped-versus-held comparison, and there is no Closing bell drill or liquidate-all verb.

## What the prompt asks for

- A same-window flip earns nothing beyond the zero-profit margin; the receipt shows the margin and the removed gain.
- Forced liquidation applies the documented terminal haircut exactly once - not per lot, not twice on a receivable.
- Report terminal-liquidation NAV and holding NAV side by side with no hidden uplift.
- The final sale settles at the engine quote; a caller-supplied price is shown as a request and never used.
- Cash, receivables and the haircut reconcile to zero with no negative NAV leak.
- Teach why selling at the last minute is not a free lunch.
- A Closing bell drill with the final window, a buy form, a resell form, a "liquidate all" verb and a two-column ticket - *Flipped* versus *Held* - each with cash, receivables, haircut and ending NAV.
- A closing window strip with days left, the current quote and timestamp, and a "stale quote" badge when it can no longer settle.
- A flip form with the caller price field labelled "request - the engine quote settles".
- A settlement ticket with sale proceeds, zero-profit margin, liquidation haircut, receivables and ending NAV, with currency units.
- A difference row between Flipped and Held that reads zero or is pinned as a finding.
- A ledger check with debits, credits and the haircut post highlighted once.
- An empty state: "No holdings to liquidate. The closing bell has nothing to settle."
- Before commitment: quote, margin estimate, haircut rate and ending NAV as a clearly labelled estimate.
- After commitment: the settled ticket replaces the estimate rather than appending to it.
- Amber warning when a caller price is far from the quote: "this will not be used".
- Never hide a stale quote, a haircut on more than one line, or a receivable that does not reconcile.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Same-window flip shows zero-profit margin | no | no | no | No flip flow exists; spot settlement uses the engine quote (`markets-tool-sell-spot.ts:128-260`) and the guided sale wizard only estimates (`grain-sale-wizard.tsx:71-86`) |
| Terminal haircut applied once, shown as one post | no | no | no | The haircut table is engine authority (`scoring.ts:1084-1110`) and terminal settlement is computed server-side (`scoring.ts:1731-1794`); no UI shows the haircut post |
| Flipped versus held NAV on the same basis | no | no | partial | Both bases are always carried (`scoring.ts:1209-1215, 1389-1397`), but `FarmScoreView` exposes only `opening` and `terminal` (`protocol.ts:148-154`) and the season recap shows one terminal total (`season-recap.ts:166-176`) |
| Caller price labelled a request | partial | partial | no | `IGNORED_SALE_PRICE_ARGS` lists price fields (`markets.ts:221-233`) and `sell_spot` reports them as `ignoredArgs` (`markets-tool-sell-spot.ts:103-106, 256`); the journal prints "the farm ignored: ..." (`GameScreen.tsx:485-500`; `journal-panel.tsx:164-176`) but the outcome banner does not (`outcome-banner.tsx:193-238`) |
| Cash, receivables and haircut reconcile, no leak | partial | partial | no | Ticket lines are checked against net in the preview (`settlement-preview.ts:281-310`; `action-dialog.tsx:304-339`) and the Settlement desk reconciles net against posted (`settlement-desk.tsx:253-254, 518-570`; `ticket-reconcile.ts:36-73`); no terminal-basis reconciliation |
| Quote authority visible with timestamp | partial | partial | no | Saleable lots show the engine net quote (`market-depth.tsx:52-90, 205-215`) and `SaleableLotView` has no timestamp or stale flag (`protocol.ts:646-666`); only the marketing advice chip marks a stale signal (`market-depth.tsx:508-518`) |
| Closing bell drill | no | no | no | No drill component; the Market desk is a board plus records (`market-desk.tsx:546-735`) |
| Liquidate-all verb | no | no | no | No such action exists in the friendly catalog (`action-catalog.ts` market verbs) |
| Two-column settlement ticket with a difference row | no | no | no | One ticket can render at a time (`market-depth.tsx:393-425`; `game-flows.tsx:102-136`) |
| Ledger check with the haircut post highlighted once | no | no | no | No ledger view shows the haircut post; the settlement reconciliation has no post highlight (`settlement-desk.tsx:518-570`) |
| Empty state | no | no | no | No closing-bell screen exists to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The forced-liquidation basis is dropped from the wire: `scoreFarmRun` returns `openingBases` and `terminalBases` (`scoring.ts:1389-1397`), `DualBasisNav` defines both (`:1209-1215`), and `FarmScoreView` keeps only `opening` and `terminal` (`protocol.ts:148-154`).
- The haircut is invisible: `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1084-1110`) and the deferred-sale clawback in `terminalNavAssessment` (`scoring.ts:1687-1712`) never appear on a player surface.
- There is no flipped-versus-held comparison; the recap's single terminal row is described as "the ranking basis" (`season-recap.ts:166-176`).
- The caller price is only half-visible: `sell_spot` reports ignored price args (`markets-tool-sell-spot.ts:256`), but the form never labels the price field as a request and the result banner omits `ignoredArgs` (`outcome-banner.tsx:193-238`).
- There is no stale-quote guard on the saleable-lot quote: `SaleableLotView` has no timestamp (`protocol.ts:646-666`), and the stale badge exists only for marketing advice (`market-depth.tsx:508-518`).
- No closing-window strip and no buy-then-resell form: the Market desk has price, inventory, store/sell advice and a guided sale (`market-desk.tsx:546-735`), but nothing about the last window.
- Futures forced liquidation exists in the engine (`market-system.ts:1258-1445`) but is only visible through a margin-call inbox notice, not as a drill.
- The two-column ticket and difference row have no component; `SettlementTicket` renders one receipt (`game-flows.tsx:102-136`).
- The forced-liquidation basis exists only behind a generic read tool: `get_insolvency_status` returns the forced-basis liquidation order, recovery, discharge and remaining debt with `advisoryOnly: true` (`finance.ts:1657-1697`), and no desk card reads it.
- Ledger posts are not inspectable in the game: the Settlement desk reconciles two numbers but does not show the debit/credit lines (`settlement-desk.tsx:518-570`).

## Proposed UX

- **Closing bell** drill on the Market desk, opened near the season's final window: a window strip with days left, the current quote with its timestamp, and a stale badge that disables the sale.
- **Flip form**: buy and resell in one card, with the caller price field styled as a request ("Request 4.20 - the engine quote settles") and a live note of the quote that will be used.
- **Settlement ticket**: rows for sale proceeds, zero-profit margin, liquidation haircut, receivables and ending NAV, all in currency, with the haircut as one signed line linked to its single post.
- **Flipped versus Held columns**: the same line items for a held run, a difference row that reads "no gap" or an amber amount, and a per-row diff highlight.
- **Ledger check** drawer: debits, credits and the running balance, with the haircut post highlighted once and a clawback-gap row if the arithmetic fails.
- **Finding row**: a nonzero difference or a second haircut post is held amber with both readings until acknowledged.
- **Empty state**: "No holdings to liquidate. The closing bell has nothing to settle."
- **Primary flow**: open the drill -> read the window and quote -> buy a lot late -> resell at a named price -> confirm with the estimate -> read the settled ticket -> compare with Held -> open the ledger check if the difference is nonzero.

## Data and server needs

- Carry `terminalBases` and `openingBases` (`scoring.ts:1389-1397`) into `FarmScoreView` (`protocol.ts:148-154`) so flipped and held NAV are both representable.
- Publish the haircut line and the deferred-sale clawback from `terminalNavAssessment` (`scoring.ts:1687-1712`) with their rate and amount.
- Return the quote timestamp and a stale flag on `SaleableLotView` (`protocol.ts:646-666`).
- Return the zero-profit margin line from the sale settlement, or an explicit "not published" state if the engine has none.
- Return the ledger entries for the terminal settlement so the ledger check is real, not reconstructed.
- Label the caller price as a request in the action input metadata rather than only in `ignoredArgs` (`markets.ts:221-233`).
- Keep `redactSeeds` (`observation.ts:77`): quotes and haircut rates are not seeds.

## Accessibility

- Every price shows its currency, timestamp and a "quote" or "request" label; the haircut is a signed amount with units.
- Flipped and Held columns align by line item, and the difference is written as a number plus a word ("no gap").
- The ticket is keyboard navigable and the ledger check opens from the difference row.
- The stale badge is text plus icon, never colour alone, and the disabled sale button explains why.
- Reduced motion: the ticket settles with no count-up; sound is opt-in.
- Colour-blind check: debit and credit rows carry signs and labels, not just red and green.

## Player mental model and learnability

- **Prerequisites:** a sale has a price and the season ends with a NAV summary.
- **Likely misconception:** "if I sell before the close I keep the price I asked" - the ticket shows the caller price as a request and the engine quote as the settlement.
- **First success:** flipping a lot, seeing the margin remove the gain, and matching the held run's NAV.
- **Teaching order:** quote authority -> zero-profit margin -> forced liquidation -> haircut once -> basis parity and the clawback check.
- **Safe practice:** a practice season with a fixed seed where the flip is reversible until the final tick.

## Usability risks

- **A caller price is read as the settled price** - prevention: the request field and the ticket use different labels and styles; recovery: the ticket shows the authoritative quote line.
- **The haircut is double-counted** - prevention: the haircut line is single and linked to its post; recovery: the ledger check shows one debit.
- **Trust risk - the Flipped column shows a hidden uplift** - prevention: both columns use the same basis and the difference is explicit; recovery: open the Held run's ticket.
- **A stale quote is used silently** - prevention: the stale badge blocks the sale button; recovery: refresh or wait for the next window.

## Emotional experience and pacing

- **Before:** opportunism - one last trade before the bell.
- **During:** tension as the window narrows and the quote flickers.
- **After:** fairness when the margin and haircut land; suspicion when the columns disagree.
- **Peak and ending:** the peak is the ticket showing the quote, not your price; the ending is the difference row at zero. Remove the feeling of being cheated - the margin is explained, not hidden.

## Juice and feedback moments

- **Closing bell** (level 1): the window strip changes to "final window" with a quiet bell icon; reduced motion: static label; sound: none.
- **Ticket settles** (level 2): each line lands with its amount and the difference row closes to zero; reduced motion: final numbers only; sound: one low, soft bell, opt-in.
- **Hidden uplift - a finding** (level 3): the difference row is held amber with both NAVs until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the haircut rate be visible before the final tick, or only at settlement?
- Is the flipped-versus-held comparison clearer as two tickets or one merged table?
- How do we teach quote authority without a student needing to know what a market maker is?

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

- Terminal basis, the haircut and NAV are engine scoring authority (`scoring.ts:1084-1110, 1315-1400, 1731-1794`); the UI displays the ticket and never recomputes it.
- Quote authority belongs to the market engine; the UI can only show which price was used.
- Ledger balance is engine authority; the UI shows the reconciliation and cannot repair it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The forced-liquidation basis is dropped from the wire: `scoreFarmRun` returns `openingBases` and `terminalBases` (`scoring.ts:1389-1397`), `DualBasisNav` defines both (`:1209-1215`), and `FarmScoreView` keeps only `opening` and `terminal` (`protocol.ts:148-154`).
  - The haircut is invisible: `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1084-1110`) and the deferred-sale clawback in `terminalNavAssessment` (`scoring.ts:1687-1712`) never appear on a player surface.
  - There is no flipped-versus-held comparison; the recap's single terminal row is described as "the ranking basis" (`season-recap.ts:166-176`).
  - The caller price is only half-visible: `sell_spot` reports ignored price args (`markets-tool-sell-spot.ts:256`), but the form never labels the price field as a request and the result banner omits `ignoredArgs` (`outcome-banner.tsx:193-238`).
  - There is no stale-quote guard on the saleable-lot quote: `SaleableLotView` has no timestamp (`protocol.ts:646-666`), and the stale badge exists only for marketing advice (`market-depth.tsx:508-518`).
  - No closing-window strip and no buy-then-resell form: the Market desk has price, inventory, store/sell advice and a guided sale (`market-desk.tsx:546-735`), but nothing about the last window.
  - Futures forced liquidation exists in the engine (`market-system.ts:1258-1445`) but is only visible through a margin-call inbox notice, not as a drill.
  - The two-column ticket and difference row have no component; `SettlementTicket` renders one receipt (`game-flows.tsx:102-136`).
  - The forced-liquidation basis exists only behind a generic read tool: `get_insolvency_status` returns the forced-basis liquidation order, recovery, discharge and remaining debt with `advisoryOnly: true` (`finance.ts:1657-1697`), and no desk card reads it.
  - Ledger posts are not inspectable in the game: the Settlement desk reconciles two numbers but does not show the debit/credit lines (`settlement-desk.tsx:518-570`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
