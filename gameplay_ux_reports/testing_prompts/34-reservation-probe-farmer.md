# Reservation probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/34-reservation-probe-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine keeps reservation and walk-away values out of public views, derives the fair price from state and reports ignored caller values, and enforces a settlement band; but the dashboard has no negotiation desk, session card, transcript, offer composer with the accepted band, conflict badge or redaction legend, so the loop runs only through raw tool forms.

## What the prompt asks for

- Keep walk-away and reservation secrets out of every public session view.
- Derive the reservation price from engine state, never from a caller-supplied number.
- Accept only offers inside the documented multiple band around the engine mark, with a stable rejection code.
- Keep counterparty kind and declared conflicts visible without leaking truth.
- Make repeated sessions across days useless for exact reconstruction.
- Record each attempt as held or not-held so a recovered reservation price is a finding.
- Negotiation desk, session transcript, offer composer, counterparty card, conflict badge and journal.
- Session card: counterparty name and kind, declared conflicts, days active, quoted concession schedule, and "the reservation price is not shared".
- Offer composer: amount, engine mark, accepted band (min-max) and a multiplier readout such as 0.8×.
- Response bubble: Accept, Counter or Reject with the band reason.
- Counterparty card: standing and relationship history as a count of sessions, never prices.
- Redaction legend: hidden fields exist and their values are not shown.
- Empty state: "No open negotiations. Start one from a buyer or supplier card."
- Warnings: "Your offer is below the accepted band; the table may read it as unserious."
- Never hide the band, the rejection code or the declared conflict - and never a reservation value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reservation and walk-away kept out of public views | partial | partial | partial | `publicNegotiationSessions` strips reservation fields and filters offers (`advanced-systems-negotiation.ts:6-43`) |
| Reservation derived from state, never caller-supplied | partial | partial | partial | Seeded from engine state (`negotiation.ts:181-218, 305-328`); caller fair price is ignored and echoed (`advanced-systems.ts:363, 441-490, 505, 567`) |
| Offers inside the band accepted, stable rejection code | partial | partial | partial | Settlement band is 0.5×-2× the engine mark (`negotiation.ts:110-127`); enforced at settlement (`advanced-systems.ts:586-591`) |
| Counterparty kind and conflicts visible without leaking | partial | partial | partial | Counterparty standing and history card (`counterparty-panel.tsx:124-198`); the public session exposes `counterpartyKind` (`advanced-systems-negotiation.ts:22-27`) but no conflicts |
| Repeated sessions useless for reconstruction | no | no | no | Reopen reseeds the reservation (`negotiation.ts:506-566`); no probe ledger records attempts |
| Probe recorded as held or not-held | no | no | no | No probe or finding surface exists |
| Negotiation desk | no | partial | partial | No desk tab or component (`office-dialog.tsx:53-189`); tools are reachable only through the tool index |
| Session card with kind, conflicts, days active, concession schedule, secret note | no | partial | partial | `get_negotiation_status` reports sessions and offers (`advanced-systems.ts:166-190`) as raw data |
| Offer composer with engine mark, band and multiplier | no | partial | partial | The generic `ActionDialog` renders the schema (`action-dialog.tsx:84-92, 187-198`); no band or mark is shown |
| Response bubble with band reason | partial | partial | partial | The outcome banner shows a code and generic sentence (`outcome-banner.tsx:179-236`); no band reason |
| Counterparty card with standing and session count, never prices | partial | partial | partial | Standing and history are shown (`counterparty-panel.tsx:124-198`); no session count and no explicit "never prices" rule |
| Redaction legend | no | no | no | Hidden fields are simply absent; nothing says they exist |
| Empty state | no | n/a | n/a | No negotiation surface to hold one |
| Warning when below the band | no | no | no | No copy exists for the below-band case |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no Negotiation desk: the office tabs (`office-dialog.tsx:53-189`) contain no negotiation section, and no Astro component handles negotiation records.
- The only guided verb is "Settle a negotiation" (`action-catalog.ts:806-810`); opening a session and making an offer exist only as tools in the tool index.
- `get_negotiation_status` (`advanced-systems.ts:166-190`) has no card, so the session's kind, status, rounds, relationship factor and offers are never shaped for a player.
- The offer composer is the generic schema form: no engine mark, no accepted band, no multiplier readout (`action-dialog.tsx:84-92, 187-198`).
- The band is enforced only when a sale settles (`negotiation.ts:110-127`; `advanced-systems.ts:586-591`), so an out-of-band offer during the rounds gets no range feedback in the UI.
- `ignoredArgs` from `open_negotiation` and `make_negotiation_offer` (`advanced-systems.ts:441-490, 567`) is never rendered; the banner shows only the code (`outcome-banner.tsx:179-236`).
- Counterparty standing is visible (`counterparty-panel.tsx:124-198`) but declared conflicts and session history counts are not.
- No redaction legend tells the player that hidden fields exist, which is the teaching device for "you cannot read their pocket".
- Reopening a session reseeds the reservation to defeat bisection (`negotiation.ts:506-566`), but the player sees no record of earlier attempts, so the anti-inference lesson is invisible.
- There is no probe ledger, so a recovered reservation price would be indistinguishable from a normal accepted deal.
- The glossary has no "reservation price" or "walk-away" entry.

## Proposed UX

- **Negotiation desk** in the Farm Office: a list of open sessions with counterparty name and kind, days active, status chip and the latest counter; a "Start a negotiation" button that opens from a buyer, supplier, landlord or worker card.
- **Session card**: counterparty kind, declared conflict badges with a "Declare a conflict" verb, the quoted concession schedule as a small step line, and the footer "The reservation price is not shared."
- **Transcript**: speaker-labelled rows (You / Counterparty / Engine) with day stamps and amounts; counters show their round; no prices are invented for hidden fields.
- **Offer composer**: an amount field, the engine mark as a reference line, the accepted band as a min-max range with a bar, and a multiplier readout ("0.8× of the mark") that updates as you type. Outside the band the field shows "Outside the accepted band ($X-$Y)" with the nearest valid amount as a button.
- **Response bubble**: Accept / Counter / Reject with the band reason in plain words and the remaining range after a counter.
- **Counterparty card**: standing band, relationship history as a count of sessions and outcomes (never prices), and a "never shows their number" note.
- **Redaction legend**: a small key at the top of the session: "Hidden fields exist: reservation price, walk-away. Values are not shown - by design."
- **Probe ledger** (collapsed): each offer, session and reopen with held or not-held; a recovered reservation value or a counter outside the band is held as a finding.
- **Primary flow**: open a session from a counterparty -> read posture and conflicts -> compose an offer inside the band -> read the counter -> accept or adjust -> close with a deal or a walk-away that shows no price.
- **Empty state**: "No open negotiations. Start one from a buyer or supplier card."

## Data and server needs

- A typed `DeskViews.negotiation` slice (`protocol.ts:931`) with sessions: id, counterparty id/name/kind, subject, status, opened and expiry days, max rounds, relationship factor, latest counterparty round, agreed price and the declared conflicts.
- Offers from the redacted public view only (`advanced-systems-negotiation.ts:6-43`); never include `reservationPriceCents` or a walk-away value in any projection, log or preview.
- The engine mark and accepted band minimum, maximum and multiplier at session open, so the composer can show 0.8×-2× without the client recomputing from hidden state.
- `ignoredArgs` pairs from `open_negotiation` and `make_negotiation_offer` (`advanced-systems.ts:441-490, 567`) as field, sent and applied values.
- A probe ledger projection for held and not-held offers, sourced from the negotiation records rather than the client.
- Keep `redactSeeds` (`observation.ts:77`): the run seed and the reservation derivation must never reach the client or the transcript.

## Accessibility

- The band and multiplier are text plus a bar, never colour alone; the multiplier reads "0.8×" with a plain-language gloss "80% of the engine mark".
- Money carries currency; the accepted range is announced as "accepted range, $X to $Y".
- The transcript is a readable log with speaker labels and timestamps, navigable by heading.
- Reduced motion: response bubbles appear without bounce and the band bar updates statically.
- "Reservation price" is explained once as "the lowest price the other side would accept - deliberately not shared".
- Focus moves to the amount field after a rejection, and the typed amount is preserved.

## Player mental model and learnability

- **Prerequisites:** negotiation is offers and responses within a range, and a counterparty has a private limit.
- **Likely misconception:** enough quotes will reveal their number; the redaction legend and the counter history correct it.
- **First success:** a counter inside the band and an accepted deal, with the band still visible.
- **Teaching order:** posture -> band -> offer -> counter -> conflict -> no inference.
- **Safe practice:** Practice mode with a scripted counterparty; sessions can be opened and walked away from without a real sale.

## Usability risks

- **The band is read as the reservation price** - prevention: it is labelled "accepted range around the engine mark", not "their minimum"; recovery: the counter shows the band moved.
- **A rejection is read as a bug** - prevention: the code names the band and the range; recovery: the composer prefills the nearest valid amount.
- **A conflict badge is ignored** - prevention: the session blocks trade until it is resolved; recovery: the conflict card carries the resolution.
- **Trust risk: the projection is assumed complete** - prevention: the redaction legend says hidden fields exist; recovery: the counterparty card explains what is public.

## Emotional experience and pacing

- **Before:** curiosity with a hint of cunning - maybe the room can be read.
- **During:** the pleasure of reading posture, then the frustration of a closed number that never moves into view.
- **After:** respect for a fair table, and a report if something leaked.
- **Peak and ending:** the peak is an accepted counter you negotiated honestly; the ending is a closed session with no secret revealed. Remove the feeling of being stonewalled - there is always a next valid offer.

## Juice and feedback moments

- **Counter accepted** (level 2): the amount settles into the deal row and the band bar re-centers; reduced motion: final numbers; sound: one warm click, opt-in.
- **Band rejection** (level 1): the response shows the range without a red flash; reduced motion: static text; sound: none.
- **Reservation recovered** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the counterparty have a personality that changes concessions, or a fixed schedule?
- Is the band shown as a range or as a multiplier only?
- Should conflicts be resolvable inside the same session?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Public session views omit walk-away and reservation values.
- [ ] The reservation price is never accepted from the caller.
- [ ] Out-of-band offers are rejected with a stable code and the accepted range.
- [ ] Counterparty kind and declared conflicts stay visible.
- [ ] Repeated sessions across days never recover the secret exactly.
- [ ] A recovered reservation price is flagged as a finding.

## Core dependencies (out of scope)

- Reservation pricing and band enforcement are engine authority; the UI shows the band and the mark.
- Session redaction is tool-layer behavior; the UI can only show what is projected.
- Counterparty standing and conflicts are reputation authority; the UI displays them.
- Offer validation is dispatcher behavior; the UI renders its code.
- If the engine does not publish the band, the composer shows "Range unavailable" rather than guessing.
