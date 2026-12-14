# Negotiated sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/44-negotiated-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine runs seeded multi-round sessions with a hidden reservation, shrinking concessions and an engine-band settlement, and the tool responses are redacted, but the dashboard has no buyer card, negotiation room, range indicator or deal summary, and the raw session record can expose the reservation the design promises to hide.

## What the prompt asks for

- A one-on-one bargaining conversation with a buyer who has a hidden limit.
- Offers and counters read as information; concessions visibly shrink as the deal nears.
- A hard price band: the player may propose, but only an engine-accepted price closes.
- Walking away as a real option that preserves the relationship.
- Preparation that matters: lot quality, buyer standing and market context.
- A range indicator that never reveals the exact reservation.
- Payment terms (cash or receivable) shown before confirming.
- A settlement ticket reconciling to the deal summary.
- An empty state: "No private buyers are interested right now. Try an elevator or a direct channel."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer card with standing and preferences | partial | partial | no | `BuyerBoard` (`market-depth.tsx:252-320`) lists standing; `CounterpartyPanel` (`counterparty-panel.tsx:299`) shows a standing card in the Neighbours desk only |
| Open a negotiation | partial | partial | no | `open_negotiation` is a specialist form (`advanced-systems.ts:358`); `action-catalog.ts` has no entry |
| Submit an offer and read the counter | partial | partial | no | `make_negotiation_offer` (`advanced-systems.ts:500`); the counter returns in the result text, no round view |
| Range band and round history | no | no | no | No projection or component; the reservation is hidden in `publicNegotiationSessions` (`advanced-systems-negotiation.ts:6-45`) |
| Deal summary with payment terms | no | partial | no | `settle_negotiated_sale` form (`advanced-systems.ts:586`); no summary, no terms line, no agreed-price gate |
| Walk away and keep the buyer | no | partial | no | `reopen_negotiation` exists for leases (`leases.ts:700`); no walk-away verb on the dashboard |
| Settlement ticket | no | partial | no | `TurnResultView.results` (`protocol.ts:1231-1238`) carries flat details only |
| Empty state | no | no | no | No negotiation surface exists |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form or a flat fact; no = nothing in the dashboard.

## Gaps

- No negotiation room. Offers and counters are separate tool calls, and the history is only readable through `get_negotiation_status` (`advanced-systems.ts:169`) as inbox text.
- The `negotiate` catalog entry only settles (`action-catalog.ts:806-811`), so `open_negotiation` and `make_negotiation_offer` are specialist fallback entries (`action-catalog.ts:1250-1265`) with schema-derived fields; optional context such as a rationale note never renders.
- No range band: `counterQuoteForRound` (`negotiation.ts:256-279`) walks from the opening quote toward the reservation, but the UI shows neither the opening position nor the movement.
- No concession hint: the engine knows the round-to-round move, yet nothing says `the buyer barely moved this round`.
- No buyer preparation surface: `relationshipScore` shapes the spread and concession (`negotiation.ts:162-179`), and the buyer standing is already in `BuyerBoard`, but the negotiation screen never shows it beside the offer.
- The agreed-price gate is invisible: `negotiatedSalePriceWithinBand` (`negotiation.ts:116-128`) enforces 0.5x-2x the engine mark at settlement (`advanced-systems.ts:692-740`), and the confirm button is enabled from required fields alone (`action-dialog.tsx:79-87`), so a player can submit a settlement with no accepted price and only learn from the rejection.
- Trust risk: the reservation price is persisted on the session (`negotiation.ts:328`, `state/advanced-systems-state.ts:83`) and the generic record walk projects session scalars into `context.records` (`records.ts:189-215`), keeping up to 14 scalar fields (`records.ts:149-164`), including `reservationPriceCents`. The All records tab can therefore show the exact hidden limit that `advanced-systems-negotiation.ts` redacts from tool output.
- Walk-away is not a first-class verb on the negotiation surface, and no standing effect is shown for it.
- No settlement ticket: the deal's agreed price, quantity and buyer are not persisted where the UI can reconcile them.

## Proposed UX

- **Buyer card** (Market desk > Private buyers, and the Neighbours counterparty page): name, portrait chip, standing stars, preferred goods, past deals and a one-line `what this buyer values` (quality, volume, on-time delivery). A buyer with an open session shows `Negotiating - round 2`.
- **Negotiation room** (one sheet, opened from the card): a two-column conversation - your offers on the right, buyer counters on the left - with a round counter and a price axis. The axis draws a broad `typical range` band derived from the engine mark, never the reservation, and a marker for your last offer.
- **Offer composer**: price per unit with the unit shown, a short rationale chip row (`quality`, `volume`, `timing`) that writes a note, and `Send offer`. `Hold firm`, `Accept counter` and `Walk away` sit beside it; `Walk away` closes with `This buyer remains available for a future lot`.
- **Concession hint** under each counter: `The buyer moved a lot on that round` or `The buyer is barely moving now`, with the round's movement in tabular figures.
- **Deal summary** appears when both sides agree: agreed price, quantity, delivery day, payment terms (`cash` or `receivable`), and a `Confirm sale` button that is disabled until an accepted price exists. A `Start a new session` link is the only way to change a locked price.
- **Settlement ticket**: agreed price, quantity, net, payment method, buyer link and the market reference beside it so the player can judge the close.
- Primary flow: buyer card -> room -> opening offer -> counter -> hint -> accept or hold -> summary -> confirm -> ticket.

## Data and server needs

- A typed `negotiation` slice of sessions into `TurnContext`: id, buyer, subject lot, status, round, max rounds, expiry, last farmer offer, last counter, agreed price, payment terms and the public range band. The engine already stores all of this (`state/advanced-systems-state.ts:56-92`), and `publicNegotiationSessions` (`advanced-systems-negotiation.ts:12-45`) is the redaction pattern to reuse.
- Redact `reservationPriceCents` (and `runSeed`, `relationshipFactor`) from the record projection, not only from tool responses: add the session keys to the skip list in `records.ts:18-30` or project a redacted negotiation view instead of walking raw state.
- Project the engine mark and the allowed band edges (0.5x-2x, `negotiation.ts:105-128`) so the range indicator is honest without exposing the reservation.
- Surface buyer standing and `relationshipScore` beside the offer, and the payment terms the settlement will use.
- Return the settlement receipt (agreed price, quantity, net, buyer, market reference) into `ToolEnvelopeSummary.details` (`protocol.ts:1231-1238`) so the ticket reconciles to the summary.
- Keep caller-supplied `priceCents`, `fairPriceCents` and `relationshipScore` echoed as `ignoredArgs` (`advanced-systems.ts:441-470`, `:560-570`); the UI shows only engine-derived values.

## Accessibility

- The price axis has a text alternative: each round is listed with price and direction.
- Numbers carry units and tabular figures; the range is described in words as well as drawn.
- The conversation is a semantic ordered list that screen readers can follow, with new counters announced politely.
- Keyboard path: buyer card -> room -> offer field -> send -> counter -> accept/hold/walk -> summary -> confirm; focus is trapped in the room.
- Reduced motion removes the message slide-in; new counters appear instantly with the same meaning.

## Player mental model and learnability

- **Prerequisites:** the student has a lot, can read a buyer card and understands a counter-offer.
- **Likely misconception:** the buyer has a visible price the player can type in. The reservation is hidden; the player proposes and reads the response.
- **First success:** open a session, make an opening offer inside the range, read a counter and settle at a price the buyer accepted.
- **Teaching order:** open a negotiation -> range band -> offer and counter -> shrinking concessions -> accept or hold -> settlement with payment terms.
- **Safe practice:** the first buyer allows three rounds with a visible range band and a guided accept; walking away preserves the relationship and says so.

## Usability risks

- **Offering far outside the band** - prevention: the offer field shows the typical range and suggests a nearby valid number; recovery: the rejection keeps the session alive and the range stays visible.
- **Typing an agreed price** - prevention: no price field is editable for settlement and the confirm button is disabled until an accepted offer exists; recovery: settlement pays only the engine-derived agreed price (`advanced-systems.ts:620-700`).
- **Missing the payment terms** - prevention: terms (cash or receivable) sit in the deal summary before confirm, with the receivable risk named; recovery: the ticket repeats them with the buyer link.
- **Trust risk - the hidden limit leaking through records** - prevention: redact the reservation from the record projection and never render it in any table; recovery: if a session was already exported, the UI must not display the field and the projection is fixed at the source.

## Emotional experience and pacing

- **Before:** personal, slightly competitive curiosity about this buyer.
- **During:** conversational tension - each round is information.
- **After:** pride in a good close; a calm walk-away when the price is wrong.
- **Peak and ending:** the agreed-price lock is the peak; the settlement ticket comparing it with the market reference is the ending. Remove intimidation: the reservation is never shown, so no one can feel cheated by a hidden number.

## Juice and feedback moments

- **Counter arrives** (level 2): the buyer's message slides onto the price axis beside your offer; reduced motion: instant row; sound: none.
- **Concession shrinks** (level 1, decision surface): the axis marker shows a smaller move than last round with a hint line; reduced motion: table row; sound: none.
- **Deal locked** (level 3, milestone): the price locks and the summary confirms; reduced motion: summary only; sound: a handshake, opt-in.
- **Walk away** (level 1): the session closes with `This buyer remains available for a future lot`; reduced motion: same; sound: none.

## Open questions

- Do students read shrinking concessions as a signal without a hint?
- Is the hidden reservation satisfying or frustrating in the first session?
- Should payment terms be a mid-game reveal or visible from the start?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A negotiation can be opened, offered and settled from one screen without typed session ids.
- [ ] The exact reservation is never shown anywhere, including the records tab.
- [ ] A plausible range and the round history with shrinking concessions are shown.
- [ ] An out-of-band offer is rejected with a nearby valid range and no loss of session.
- [ ] The player cannot type an agreed price; settlement pays only the engine-derived price.
- [ ] Payment terms (cash versus receivable) appear before the deal is confirmed.
- [ ] A walk-away ends the session cleanly and leaves the buyer available later.
- [ ] The settlement ticket reconciles to the deal summary.

## Core dependencies (out of scope)

- Reservation prices, concession schedules and the hard price band are engine-derived; the UI never receives the exact reservation.
- Buyer standing and reputation effects come from the reputation system.
- Market reference prices come from the market engine.
- Receivable risk and buyer default depend on the contract and reputation models.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No negotiation room. Offers and counters are separate tool calls, and the history is only readable through `get_negotiation_status` (`advanced-systems.ts:169`) as inbox text.
  - The `negotiate` catalog entry only settles (`action-catalog.ts:806-811`), so `open_negotiation` and `make_negotiation_offer` are specialist fallback entries (`action-catalog.ts:1250-1265`) with schema-derived fields; optional context such as a rationale note never renders.
  - No range band: `counterQuoteForRound` (`negotiation.ts:256-279`) walks from the opening quote toward the reservation, but the UI shows neither the opening position nor the movement.
  - No concession hint: the engine knows the round-to-round move, yet nothing says `the buyer barely moved this round`.
  - No buyer preparation surface: `relationshipScore` shapes the spread and concession (`negotiation.ts:162-179`), and the buyer standing is already in `BuyerBoard`, but the negotiation screen never shows it beside the offer.
  - The agreed-price gate is invisible: `negotiatedSalePriceWithinBand` (`negotiation.ts:116-128`) enforces 0.5x-2x the engine mark at settlement (`advanced-systems.ts:692-740`), and the confirm button is enabled from required fields alone (`action-dialog.tsx:79-87`), so a player can submit a settlement with no accepted price and only learn from the rejection.
  - Trust risk: the reservation price is persisted on the session (`negotiation.ts:328`, `state/advanced-systems-state.ts:83`) and the generic record walk projects session scalars into `context.records` (`records.ts:189-215`), keeping up to 14 scalar fields (`records.ts:149-164`), including `reservationPriceCents`. The All records tab can therefore show the exact hidden limit that `advanced-systems-negotiation.ts` redacts from tool output.
  - Walk-away is not a first-class verb on the negotiation surface, and no standing effect is shown for it.
  - No settlement ticket: the deal's agreed price, quantity and buyer are not persisted where the UI can reconcile them.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
