# Reservation-probe farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/34-reservation-probe-farmer.md`. Focus: the Guided Farm experience of reading a negotiation table and never being able to read the other side's pocket.

## Player fantasy

You are the horse trader who reads the room - posture, declared conflicts, the concession schedule - and tries to infer the number the other side will never say. The fantasy is *a fair table*: you can read everything a trader would show, and the one secret stays secret. A band rejection should feel like the table's rules, not a locked door.

## Goals

- Keep walk-away and reservation secrets out of every public session view.
- Derive the reservation price from engine state, never from a caller-supplied number.
- Accept only offers inside the documented multiple band around the engine mark, with a stable rejection code.
- Keep counterparty kind and declared conflicts visible without leaking truth.
- Make repeated sessions across days useless for exact reconstruction.
- Record each attempt as held or not-held so a recovered reservation price is a finding.

## Where it appears

- **Guided Farm:** the Negotiation desk, the session transcript, the offer composer, the counterparty card, the conflict badge and the journal.
- **Manual:** the negotiation tool group - brief.
- **AI cockpit:** the redacted session view the model receives, with hidden fields marked - brief.

## Core loop

1. **Notice** a session card with counterparty kind, declared conflicts, the quoted concession schedule and the offer history.
2. **Choose** an offer - fair, a lowball, or a high anchor - or open another session to gather quotes.
3. **Confirm** in the composer, which shows the accepted band in dollars and the engine mark as a reference.
4. **See** an accepted counter, a band rejection with the range, or a walk-away.
5. **Next** adjust within the band, bring a different counterparty, or resolve the declared conflict.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Make an offer | Offer composer | Session, amount | Accepted, countered, or rejected with a code |
| Open a session | Negotiation desk | Counterparty, topic | Public session view with posture and quotes |
| Read the transcript | Session card | - | Concessions and responses, no secrets |
| Declare a conflict | Counterparty card | Conflict | Conflict badge updates |
| Walk away | Session card | - | The session closes; no price is shown |
| Enter an offer | Offer composer | Session picker (counterparty, topic), amount in dollars (bounded by the displayed band, default the engine mark) | Out-of-band amounts are marked live with the nearest valid value |
| Pick a counterparty | Negotiation desk | Counterparty picker (name, kind, conflicts) | The session card shows the band and the redaction legend |

## Screens and panels

- **Session card:** counterparty name and kind, declared conflicts, days active, the quoted concession schedule, and the note "the reservation price is not shared".
- **Offer composer:** amount, the engine mark as a reference, the accepted band (min-max), and a multiplier readout such as 0.8×.
- **Response bubble:** Accept, Counter or Reject, with the band reason.
- **Counterparty card:** standing and relationship history as a count of sessions, never prices.
- **Redaction legend:** a small key stating that hidden fields exist and their values are not shown.
- **Empty state:** "No open negotiations. Start one from a buyer or supplier card."

## Feedback and consequences

- **Before commitment:** the band in dollars, the engine mark, and whether the current offer is inside it.
- **After commitment:** the response, the remaining band, and a journal line.
- **Warnings:** "Your offer is below the accepted band; the table may read it as unserious."
- **Never hide:** the band, the rejection code or the declared conflict - and never a reservation value in any view; that would be a finding.
- **Deal visible before commitment:** the composer shows the amount, the accepted band, the engine mark and whether the offer is inside it in one block before Send; the band is labelled a range around the mark, not their minimum, and a band the engine has not published says "Range unavailable".
- **In-dialog receipt:** an offer ends in a response bubble with the band reason and a journal line; an accepted counter keeps the settled amount and the remaining band until dismissed.

## Progression and unlocks

- **New player:** one counterparty and a fair offer inside the band.
- **Mid game:** multiple sessions and conflict declarations.
- **Later:** multi-day inference attempts and the probe ledger of held and not-held attempts.

## Failure and recovery

- "That offer is outside the accepted band. Offer between $X and $Y around a mark of $Z." -> the amount field shows the range.
- "No session data is available for that counterparty." -> the card says why: closed, conflicted or unknown.
- "You already have an open session with this counterparty. Continue it or close it first." -> the session opens.
- "The declared conflict must be resolved before this table will trade." -> the conflict card offers the resolution.
- Every rejection keeps the typed amount so the player can nudge it into the band.

## Workers and automation

Negotiation support - an advisor or broker - appears as a role on the session card. If a professional is engaged, their fee is shown and their input is labelled as advice, never as the counterparty's number.

## Accessibility and comfort

- The band and multiplier are text plus a bar, never color alone.
- Money carries currency; multipliers read "0.8×" with a plain-language gloss.
- The transcript is a readable log with speaker labels and timestamps.
- Reduced motion: response bubbles appear without bounce.
- "Reservation price" is explained as "the lowest price the other side would accept".
- The session card and composer fit 360 px without horizontal overflow - the band bar wraps its min/max labels beneath it - and the amount field, chip and buttons are 44 px targets.
- The composer is keyboard-complete (amount with steppers, Enter sends, Escape closes with a discard guard and returns focus to the session card), and the band is part of the amount field's accessible description.

## Player mental model and learnability

- **Prerequisites:** negotiation is offers and responses within a range.
- **Likely misconception:** enough quotes will reveal their number. The redaction legend and the counter history correct it.
- **First success:** a counter inside the band and an accepted deal.
- **Teaching order:** posture -> band -> offer -> counter -> conflict -> no inference.
- **Safe practice:** Practice mode with a scripted counterparty.

## Usability risks

- **The band is read as the reservation price** - prevention: it is labelled "accepted range around the engine mark", not "their minimum"; recovery: the counter shows the band moved.
- **A rejection is read as a bug** - prevention: the code names the band and the range; recovery: the composer prefills the nearest valid amount.
- **A conflict badge is ignored** - prevention: the session blocks trade until it is resolved; recovery: the conflict card carries the resolution.
- **The projection is assumed complete** - prevention: the redaction legend says hidden fields exist; recovery: the counterparty card explains what is public.
- **An unpublished value renders as a dash that reads as zero or as "unknown number"** - prevention: every redacted field shows "not shared", never 0 or an empty cell; recovery: the legend explains why.
- **A band rejection looks like a bug** - prevention: the code names the band with the range in dollars; recovery: the composer prefills the nearest valid amount and keeps the typed one.

## Emotional experience and pacing

- **Before:** curiosity with a hint of cunning.
- **During:** the pleasure of reading posture, then the frustration of a closed number.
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
- [ ] Counterparties and sessions are pickers with human labels; no tool name, session id or JSON appears on the session card or composer.
- [ ] The offer amount is unit-labelled in dollars, bounded by the displayed band, and defaults to the engine mark; an unavailable band is stated, not guessed.
- [ ] The composer shows the band and the offer's position in it before Send, and the response ends in a bubble with the band reason.
- [ ] The session card and composer render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the session card.
- [ ] A test names the behaviour: an out-of-band offer returns the stable code with the accepted range and no reservation value appears in any public view.

## Core dependencies (out of scope)

- Reservation pricing and band enforcement are engine authority; the UI shows the band and the mark.
- Session redaction is tool-layer behavior; the UI can only show what is projected.
- Counterparty standing and conflicts are reputation authority; the UI displays them.
- Offer validation is dispatcher behavior; the UI renders its code.
- If the engine does not publish the band, the composer shows "Range unavailable" rather than guessing.
