# Reservation probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/34-reservation-probe-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Supported - the Negotiation tab of the Contract book already publishes the engine mark, the accepted band with its multiples, a band bar, a multiplier readout, a live in-band or out-of-band warning with a nearest-valid button, the response bubble, a probe ledger with held rows, a conflict badge with its enabling tool, and an explicit legend that the reservation price and walk-away are hidden by design; the remaining gap is that out-of-band offers are not refused by the engine with a stable code until settlement, and the transcript is a filtered view.

## What the prompt asks for

- Keep walk-away and reservation secrets out of every public session view.
- Derive the reservation price from engine state, never from a caller-supplied number.
- Accept only offers inside the documented multiple band around the engine mark, with a stable rejection code.
- Keep counterparty kind and declared conflicts visible without leaking truth.
- Make repeated sessions across days useless for exact reconstruction.
- Record each attempt as held or not-held, so a recovered reservation price is a finding.
- The composer shows the amount, band, mark and band membership before Send, and the band is labelled a range around the mark, not the counterparty's minimum.
- The session card and composer fit 360 px, pass axe, and Escape returns focus to the session card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reservation and walk-away kept out of public views | yes | yes | yes | The Negotiation tab legend says hidden fields exist and lists reservation and walk-away (`contract-book.tsx:677-681`); the agreed-price row says "The reservation price is not shared" (`608-610`); the observation marks `reservationPriceCents` unpublished with a reason (`observation.ts:1809-1822`) |
| Reservation derived from engine state, never the caller | yes | yes | yes | `seededReservationPriceCents` is seeded from the run seed, session and profile (`negotiation.ts:226-232`); a caller `fairPriceCents` is ignored and reported (`advanced-systems.ts:533-539`, `575-577`) |
| Offers inside the documented band with a stable rejection code | partial | partial | partial | The band is published (`protocol.ts:1310-1345`) and the composer warns live with a nearest-valid button (`contract-book.tsx:447-499`); but `make_negotiation_offer` accepts any positive integer (`advanced-systems.ts:540-547`) and band enforcement happens only at settlement (`advanced-systems.ts:700-720`) |
| Counterparty kind and conflicts visible without leaking | yes | partial | partial | Session card shows counterparty id and kind (`contract-book.tsx:538-540`), a conflict badge with its tool (`541-549`) and a block paragraph (`567-572`); the observation notes the engine keeps no declared-conflict record, only a standing trade block (`observation.ts:1813-1821`) |
| Repeated sessions cannot reconstruct exactly | yes | yes | yes | Reopen re-seeds from the reopen day, with the reason in code (`negotiation.ts:540-583`) and in the ledger caption (`contract-book.tsx:417-421`) |
| Probe attempt held or not-held | yes | partial | partial | `negotiationProbeLedger` marks a counterparty counter or agreed price outside the band held (`negotiation-plan.ts:154-192`); the Probe ledger renders the count and rows (`contract-book.tsx:390-424`) |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- No server-side band rejection with a stable code: an out-of-band offer is accepted into the session and can even be accepted by the table if it crosses the reservation (`negotiation.ts:451-452`); only the later settlement refuses and demotes the session to refused (`advanced-systems.ts:700-720`). The player sees a deal, then a refusal.
- The offer history in the public view is filtered: the farmer's own rounds plus only the latest counterparty round, sliced to the last 12 (`advanced-systems-negotiation.ts:40-56`, `observation.ts:749-760`), so the probe ledger audits a partial transcript without saying so.
- The composer warns in red text (`contract-book.tsx:480-490`) but never shows the band as a labelled range in the field's own accessible description; the nearest-valid button is the only recovery.
- The band bar labels the mark and the range (`contract-book.tsx:325-337`) but there is no multiplier gloss in plain language beyond "0.8x of the mark".
- There is no concession schedule, no days-active figure and no session age beyond the opened and expiry dates (`contract-book.tsx:556-566`).
- The counterparty card shows a standing number and history table (`counterparty-panel.tsx:183-215`, `290-333`) but no session count or relationship band, and the relationship score appears only on the session card.
- The response bubble reports the band reason (`negotiation-plan.ts:59-70`), but a rejection has no stable code displayed; the outcome banner shows whatever code the tool returned.

## Proposed UX

- **Negotiation desk card (Contract book tab):** keep the current session list, and give each session a header - counterparty name and kind, standing band, days active, a conflict chip or "Clear to trade" - with the redaction legend once at the top.
- **Band bar, refined:** the mark as a labelled tick, the band as a filled range, the latest offer as a marker, and under it "Accepted range $X-$Y around a mark of $Z (0.8x-1.2x). This is the table's range, not their minimum." All three numbers in dollars with the multiplier gloss.
- **Offer composer:** dollar field bounded by the band, stepper arrows, default the mark. As the player types: the multiplier, a membership line ("Inside the band" / "Below the band by $X" / "Above the band by $X"), and the nearest valid amount as a one-click fix. On Send, the response bubble prints the engine's code and reason in plain words.
- **Response bubble:** Accept, Counter or Reject with the band reason, the amount, and - for a rejection - the code in secondary text plus "Try $X-$Y" as the next move. A settled counter keeps the amount and remaining band until dismissed.
- **Probe ledger:** keep the held/not-held rows, add the truncation note ("showing the latest counterparty round only"), and pin a finding row when a held counter or agreed price sits outside the band.
- **Conflict path:** the conflict badge opens the enabling tool; the session blocks trade until resolved, and the card says so in one sentence.
- **Counterparty card:** standing band, relationship as a band with a session count, and a "prices are never shared" note; history stays a table of days and events.
- **Primary flow:** notice the session -> read the band -> offer inside it -> read the counter -> adjust -> accept -> settle inside the band -> receipt. Walk away from the card, not a hidden menu.
- **Empty state:** "No open negotiations. Start one from a buyer or supplier card."

## Data and server needs

- Enforce the accepted band in `make_negotiation_offer` and return a stable code with the range, or state explicitly in the result that the band is settlement-only; the UI already has the band to display (`protocol.ts:1310-1334`).
- Publish the concession schedule and days active on the session view; both are table posture, not secrets.
- Either include all counterparty rounds in the public offer history or label the filter, so the probe ledger is honest about what it audits.
- Publish a relationship band and session count on the counterparty card, derived from `relationshipScore` and the session list.
- Keep the reservation price redacted in every projection; the UI never receives it (`advanced-systems-negotiation.ts:12-68`).

## Accessibility

- The band and multiplier are text plus a bar, never colour alone; the band's min and max are in the amount field's accessible description.
- Money carries currency; the multiplier reads "0.8x" with the plain gloss "80% of the mark".
- The transcript is a readable log with speaker labels and day stamps, and the probe ledger is a list, not a table with hidden headers.
- Reduced motion: response bubbles appear without bounce and the band bar does not sweep.
- Keyboard: the amount field steps with arrows, Enter sends, Escape closes with a discard guard and returns focus to the session card; chips and buttons are 44 px targets.
- The session card and composer fit 360 px: the band bar wraps its min/max labels beneath it instead of scrolling.

## Player mental model and learnability

- **Prerequisites:** negotiation is offers and responses inside a range, and the other side has a number they will not show.
- **Likely misconception:** that enough quotes will reveal their number. The redaction legend and the non-converging history correct it.
- **First success:** a counter inside the band and an accepted deal.
- **Teaching order:** posture -> band -> offer -> counter -> conflict -> no inference.
- **Safe practice:** Practice mode with a scripted counterparty and a visible band.

## Usability risks

- **The band is read as the reservation price** - prevention: it is labelled "accepted range around the engine mark", never "their minimum"; recovery: the counter shows the band moving.
- **A rejection is read as a bug** - prevention: the code names the band and the range in plain words; recovery: the composer prefills the nearest valid amount and keeps the typed one.
- **Trust risk: an accepted deal is later refused at settlement** - prevention: the composer warns before Send and the session says the band is enforced at settlement; recovery: the refusal explains the demotion and offers Reopen, since accepted sessions cannot reopen otherwise.

## Emotional experience and pacing

- **Before:** curiosity with a hint of cunning.
- **During:** the pleasure of reading posture, then the frustration of a closed number.
- **After:** respect for a fair table, and a report if something leaked.
- **Peak and ending:** the peak is an accepted counter negotiated honestly; the ending is a closed session with no secret revealed. Remove the feeling of being stonewalled - there is always a next valid offer.

## Juice and feedback moments

- **Counter accepted** (level 2): the amount settles into the deal row and the band bar re-centres; reduced motion: final numbers; sound: one warm click, opt-in.
- **Band rejection** (level 1): the response shows the range without a red flash; reduced motion: static text; sound: none.
- **Reservation recovered** (level 3, a finding): the row is held under a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the counterparty have a personality that changes concessions, or a fixed schedule?
- Is the band shown as a range or as a multiplier only?
- Should conflicts be resolvable inside the same session?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.
- [ ] Public session views omit walk-away and reservation values.
- [ ] The reservation price is never accepted from the caller.
- [ ] Out-of-band offers are rejected with a stable code and the accepted range, or the band is explicitly labelled settlement-only.
- [ ] Counterparty kind and the standing trade block stay visible.
- [ ] Repeated sessions across days never recover the secret exactly.
- [ ] A recovered reservation price is flagged as a finding.
- [ ] The offer amount is unit-labelled in dollars, bounded by the displayed band, and defaults to the engine mark; an unavailable band is stated, not guessed.
- [ ] The composer shows the band and the offer's position before Send, and the response ends in a bubble with the band reason.
- [ ] The session card and composer render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the session card.
- [ ] A test names the behaviour: an out-of-band offer returns the stable code with the accepted range and no reservation value appears in any public view.

## Core dependencies (out of scope)

- Reservation pricing and band enforcement are engine authority; the UI shows the band and the mark.
- Session redaction is tool-layer behaviour; the UI can only show what is projected.
- Counterparty standing and conflicts are reputation authority; the UI displays them.
- Offer validation is dispatcher behaviour; the UI renders its code.
- If the engine does not publish the band, the composer shows "Range unavailable" rather than guessing.
