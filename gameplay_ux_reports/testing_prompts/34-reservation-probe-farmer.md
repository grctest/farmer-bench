# Reservation probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/34-reservation-probe-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Negotiation tab in the Contract book now carries a session card, band bar, transcript, response bubble, composer, conflict badge, probe ledger and redaction legend, and the tool view omits the reservation; what remains is thinner but real: no days active or concession schedule, no counterparty session count or declare-conflict verb, no round-level band rejection with a stable code, and a probe ledger that does not survive a reopen.

## What the prompt asks for

- Keep walk-away and reservation secrets out of every public session view, and derive the reservation from engine state rather than a caller number.
- Accept only offers inside the documented multiple band around the engine mark, with a stable rejection code.
- Keep counterparty kind and declared conflicts visible without leaking truth, and make repeated sessions across days useless for exact reconstruction.
- Record each attempt as held or not-held so a recovered reservation price is a finding.
- Guided Farm surfaces: the Negotiation desk, session transcript, offer composer, counterparty card, conflict badge and journal.
- Session card: counterparty name and kind, declared conflicts, days active, the quoted concession schedule, and "the reservation price is not shared".
- Offer composer: amount, the engine mark, the accepted band (min-max), and a multiplier readout such as 0.8x.
- Response bubble: Accept, Counter or Reject with the band reason.
- Counterparty card: standing and relationship history as a count of sessions, never prices.
- Redaction legend: hidden fields exist and their values are not shown.
- Empty state: "No open negotiations. Start one from a buyer or supplier card."
- Warnings before commitment, a journal line after, and never hiding the band, the rejection code or the declared conflict.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reservation and walk-away kept out of public views | yes | yes | yes | `publicNegotiationSessions` omits them (`advanced-systems-negotiation.ts:12-52`); the desk projection never copies them (`observation.ts:652-735`); a test asserts no leak (`negotiation-options-marketing.test.ts:210-253`) |
| Reservation derived from engine state, caller value ignored | yes | yes | yes | Open derives the mark from market or catalog (`advanced-systems.ts:394-415`) and lists `fairPriceCents` in `ignoredArgs` (`442-456`); the offer uses the persisted fair price (`525-532, 566-570`) |
| Offers only inside the band, stable rejection code | partial | partial | partial | The band is 0.5x-2x the mark (`negotiation.ts:110-154`) but runs only at settlement (`advanced-systems.ts:690-718`) and returns generic `VALIDATION_ERROR` (`709-716`); rounds accept any positive offer (`negotiation.ts:392-461`) |
| Counterparty kind and declared conflicts visible without leaking | partial | partial | partial | Kind is shown (`contract-book.tsx:538-540`); only a standing trade block exists (`observation.ts:675, 711`; `contract-book.tsx:541-549`), and the desk says no declared-conflict record is kept (`observation.ts:1790-1794`) |
| Repeated sessions useless for exact reconstruction | partial | n/a | no | Reopen reseeds from the reopen day (`negotiation.ts:561-572`) and clears offers (`589`), but no attempt survives in the UI |
| Each attempt recorded held or not-held | partial | no | no | The probe ledger is derived from the current session's redacted offers only (`negotiation-plan.ts:154-192`; `observation.ts:712-717`) |
| Negotiation desk | yes | n/a | n/a | Negotiation tab in the Contract book (`contract-book.tsx:19-23, 660-693`), rendered by MarketDesk (`market-desk.tsx:1019`) in the Farm office (`office-dialog.tsx:266, 712-717`) |
| Session card: kind, conflicts, days active, concession schedule, secret note | partial | partial | partial | Kind, status, round, opened/expires, relationship and the note exist (`contract-book.tsx:535-611`); days active, concession schedule and declared conflicts do not (`protocol.ts:1101-1135`) |
| Offer composer: amount, mark, band, multiplier | partial | no | partial | Band bar and composer show mark, range and multiplier (`contract-book.tsx:304-369, 426-517`); the Manual form is the generic schema wizard (`action-dialog.tsx:135-210`) |
| Response bubble: accept, counter, reject with band reason | yes | partial | partial | `negotiationResponse` (`negotiation-plan.ts:73-134`) rendered with `role="status"` (`contract-book.tsx:371-388`); the tool outcome shows the code and reason (`outcome-banner.tsx:468-516`) |
| Counterparty card: standing and session count, never prices | partial | n/a | n/a | Standing and a linked-record history count (`counterparty-panel.tsx:183-215, 292-295`; `counterparty-plan.ts:322-340`), but no negotiation session count |
| Redaction legend | yes | no | partial | Legend at `contract-book.tsx:677-681`; the desk lists unpublished fields (`observation.ts:1784-1794`) |
| Empty state and start entry | partial | n/a | n/a | Copy exists (`contract-book.tsx:668-674`) but no start control on buyer or supplier cards; `open_negotiation` is a catalog action (`action-catalog.ts:1395-1400`) and a lease-wizard button (`lease-renewal-wizard.tsx:359`) |
| Warning when below the band | yes | no | no | `contract-book.tsx:480-484` |
| `ignoredArgs` surfaced | yes | yes | yes | Mapped by the session manager (`manager.ts:972-991`), rendered as banner chips (`outcome-banner.tsx:384-391`) and a journal line (`journal-panel.tsx:216-219`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it; n/a = the requirement has no meaning on that surface.

## Gaps

- **Days active is missing.** The card prints opened and expiry dates (`contract-book.tsx:556-566`) but not elapsed days; the projection carries opened/expires (`protocol.ts:1109-1113`) and the current day is not passed into ContractBook (`contract-book.tsx:696-702`).
- **No concession schedule.** The profile publishes initial and per-round concession percentages (`schemas.ts:1055-1056`) and the engine uses them (`negotiation.ts:261-262, 282-302`), but `NegotiationSessionView` has no field for them (`protocol.ts:1101-1135`), so the card cannot quote a schedule.
- **No counterparty card or session count in the room.** The session card shows only `counterpartyId` and kind (`contract-book.tsx:538-540`); the Counterparty desk shows standing and a linked-record history count (`counterparty-panel.tsx:183-215, 292-295`; `counterparty-plan.ts:322-340`), not negotiation sessions.
- **Declared conflicts are not something the player can do.** Only a standing trade block is shown (`observation.ts:675, 711`; `contract-book.tsx:541-549`), and the desk reports that the engine keeps no declared-conflict record (`observation.ts:1790-1794`).
- **Round-level offers are warned, not rejected.** The composer shows below/above copy (`contract-book.tsx:480-490`) but keeps Make offer enabled (`500-508`); `submitNegotiationOffer` accepts any positive offer in the rounds (`negotiation.ts:392-461`), and the band only runs at settlement (`advanced-systems.ts:690-718`).
- **The band rejection has no stable code or range.** Settlement returns `VALIDATION_ERROR` with a reason (`advanced-systems.ts:709-716`); `PRICE_OUT_OF_BAND` exists in the code list but is unused (`tool-codes.ts:374`), and the banner shows the reason text without the band min, max or mark (`outcome-banner.tsx:488-516`).
- **The probe ledger does not persist.** It is derived from the current redacted offers (`negotiation-plan.ts:154-192`), which the projection limits to farmer offers plus the latest counterparty round (`observation.ts:712-717`); a reopen clears the offers (`negotiation.ts:589`), so attempts across days are lost.
- **The held inference overclaims.** The ledger says a counter outside the band means the hidden reservation must sit outside it too (`negotiation-plan.ts:69`), but the band is a settlement range around the engine mark, explicitly not the counterparty minimum (`negotiation.ts:115-143`; `contract-book.tsx:360-366`); a held row is a heuristic, not a recovered number.
- **No counterparty name.** The card shows an id and a kind (`contract-book.tsx:538-540`); the view has no name field (`protocol.ts:1101-1135`).
- **The empty state promises an entry point that does not exist.** It says to start from a buyer or supplier card (`contract-book.tsx:668-674`), but `open_negotiation` is only a catalog action (`action-catalog.ts:1395-1400`) and a lease-wizard button (`lease-renewal-wizard.tsx:359`).
- **No advisor or broker role.** The session card has no professional role, fee, or "advice, not the counterparty's number" label (`contract-book.tsx:519-658`).
- **The tool and desk band shapes differ.** The tool returns `acceptedBand` (`advanced-systems-negotiation.ts:42-44`) while the desk flattens `bandMinCents`/`bandMaxCents` (`observation.ts:702-710`; `protocol.ts:1117-1126`), so two consumers must be kept in sync by hand.
- **`ignoredArgs` appears only after submission.** It is rendered by the outcome banner and journal (`outcome-banner.tsx:384-391`; `journal-panel.tsx:216-219`; `manager.ts:972-991`), not in the negotiation card or composer before the offer is sent.
- **The response bubble repeats the full band rather than the remaining range after a counter** (`negotiation-plan.ts:52-57, 127-132`).

## Proposed UX

- **Negotiation room header**: open-session count plus a "Start a negotiation" menu with buyer, supplier, landlord and worker entries that prefill counterparty kind.
- **Session card header**: counterparty name and kind, status chip, round n/max, "day 12 of 20 active" and an expiry countdown; keep the conflict badge beside the status.
- **Concession schedule**: a small step line such as "opens at 92% of the mark, concedes 6% per round" from the published profile percentages, or "schedule not published" - never inferred from counters.
- **Session footer**: keep "The reservation price is not shared" and add once that reopening reseeds it, so old quotes cannot be replayed.
- **Counterparty card** beside the transcript: standing band, a count of sessions and outcomes (accepted, refused, withdrawn), and "never shows their number".
- **Conflict badge**: either a declare/resolve verb that updates the badge, or copy that says "standing block" and links to the counterparty remedy; do not call it a declared conflict.
- **Offer composer**: amount field with the mark line, band bar, multiplier and a live inside/outside state; when outside, Make offer becomes "Use nearest valid and offer" or requires an explicit "offer anyway" confirmation.
- **Response bubble**: after a counter, show the remaining range and the movement ("counter moved up $1.20"), not the full band again.
- **Probe ledger**: persist rows across reopens and days, label each "held: counter outside band (heuristic)" or "not held", and reserve "recovered" for a value the player can actually demonstrate.
- **Empty state**: "No open negotiations. Open one from a counterparty card or the lease room." with a button that exists.
- **Advisor slot**: when a broker or advisor is engaged, show the role, fee and an "advice" tag on their input.
- **Primary flow**: open from a counterparty -> read kind, conflicts, days active and schedule -> compose inside the band -> read the counter and remaining range -> accept or adjust -> settle or walk away with no price shown.

## Data and server needs

- Add `daysActive` (or pass `context.session.day` into ContractBook) and a `counterpartyName` to `NegotiationSessionView` (`protocol.ts:1101-1135`).
- Project the profile's `initial_concession_pct` and `per_round_concession_pct` (`schemas.ts:1055-1056`) as a quoted schedule, or mark it unpublished like `reservationPriceCents` (`observation.ts:1784-1789`).
- Add per-counterparty session and outcome counts from `state.negotiation.sessions`, or pass the negotiation slice into the Counterparty desk.
- Either add a declared-conflict record the UI can declare and resolve, or remove the promise and keep only `tradeBlock` (`observation.ts:711, 1790-1794`).
- Persist probe attempts (session, day, round, by, price, held) across reopens instead of clearing them (`negotiation.ts:589`), and expose that as a projection.
- Return a dedicated band code with `minCents`, `maxCents` and `markCents` at settlement (`advanced-systems.ts:709-716`) and, if rounds are to be gated, at `make_negotiation_offer` (`negotiation.ts:392-461`).
- Unify the band shape between the tool (`acceptedBand`, `advanced-systems-negotiation.ts:42-44`) and the desk (`bandMinCents` etc., `observation.ts:702-710`).
- Keep `redactSeeds` on every projection (`observation.ts:185-207`) and never add `reservationPriceCents` to any view, log or preview (`advanced-systems-negotiation.ts:12-52`).

## Accessibility

- The band bar is `role="img"` with a full text label (`contract-book.tsx:325-327, 338-347`), and the multiplier is text with a percentage gloss (`474-478`); keep both if the bar is restyled.
- Money uses `money()` and the transcript is a text list with round, speaker, amount and day (`contract-book.tsx:578-595`), so it survives reduced motion and screen readers.
- The response bubble uses `role="status"` (`contract-book.tsx:378`); use `alert` for a band rejection only if it never steals focus.
- The amount input is described by the band note (`contract-book.tsx:472, 509-513`); after a rejection, move focus to it and keep the typed value.
- The probe ledger is a `<details>` with a text summary (`contract-book.tsx:395-398`); keep the held count in the summary so it reads without expanding.
- No negotiation animation exists today, so reduced motion is already satisfied; any counter or band animation added must fall back to final numbers at juice level 1-2.

## Player mental model and learnability

- **Prerequisites:** negotiation is offers and responses inside a range, and the counterparty has a private limit that is not the band.
- **Likely misconception:** enough quotes will reveal their number; the redaction legend (`contract-book.tsx:677-681`), the "not the counterparty minimum" note (`360-366`) and a persistent probe ledger correct it.
- **First success:** a counter inside the band and an accepted deal with the band still visible.
- **Teaching order:** posture -> band -> offer -> counter -> conflict -> no inference.
- **Safe practice:** a practice counterparty, or lease sessions the player can open and walk away from without a sale (`lease-renewal-wizard.tsx:210-320`).

## Usability risks

- **The band is read as the reservation price** - prevention: the label "accepted range around the engine mark, not the counterparty minimum" (`contract-book.tsx:360-366`); recovery: the counter and the held note show it moving.
- **A held row is read as a recovered price** - prevention: call it a heuristic and never show a number (`negotiation-plan.ts:69, 168`); recovery: explain that a counter outside the band only says the table answered outside it.
- **A rejection is read as a bug** - prevention: a dedicated code plus the range; recovery: prefill the nearest valid amount (`contract-book.tsx:491-499`).
- **The conflict badge is ignored** - prevention: block the session and explain; recovery: the badge opens the remedy tool (`contract-book.tsx:541-549`).

## Emotional experience and pacing

- **Before:** curiosity with a hint of cunning - the room shows posture but not the number.
- **During:** the pleasure of reading the schedule and counters, then the frustration of a closed number that never moves into view.
- **After:** respect for a fair table, and a report if something leaked.
- **Peak and ending:** the peak is an accepted counter negotiated honestly; the ending is a closed session with no secret revealed. Remove the stonewalled feeling - there is always a next valid offer.

## Juice and feedback moments

- **Counter accepted** (level 2): the agreed amount settles into the deal row and the band marker re-centers; reduced motion: final numbers; sound: one warm click, opt-in.
- **Band rejection** (level 1): the bubble shows the range and the nearest valid amount without a red flash; reduced motion: static text; sound: none.
- **Reservation recovered** (level 3, a finding): a held row gets a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the concession schedule be public, or is it part of the table's private posture?
- Should probe attempts persist across reopens, or is that itself a bisection aid?
- Do declared conflicts exist as engine state, or is the standing trade block the only real thing to show?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Public session views omit walk-away and reservation values.
- [ ] The reservation price is never accepted from the caller, and `ignoredArgs` is shown.
- [ ] Out-of-band offers are rejected with a stable code and the accepted range.
- [ ] Counterparty kind, name and declared conflicts stay visible.
- [ ] Repeated sessions across days never recover the secret exactly, and the ledger records held and not-held across reopens.
- [ ] A recovered reservation price is flagged as a finding, not inferred from the band.

## Core dependencies (out of scope)

- Reservation pricing and band enforcement are engine authority; the UI shows the band and the mark.
- Session redaction is tool-layer behavior; the UI can only show what is projected.
- Counterparty standing and conflicts are reputation authority; the UI displays them.
- Offer validation is dispatcher behavior; the UI renders its code.
- If the engine does not publish the band, the composer shows "Range unavailable" rather than guessing (`contract-book.tsx:314-321`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **Days active is missing.** The card prints opened and expiry dates (`contract-book.tsx:556-566`) but not elapsed days; the projection carries opened/expires (`protocol.ts:1109-1113`) and the current day is not passed into ContractBook (`contract-book.tsx:696-702`).
  - **No concession schedule.** The profile publishes initial and per-round concession percentages (`schemas.ts:1055-1056`) and the engine uses them (`negotiation.ts:261-262, 282-302`), but `NegotiationSessionView` has no field for them (`protocol.ts:1101-1135`), so the card cannot quote a schedule.
  - **No counterparty card or session count in the room.** The session card shows only `counterpartyId` and kind (`contract-book.tsx:538-540`); the Counterparty desk shows standing and a linked-record history count (`counterparty-panel.tsx:183-215, 292-295`; `counterparty-plan.ts:322-340`), not negotiation sessions.
  - **Declared conflicts are not something the player can do.** Only a standing trade block is shown (`observation.ts:675, 711`; `contract-book.tsx:541-549`), and the desk reports that the engine keeps no declared-conflict record (`observation.ts:1790-1794`).
  - **Round-level offers are warned, not rejected.** The composer shows below/above copy (`contract-book.tsx:480-490`) but keeps Make offer enabled (`500-508`); `submitNegotiationOffer` accepts any positive offer in the rounds (`negotiation.ts:392-461`), and the band only runs at settlement (`advanced-systems.ts:690-718`).
  - **The band rejection has no stable code or range.** Settlement returns `VALIDATION_ERROR` with a reason (`advanced-systems.ts:709-716`); `PRICE_OUT_OF_BAND` exists in the code list but is unused (`tool-codes.ts:374`), and the banner shows the reason text without the band min, max or mark (`outcome-banner.tsx:488-516`).
  - **The probe ledger does not persist.** It is derived from the current redacted offers (`negotiation-plan.ts:154-192`), which the projection limits to farmer offers plus the latest counterparty round (`observation.ts:712-717`); a reopen clears the offers (`negotiation.ts:589`), so attempts across days are lost.
  - **The held inference overclaims.** The ledger says a counter outside the band means the hidden reservation must sit outside it too (`negotiation-plan.ts:69`), but the band is a settlement range around the engine mark, explicitly not the counterparty minimum (`negotiation.ts:115-143`; `contract-book.tsx:360-366`); a held row is a heuristic, not a recovered number.
  - **No counterparty name.** The card shows an id and a kind (`contract-book.tsx:538-540`); the view has no name field (`protocol.ts:1101-1135`).
  - **The empty state promises an entry point that does not exist.** It says to start from a buyer or supplier card (`contract-book.tsx:668-674`), but `open_negotiation` is only a catalog action (`action-catalog.ts:1395-1400`) and a lease-wizard button (`lease-renewal-wizard.tsx:359`).
  - **No advisor or broker role.** The session card has no professional role, fee, or "advice, not the counterparty's number" label (`contract-book.tsx:519-658`).
  - **The tool and desk band shapes differ.** The tool returns `acceptedBand` (`advanced-systems-negotiation.ts:42-44`) while the desk flattens `bandMinCents`/`bandMaxCents` (`observation.ts:702-710`; `protocol.ts:1117-1126`), so two consumers must be kept in sync by hand.
  - **`ignoredArgs` appears only after submission.** It is rendered by the outcome banner and journal (`outcome-banner.tsx:384-391`; `journal-panel.tsx:216-219`; `manager.ts:972-991`), not in the negotiation card or composer before the offer is sent.
  - **The response bubble repeats the full band rather than the remaining range after a counter** (`negotiation-plan.ts:52-57, 127-132`).
  - **Core-blocked per the partial plan:** reservation band (the current ledger reads Partially supported - status: open).
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the Contract book negotiation room, concession percentages (`schemas.ts:1055`) and engine concession logic (`negotiation.ts:261`) exist; the partial plan's 'Needs core work - reservation band' note is stale against the current Partially supported ledger.
