# Buyer reputation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/27-buyer-reputation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Market desk publishes buyer cards with band, score, price and payment-terms multipliers, delivery standing, miss penalty and outstanding receivables, plus a per-buyer net comparison that skips suspended buyers, and an appeal action exists; but payment history and per-delivery outcomes are explicitly unpublished, there is no default-recording flow or blacklist banner in the guided loop, and the sale dialog does not carry the chosen buyer's reputation adjustment or expected payment date.

## What the prompt asks for

- Counterparty reputation as a visible, changing score with real consequences for price and contract terms.
- A default the player can feel: slower payment, a reduced collection and a blacklist marker.
- An honest blacklist: a defaulting buyer disappears from offers and the player can see why.
- The lesson that a better headline price from a shaky buyer may be worth less.
- A path forward after a default: other buyers, an appeal, and a cleaner next season.
- Guided Farm: a buyer directory card, buyer cards in the Market, a receivable card on default and a blacklist banner.
- Manual: the counterparty read panel, the contract settlement list and the buyer-terms form.
- AI cockpit: the model's buyer choice, the reputation it read and the default that followed.
- Specific controls: buyers picked from directory rows, a channel select, a bounded distance slider, and a record-default form prefilled from the receivable that only asks for its named evidence.
- Warnings for a prior default, a blacklist and "better headline price, worse terms"; a learning recap; an in-dialog receipt with a next action; the deal visible before commitment.
- Accessibility: text-plus-icon bands, tabular figures with units, a plain-language directory summary, keyboard-complete paths, 360 px stacked cards, 44 px row actions and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer card with name, band, on-time record, payment days and terms | partial | partial | no | `buyerFacts` shows band, score, price terms, payment terms, delivery standing and miss penalty (`buyer-card.tsx:39-92`); on-time rate and payment days are named as unpublished (`buyer-card.tsx:105-117`). |
| Reputation-adjusted price as a separate line before commitment | partial | partial | no | The estimate ticket lists a "Buyer standing" multiplier row (`sale-estimate.ts:57-65`) and the wizard lists counterparty badges with band, score and price multiplier (`grain-sale-wizard.tsx:272-289`); the per-buyer net table lives outside the sale dialog (`market-depth.tsx:593-691`). |
| Compare buyers side by side | yes | partial | no | The BuyerBoard ranks net estimates per lot with band, score, standing, relative multiplier and net (`market-depth.tsx:543-691`) and names the best open buyer (`:674-684`); the sale dialog itself does not embed it. |
| Default reduces or delays the collection, with both effects shown | partial | partial | no | Receivables list contract, buyer, due date, amount and status (`contract-book.tsx:332-396`); a default marker is only a text list (`contract-book.tsx:279-283`), and no haircut or delay amount is shown per receivable (`protocol.ts:1391-1398`). |
| Blacklisted buyer gains a marker and disappears from offers | partial | partial | no | Buyers are marked suspended with the authority named (`buyer-card.tsx:25-32`), excluded from the best-open pick and sorted last in the comparison (`market-depth.tsx:542-560`), and listed in the contract book (`contract-book.tsx:274-278`); the guided sale wizard still lists every counterparty as a badge without a suspended label (`grain-sale-wizard.tsx:272-289`). |
| Blacklist reason and date inspectable | partial | partial | no | The card says "suspended · listed" or "suspended · score band" (`buyer-card.tsx:28-31`); no date, and the cause enum is the only reason (`protocol.ts:1243-1259`). |
| Buyer directory with filters | partial | partial | no | The Counterparty panel searches by id, kind, role or band (`counterparty-panel.tsx:417-422`) and groups rows (`:430-446`); no channel, distance or blacklist filter. |
| Record a default | no | no | no | No such action exists in the catalog; only `appeal_contract_default` is offered (`action-catalog.ts:1170-1176`). Defaults are engine-driven. |
| Appeal flow with evidence requirements | partial | yes | no | The appeal tool exists (`market-channels.ts:269-303`) and the contract book shows "Appeal evidence ready/missing" (`contract-book.tsx:292-294`); no guided appeal card or evidence checklist. |
| Warnings for prior default / blacklist / worse net | partial | partial | no | The blacklist line is plain text (`contract-book.tsx:274-283`) and counterparty warnings are generic (`counterparty-plan.ts:583-615`); there is no "better headline price, worse terms" comparison. |
| Learning recap after payment or default | no | no | no | No recap surface; history rows are linked records only (`counterparty-panel.tsx:293-333`). |
| In-dialog receipt for a sale or a recorded default | partial | partial | no | The action receipt stage covers a sale (`action-dialog.tsx:1043-1133`); there is no default to record, and no "See other buyers" action. |
| No-history buyer shows "no payment record yet", not 100% | yes | yes | no | The card prints "Not published" with the reason rather than a perfect record (`buyer-card.tsx:39-64`, `:105-117`). |
| Empty state | yes | n/a | n/a | The buyer list renders "No buyer standing reported." (`market-depth.tsx:564-566`); the counterparty panel has its own no-match copy (`counterparty-panel.tsx:425-428`). |
| Keyboard, 360 px and axe | partial | partial | no | Directory rows are buttons with `aria-pressed` (`counterparty-panel.tsx:107-130`); there is no focus return from the detail panel, no 360 px test and no axe test in `src/_astro/tests`. |

## Gaps

- The reputation story stops at the card. A buyer's payment history is not persisted, so "the elevator that always pays on time" and "the one who stiffed you" cannot be told apart in the UI (`buyer-card.tsx:105-117`).
- There is no default moment. A default appears as a text marker in the contract book (`contract-book.tsx:279-283`) and a suspended badge, with no receivable haircut, no delay line and no receipt.
- There is no "Record default" control or guided form, and the prompt's evidence-named form cannot exist until the engine exposes the action (`action-catalog.ts:1170-1176` has only the appeal).
- Blacklist visibility is fragmented: the BuyerBoard receives a suspended set assembled from two sources (`market-desk.tsx:1291-1296`), the contract book prints a comma list (`contract-book.tsx:274-278`), and no banner sits in the guided loop.
- The sale dialog does not show the chosen buyer's reputation adjustment or expected payment date; the counterparty badges are unlabeled beside the channel buttons (`grain-sale-wizard.tsx:272-289`).
- The per-buyer comparison table is estimate-labelled but sits in a dense side column below the lots (`market-depth.tsx:593-691`), so the player can sell without ever seeing it.
- Appeal is a bare quick action (`action-catalog.ts:1170-1176`); there is no card explaining the evidence argument, the fee or the outcome.
- No learning recap and no reputation history chart; standing causes are a single latest reason (`counterparty-panel.tsx:217-228`).
- Raw counterparty ids are the visible name on every buyer row and badge (`buyer-card.tsx:136`, `market-depth.tsx:448-450`, `:491`, `grain-sale-wizard.tsx:281`); the prompt asks for names, with ids in a disclosure.

## Proposed UX

- **Buyer directory card** (Market > Buyers): a sortable list of buyer rows - name, band chip, score, price multiplier, payment terms, outstanding receivable - with a plain-language summary ("3 buyers, 1 blacklisted"). Filters are band, channel and distance.
- **Buyer card**: the existing facts, plus a payment record strip that reads "No payment record yet - band is provisional" when empty. A blacklisted buyer shows the date, the reason and the appeal link on its face.
- **Sale preview**: headline price, a reputation adjustment line (positive or negative), net, expected payment date and a risk note. The adjustment line uses the same numbers as the directory.
- **Receivable card**: amount due, buyer, due date, status, and on a default marker an "(estimate)" expected payout with the haircut and delay shown separately from the settled amount.
- **Default receipt**: posted collection, haircut, days late, blacklist status and two actions - "See other buyers" and "Appeal the default". It stays until dismissed.
- **Appeal card**: required evidence checklist, filing fee, and the expected outcome range.
- Primary flow: compare buyer cards → sell to the best net → watch the payment land on time or default → read the receipt → pick a healthier buyer.

## Data and server needs

- A payment record per buyer (on-time rate, average days, last payment) or an explicit engine statement that it is not persisted (`buyer-card.tsx:105-117` names the current limit).
- Per-buyer default markers with date, reason and outcome, plus the receivable haircut and delay cents from the engine.
- A "record default" tool if the design wants the player to record it; otherwise the UI must present the engine-driven default and its receipt.
- Blacklist date and reason beyond the `band`/`list` cause enum (`protocol.ts:1256-1258`), and the appeal state on the buyer view.
- Buyer distance and channel for the directory filters; `BuyerTermsView` currently carries band, blacklist and price multiplier only (`protocol.ts:1476-1480`).
- The reputation adjustment per buyer in the sale preview, using the published multiplier rather than a client-side re-price (`lot-quality.ts` buyer standing lines).
- Receivable expected payout with the haircut labelled as an estimate (`contract-book.tsx:332-396`).

## Accessibility

- Bands use text plus an icon or shape, never colour alone; the suspension badge is a word.
- Payment days and amounts are tabular figures with units; the directory has a one-sentence summary for screen readers.
- Keyboard path: Market > buyer row > Enter to inspect > Sell; Escape closes the detail and returns focus to the row; the sale confirm is reachable without a pointer.
- At 360 px the directory becomes stacked buyer cards with band, terms and blacklist status wrapping under the name; no horizontal scroll and every row action is 44 px.
- Reduced motion disables badge flips and count-ups; the values are still shown.
- Axe-clean directory and sale dialog, with a band's accessible name reading the band word plus its meaning.

## Player mental model and learnability

- **Prerequisites:** the player has sold a lot and knows a buyer can pay later or not in full.
- **Likely misconception:** the headline price is what the sale is worth. Reputation adjusts price and terms, so a higher headline from a shaky buyer can net less.
- **First success:** compare two buyer cards, sell to the better net after the adjustment, and watch the payment land on time.
- **Teaching order:** buyer card and paying record, reputation-adjusted price, terms, default and haircut, blacklist, alternative buyers.
- **Safe practice:** simple buyer cards for the first sale, reputation detail unlocking after the first contract, and the adjustment line visible before confirm.

## Usability risks

- **Chasing the headline price** - prevention: the preview lists headline, adjustment and net in that order; recovery: the comparison warning "Better headline price, worse terms: net is lower".
- **Contracting a blacklisted buyer** - prevention: blacklist status sits on the card and in the directory filter; recovery: "Find an alternative" with a filtered list.
- **Assuming a default is final** - prevention: the marker stays visible with its appeal link; recovery: the appeal flow and other-buyer path are offered on the receivable card.
- **A missing payment record read as a perfect record** - prevention: "no payment record yet", never a 100% badge; recovery: the card says the band is provisional.
- **A defaulting buyer offered with no visible reason** - prevention: a blacklisted buyer never appears as the best open buyer and, if listed, carries date and reason (`market-depth.tsx:542-560`); recovery: the filtered alternative list.
- **Estimate dressed as settled** - prevention: an expected payout on a defaulted receivable is labelled "(estimate)" with the haircut separate from the settled amount.

## Emotional experience and pacing

- **Before:** wariness and curiosity about who these buyers really are.
- **During:** a comparative, slightly competitive read of prices and terms.
- **After:** reassurance on a clean payment; a controlled burn on a default, with numbers and next steps.
- **Peak and ending:** the first default is the peak (dramatic but fair); the buyer-card recap is the ending. The history explains it, so betrayal never arrives without a reason.

## Juice and feedback moments

- **Payment lands** (level 2): the receivable card clears and cash posts with an on-time note; reduced motion: static receipt; sound: none.
- **Default marker** (level 3): the buyer card flips to a suspended marker with haircut and delay lines; reduced motion: static marker; sound: an opt-in dull bell.
- **Reputation adjustment line** (level 1): the adjustment appears beside the headline in the sale preview; reduced motion: same; sound: none.
- **Directory summary** (level 1): "3 buyers, 1 blacklisted" updates as filters change; reduced motion: same; sound: none.

## Open questions

- Do students weigh terms if the headline is the biggest number on the card?
- Should the first default happen in the tutorial or be earned later?
- Is an appeal flow understandable without a default to try it on?

## Acceptance criteria

- [ ] Every buyer card shows a reputation band with a plain-language meaning.
- [ ] The sale preview shows the reputation adjustment as a separate line beside the headline.
- [ ] A default's collection reduction or delay is visible per receivable with both effects.
- [ ] A defaulted buyer gains a marker, disappears as the best open buyer, and the reason stays inspectable.
- [ ] Terms differences between buyers are comparable side by side.
- [ ] The player is never steered to a blacklisted buyer without an explanation.
- [ ] A sale or a default ends on an in-dialog receipt with a next action.
- [ ] No raw buyer id, status code or JSON appears on a buyer card; ids live only in a disclosure.
- [ ] Every amount, payment day and distance is unit-labelled, and estimates are marked.
- [ ] A buyer with no history reads "no payment record yet", not a perfect score.
- [ ] A test names the blacklist behaviour: a blacklisted buyer cannot be contracted.
- [ ] The directory and sale dialog are axe-clean and have no horizontal overflow at 360 px, with focus returning after Escape.

## Core dependencies (out of scope)

- Reputation score math, band cutoffs, price and terms multipliers and default recovery rates are engine calibration.
- Which buyers exist and their baseline terms are catalog truth.
- Default probability and payment timing are marketing-contract rules.
