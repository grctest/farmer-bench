# Buyer reputation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/27-buyer-reputation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Buyer standing already reaches the Market as a band, score and price multiplier with a per-buyer net estimate, and the Neighbours counterparty panel shows a standing gauge, terms, warnings and linked history; but there is no buyer card with a payment record, no separate reputation-adjustment line in the sale preview, no receivable/default card, no record-default action and no buyer-choice trace in the cockpit.

## What the prompt asks for

- A buyer directory and buyer cards carrying a reputation badge (Platinum/Gold/Standard/Watch/Blacklisted), on-time rate, average payment days and terms offered.
- A sale or contract preview where the engine's reputation adjustment is its own line between headline price and net.
- A receivable card after a default: amount due, buyer, due date, expected payout with the haircut, and the delay.
- An honest blacklist: a defaulting buyer disappears from new offers, and the date and reason stay inspectable.
- A record-default action with an evidence requirement, an appeal path, and alternative buyers after a default.
- Warnings for a prior defaulter, for a blacklisted buyer, and for "better headline price, worse terms".
- A learning recap of who paid late versus who defaulted and what each cost.
- An AI cockpit view of the model's buyer choice, the reputation it read and the default that followed.
- Progressive disclosure: simple buyer cards first, reputation detail after the first contract, history and appeals later.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer directory and cards | partial | partial | no | `counterparty-panel.tsx:299-371` inside the Neighbours desk (`neighbours-desk.tsx:295`); buyer rows in `market-depth.tsx:271-282` |
| Reputation badge, payment record, terms | partial | partial | no | band badge `market-depth.tsx:275`; standing gauge `counterparty-panel.tsx:167-198`; `CounterpartyStandingView` carries only id, score, band, multiplier (`protocol.ts:711-716`) |
| Sale preview with a separate reputation line | partial | partial | no | `sale-estimate.ts:19-37` folds grade and standing into one "Grade / standing haircut"; net-by-buyer estimate `market-depth.tsx:284-321` |
| Compare buyer terms side by side | partial | no | no | comparison `lot-quality.ts:321-343`; caveat `market-depth.tsx:315-319` |
| Contract terms reflect reputation | partial | yes | no | buyer terms `market-depth.tsx:576-586`; engine `observe-views.ts:1570-1590`; `termsMultiplier` dropped by the wire whitelist `observation.ts:242-247` |
| Receivable card with haircut and delay | no | no | no | no receivable component; only `settlementReceiptsCents` total `market-depth.tsx:546-551` |
| Record default | no | no | no | no matching tool in `action-catalog.ts`; default markers exist only as strings `observe-views.ts:1460-1492` |
| Blacklist marker with date and reason | partial | partial | no | names only `market-depth.tsx:552-561`; `RiskBadge` `counterparty-panel.tsx:114-118` |
| Appeal path | no | partial | no | `appeal_contract_default` `action-catalog.ts:773` and `market-channels.ts:268-300`; evidence line `market-depth.tsx:570-573` |
| Learning recap | no | no | no | season recap counts failure codes only `season-recap.ts:264-292` |
| Cockpit buyer choice and default trace | no | no | no | transcript lists tool names only `protocol.ts:270-277`; recent decisions `AIScreen.tsx:955-995` |
| Journal/inbox link to buyer and receivable | partial | partial | no | inbox tab `journal-panel.tsx:294-342`; text-derived links `journal-panel.tsx:319-338` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- There is no buyer entity of its own: the only directory is the generic Counterparties card in Neighbours (`counterparty-panel.tsx:299-371`), and the Market shows buyers as one flat list without a card, sort, or detail drawer (`market-depth.tsx:271-282`).
- The payment record is absent: on-time rate and average payment days are not in the protocol (`protocol.ts:711-716`), so the player cannot judge a buyer by behavior, only by a score.
- `termsMultiplier`, `reputationScore`, `deliveryStanding` and `blacklisted` are computed in `observe-views.ts:1313-1318` but stripped by `COUNTERPARTY_KEYS` (`observation.ts:242-247`), so the wire loses the very fields that explain a bad quote.
- The sale preview has no reputation line: `estimateSale` merges grade and standing into one haircut (`sale-estimate.ts:26-31`), and the guided wizard stops at "Open sale form" (`grain-sale-wizard.tsx:41-53`), so no receipt follows.
- Defaults are a text list, not an event: `Defaults: ...` (`market-depth.tsx:557-561`) has no amount, due day, haircut, delay, or action, and no receivable surface exists.
- The blacklist has no date or reason because the engine stores only buyer ids (`observe-views.ts:1488-1491`); the alert repeats the id (`observe-alerts.ts:3040`).
- A default cannot be recorded from the game: there is no record-default tool, only the appeal (`action-catalog.ts:773`), so the "record it, then appeal" loop is half missing.
- The AI cockpit cannot show what the model read or chose: the transcript exposes `toolCalls` names plus an error code (`protocol.ts:270-277`), not arguments or reputation inputs.
- `records.ts` skips the `reputation` subtree (`records.ts:20-32`), so buyer history never appears in Records either.
- There is no "better headline, worse net" warning anywhere; the only net comparison is an estimate table without a warning state (`market-depth.tsx:284-321`).

## Proposed UX

- **Buyer directory** (Market desk, new "Buyers" section beside the price board): a compact table of name, band chip with icon and word, on-time rate, average payment days, terms multiplier, and a blacklist flag. A summary sentence above it: "6 buyers - 1 blacklisted - best net Riverton". Sort by net, band, or distance; filter "hide blacklisted" on by default.
- **Buyer card drawer** (keyboard-focusable, one layer deep): band with plain meaning ("Standard - pays on time, standard terms"), the payment record, terms offered, the current multiplier as "+/-x% on the quote", and a history list of settlements and defaults. A blacklist banner carries date, reason and the appeal link.
- **Sale preview**: three lines in order - headline price, reputation adjustment (`-2% · -$0.10/bu · standing 62`), net - then the existing grade and moisture lines. When the best headline buyer is not the best net buyer, a single warning row says so with both nets.
- **Receivable card** (Money desk and Market): amount due, buyer, due day, expected payout after the haircut, days late, and two verbs - "Record default" (with the evidence it needs named) and "Find another buyer". The card persists after resolution with a resolved stamp.
- **Blacklist banner** on the Market header when any buyer is blacklisted: "Riverton is blacklisted since day 84 - default on contract C-12. No new offers." with "Appeal" and "See alternatives".
- **Learning recap** at season end, one line per buyer: "Hansen Grain paid 4 days late but in full (+$0); Riverton defaulted and cost you $1,400."
- **Cockpit strip** in the AI recent-decisions row: the buyer chosen, the standing read, and the settlement or default that followed, each as a labelled chip.
- **Primary flow**: Market -> Buyers -> pick buyer -> card -> compare net -> sell/sign -> receipt -> (on default) receivable -> record default -> blacklist banner -> appeal or alternative.

## Data and server needs

- Extend `CounterpartyStandingView` (`protocol.ts:711-716`) with `termsMultiplier`, `blacklisted`, `blacklistCause`, `onTimeRate`, `avgPaymentDays`, `lastSettlementDay`; keep `observation.ts:242-247` in step.
- Add a `receivables` projection to `SalesDeskView` (`protocol.ts:797-825`): id, buyer, amountCents, dueDay, expectedPayoutCents, haircutCents, daysLate, status, appealReady.
- Project the reputation-adjustment line from the seller result: `sell_spot` and `settle_elevator` already know the standing multiplier and terms (`markets-tool-sell-spot.ts:330-350`, `logistics.ts:1570-1590`); expose it as `quoteCents`, `reputationAdjustmentCents`, `netCents`.
- Add `blacklistDate`/`blacklistReason` beside `blacklistedBuyers` in the contract slice (`observe-views.ts:1488-1491`) and its Elysia redaction.
- Emit a `record_buyer_default` tool (or a `market-channels.ts` action) that writes the `buyer_default:` marker already read at `observe-views.ts:1460-1464`, and require the evidence key the appeal checks.
- Include buyer id, band and settlement outcome in `InboxEntryView.details` (`protocol.ts:1179-1189`) so the journal can link to the buyer record.

## Accessibility

- Keyboard path: Market -> Buyers -> Up/Down the directory -> Enter to open the card -> Esc to return; the drawer traps focus and restores it on close.
- Bands are text plus icon plus the numeric score, never colour alone; the blacklist flag is a word, not just a red chip.
- Payment days, rates and money are tabular figures with units (`days`, `%`, `$`) and right-aligned columns.
- The directory carries a plain-language summary for screen readers ("3 buyers, 1 blacklisted").
- Reduced motion disables the badge and marker animations; the default marker is a static stamp.
- Mode and autonomy labels remain visible on every surface: `Guided Farm` + autonomy on the directory, `Manual` + `Human` on the appeal form, `AI` on the cockpit strip.

## Player mental model and learnability

- **Prerequisites:** the student has sold a grain lot and knows a buyer can pay later, less, or not at all.
- **Likely misconception:** the headline price is what the sale is worth. Reputation scales both price and terms, so a higher headline from a shaky buyer can net less.
- **First success:** compare two buyers on the same lot, see the net estimate, sell to the better net, and watch an on-time payment post.
- **Teaching order:** buyer band and payment record -> separate reputation line -> terms -> default and haircut -> blacklist and appeal -> alternative buyers.
- **Safe practice:** the first sale shows only name and paying record; the full card and the comparison table unlock after the first contract, and all previews stay confirm-before-commit.

## Usability risks

- **Chasing the headline price** - prevention: the preview orders headline, reputation adjustment, net, and the comparison table labels its numbers `est.`; recovery: the "better headline, worse net" warning names both nets.
- **Contracting a blacklisted buyer** - prevention: the flag is on the card, the row and the sale dialog, with "no new offers" in words; recovery: "See alternatives" opens the directory filtered to solvent buyers.
- **Recording a default without evidence** - prevention: the record-default form names the evidence and shows what the appeal will require; recovery: the receivable stays open and the marker can be completed later.
- **Assuming a default is final** - prevention: the resolved marker keeps its appeal link and a "resolved" or "open" state; recovery: the appeal flow and the other-buyer path sit on the same card.

## Emotional experience and pacing

- **Before:** wariness and curiosity - who are these buyers, and who has burned me?
- **During:** a comparative, slightly competitive read across bands, terms and nets.
- **After:** reassurance on a clean payment; a controlled burn on a default, with numbers, a cause and next steps.
- **Peak and ending:** the first default is the peak (dramatic but fair); the season-end buyer recap is the ending. Remove betrayal-without-explanation: the history and the multiplier line explain it.

## Juice and feedback moments

- **Payment lands** (level 2): the receivable row clears and the cash line updates with an "on time" note; reduced motion: static receipt; sound: none.
- **Default marker** (level 3, first default only): the buyer card stamps `default`, the haircut and delay lines reveal, and the band drops one step; reduced motion: static stamp; sound: a dull bell, opt-in.
- **Reputation adjustment line** (level 1): the adjustment appears beside the headline in the preview with its multiplier; reduced motion: same; sound: none.
- **Directory summary** (level 1): "6 buyers - 1 blacklisted" updates as the filter changes; reduced motion: same; sound: none.

## Open questions

- Will students weigh terms when the headline remains the largest number on the card?
- Should the first default be scripted in the tutorial or earned from a risky buyer choice?
- Is an appeal flow understandable before a default exists to try it on?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every buyer card shows a reputation score or band and a plain-language meaning.
- [ ] The sale preview shows the reputation adjustment as a separate line.
- [ ] A buyer default reduces the collection or delays it, and the player sees both effects.
- [ ] A defaulted buyer gains a blacklist marker and disappears from new offers.
- [ ] The blacklist reason and date remain inspectable.
- [ ] Terms differences between buyers are comparable side by side.
- [ ] The player is never offered a blacklisted buyer without a clear explanation.
- [ ] The journal/inbox result links to the buyer and the receivable.

## Core dependencies (out of scope)

- Reputation score math, band cutoffs, price and terms multipliers, and default recovery rates are engine calibration (`reputation.ts:88-130`, `buyer-standing.ts:104-165`).
- Which buyers exist and their baseline terms are catalog truth.
- Default probability and payment timing are marketing-contract rules (`marketing-contracts.ts`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no buyer entity of its own: the only directory is the generic Counterparties card in Neighbours (`counterparty-panel.tsx:299-371`), and the Market shows buyers as one flat list without a card, sort, or detail drawer (`market-depth.tsx:271-282`).
  - The payment record is absent: on-time rate and average payment days are not in the protocol (`protocol.ts:711-716`), so the player cannot judge a buyer by behavior, only by a score.
  - `termsMultiplier`, `reputationScore`, `deliveryStanding` and `blacklisted` are computed in `observe-views.ts:1313-1318` but stripped by `COUNTERPARTY_KEYS` (`observation.ts:242-247`), so the wire loses the very fields that explain a bad quote.
  - The sale preview has no reputation line: `estimateSale` merges grade and standing into one haircut (`sale-estimate.ts:26-31`), and the guided wizard stops at "Open sale form" (`grain-sale-wizard.tsx:41-53`), so no receipt follows.
  - Defaults are a text list, not an event: `Defaults: ...` (`market-depth.tsx:557-561`) has no amount, due day, haircut, delay, or action, and no receivable surface exists.
  - The blacklist has no date or reason because the engine stores only buyer ids (`observe-views.ts:1488-1491`); the alert repeats the id (`observe-alerts.ts:3040`).
  - A default cannot be recorded from the game: there is no record-default tool, only the appeal (`action-catalog.ts:773`), so the "record it, then appeal" loop is half missing.
  - The AI cockpit cannot show what the model read or chose: the transcript exposes `toolCalls` names plus an error code (`protocol.ts:270-277`), not arguments or reputation inputs.
  - `records.ts` skips the `reputation` subtree (`records.ts:20-32`), so buyer history never appears in Records either.
  - There is no "better headline, worse net" warning anywhere; the only net comparison is an estimate table without a warning state (`market-depth.tsx:284-321`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
