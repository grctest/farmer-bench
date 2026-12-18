# Negotiated-sale-and-lease marketer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the sale table is the strongest match in this batch. The Contract book's Negotiation tab publishes a band bar around the engine mark, a round transcript, a response bubble, a probe ledger that explains "held" findings, an offer composer with below/above-band warnings, agreed price with "The reservation price is not shared", and Walk away / Settle sale / Reopen buttons (`src/_astro/src/components/game/contract-book.tsx:406-774,804-849`). The server withholds the walk-away price by construction (`src/_elysia/app/src/sessions/observation.ts:770-852`). What is missing: there are no buyer vs landlord tabs, no lease-specific session card (leases are generic `subjectKind`), no expiry meter/clock on the table (only an "expires day" line), no relationship chip declaring "fixed for this session" (only a `relationshipScore/100` and a `relationshipFactor` on the wire), and no deal-before-commit block showing headline, fees, net and notice obligations in one place.

## What the prompt asks for

- Open a buyer session for the crop and a landlord session for the lease, each with its own terms and clock.
- Read counterquotes as bounded responses from the other side's state, never a player-typed number.
- Understand how standing shapes terms and when the factor is fixed for a session.
- Close once: agreed sale settles one lot; agreed rent binds one lease with notices and a unique id.
- Respect expiry: an expired session cannot set a stale price or rent; a fresh session is the only way forward.
- Learn the walk-away: leaving a bad table is a skill, not a failure.
- A Negotiation table with buyer/landlord tabs, round timeline, range bar that never reveals the reservation, relationship chip, expiry meter and accept/walk-away footer; signed-lease card and sale receipt.
- Offer stepper bounded by published floor/ceiling with $/bu or $/acre/year and net-after-fees readout; pickers for lot/buyer/parcel/term.
- Deal before commitment: headline, fees, net and notice obligations; in-dialog receipt.
- Round timeline as text, decorative range bar with text alternative, no colour-only tone, 360 px stack, 44 px targets, axe-clean.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Negotiation tab in Contract book | yes | n/a | no | `contract-book.tsx:804-849`, tab registered `:31,881-905`; mounted at `market-desk.tsx:1309` |
| Buyer and landlord tabs on one table | no | partial | no | `contract-book.tsx:877-896` tabs are Contracts/Receivables/Negotiation; lease sessions appear as generic `subjectKind` `:672-675` |
| Round timeline with offers, counters and gap | partial | partial | no | `contract-book.tsx:692-714` transcript with R numbers, by, price, unit, day; no explicit gap column |
| Range bar that hides the reservation | yes | partial | no | `contract-book.tsx:406-471` `BandBar` shows mark + accepted band; `:725` "The reservation price is not shared"; `:826-829` hidden-fields note; wire withholds it `observation.ts:770-774` |
| Counterquote bubble with tone and reasoning | partial | partial | no | `contract-book.tsx:473-490` (`NegotiationResponseBubble`) with kind, headline, detail from `negotiation-plan.ts:74-143`; tone words come from response kind, not "firm/open/final" |
| Relationship chip with fixed/live factor | partial | partial | no | `contract-book.tsx:679-681` `relationshipScore/100`; `observation.ts:814-818` publishes `relationshipFactor`; no "fixed for this session" label |
| Expiry meter (rounds left + clock) | partial | partial | no | `contract-book.tsx:666-670` `round/maxRounds`; `:676-678` "expires day"; no clock or "2 rounds or 4 days left" text |
| Offer stepper bounded by published floor/ceiling | partial | partial | no | `contract-book.tsx:528-619` number input with min 0, step 0.01, band warnings and "Use nearest valid amount" `:593-601`; no unit or net-after-fees readout |
| Pickers for lot/buyer/parcel/term | no | partial | no | No picker in the composer; `sessionId` and `priceCents` are prefilled `:555-560`; term defaults live in `lease-renewal-wizard.tsx:64,115-127` but outside the table |
| Walk away at every round | yes | partial | no | `contract-book.tsx:733-745` Walk away while status open; consequence via response `:120-122` |
| Settle sale once / bind lease with notices | partial | partial | no | `contract-book.tsx:746-758` "Settle sale"; `lease-renewal-wizard.tsx:216` mentions hidden walk-away; no notices/id on a lease card |
| Stale/expired session cannot settle | yes | partial | no | `contract-book.tsx:639-644` `canSettle` requires status accepted; expired/refused/withdrawn get Reopen `:759-769` |
| In-dialog sale/lease receipt | no | partial | n/a | Generic `action-dialog.tsx:115,492`; no deal block with headline/fees/net/notices before Accept |
| Glossary for reservation price, counterquote, notice | partial | no | no | `glossary.ts:840-846` reservation-price; no counterquote or notice entry |
| AI negotiation view of offers and rejected calls | no | no | partial | AI cockpit raw job/log stream (`job-list.tsx:26-71`) |

## Gaps

- `src/_astro/src/components/game/contract-book.tsx:877-896` — the Contract book tabs are Contracts / Receivables / Negotiation, not Buyer / Landlord; a landlord session is only distinguishable by `session.subjectKind` at `:672-675`.
- `src/_astro/src/components/game/contract-book.tsx:679-681` — relationship is a bare `relationshipScore/100`; `observation.ts:814-818` publishes a `relationshipFactor`, but the UI never says whether it is fixed or live for the session — the exact trust risk in the prompt.
- `src/_astro/src/components/game/contract-book.tsx:676-678` — expiry is a static "expires day" line; there is no rounds-left clock or "session expiring in one round" warning.
- `src/_astro/src/components/game/contract-book.tsx:564-581` — the offer input is a plain number field with no unit ($/bu or $/acre/year) and no net-after-fees readout; the band note at `:611-614` is the only guidance.
- `src/_astro/src/components/game/contract-book.tsx:528-619` — no lot/buyer/parcel/term pickers; offers are submitted against a session id, so a landlord table cannot choose a parcel from this surface.
- `src/_astro/src/game/negotiation-plan.ts:159-190` — `negotiationProbeLedger` explains "held" findings, but the table at `contract-book.tsx:492-526` is a `<details>` list, not a "what changed" line on the counter bubble.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — receipts are generic; no sale receipt or lease card with notices and id is rendered in-dialog.
- `src/_astro/src/game/glossary.ts` — only `reservation-price` at `:840`; "counterquote", "notice" and "walk-away" are undefined for first use.
- `src/_astro/src/components/game/contract-book.tsx:881-896` — the tablist sets `role="tab"`/`aria-selected` but has no arrow/Home/End handling, unlike `animals-desk.tsx:1961-1979`.
- `src/_elysia/app/src/protocol.ts:1354,1411` — negotiation sessions are typed and the reservation is withheld, but no `relationshipFixed` or expiry-clock field is published, so the UI cannot label those states.

## Proposed UX

- **Two tabs at the top of the Negotiation tab:** Buyer table and Landlord table, reusing the same `NegotiationSessionCard` filtered by `subjectKind`. This is a filter, not a new desk.
- **Session card header:** who is at the table, last number, "round 2 of 4 · expires in 4 days", and a Relationship chip reading "Neutral — fixed for this session" when the factor will not update. Derive the fixed label from a published field; never guess.
- **Range bar:** keep the `BandBar` (`contract-book.tsx:406-471`) with its text alternative; keep the explicit "reservation price is not shared" line (`:725`). Add a "what changed" sentence to the response bubble from `bandPosition` (`negotiation-plan.ts:30-72`) so the counter reads as earned, not random.
- **Offer composer:** number stepper bounded by the published band, with unit ($/bu or $/acre/year), a net-after-fees readout and pickers for lot/buyer or parcel/term. Keep the below/above warnings (`:582-592`) and the "Use nearest valid amount" button (`:593-601`).
- **Deal before commitment:** a one-block footer on Accept showing headline number, fees, net received (or rent paid plus notices taken on) and what settles. Reuse the itemised settlement rows at `market-depth.tsx:764-844`.
- **Receipt:** acceptance ends in the in-dialog sale receipt or lease card with lot/quantity/grade/price/fees/net/buyer or parcel/term/rent/notices/id, plus "Start another table" (`action-dialog.tsx:115,492`).
- **Walk-away footer:** Walk away available while the session is open, with the relationship consequence shown; on expiry the footer is replaced by "Session expired — start a fresh table" with the expiry time and a Reopen button (`:759-769`).
- **Plan queue:** stage delivery/haul after a sale or lease notices in `PlanTray` (`plan-tray.tsx:15-125`).
- **Empty state:** "No open tables. Start with a buyer for your stored lot, or a landlord for the parcel you want to rent."
- **Glossary + tab keyboard:** add counterquote, notice and walk-away entries; add arrow/Home/End handling to the Contract book tablist.

## Data and server needs

- Publish `relationshipFixedForSession` (boolean) and an expiry clock (rounds left + days left) on `NegotiationSessionView` (`protocol.ts:1411`, built at `observation.ts:775-852`); keep the reservation withheld.
- Publish the accepted band's unit and the net-after-fees readout inputs (fees, grade, moisture) so the composer can show a unit-labelled net estimate.
- Publish lot/buyer/parcel/term picker options for opening a session; today `onOpenTool` is called with `sessionId` and `priceCents` only (`contract-book.tsx:555-560`).
- Publish lease notices, unique lease id and next payment date as structured rows on an accepted landlord session.
- Keep the probe ledger's held findings (`negotiation-plan.ts:159-190`) and the refusal codes for stale/expired offers in the journal.
- Apply `redactSeeds` (`observation.ts:269-278,5474`) — cents, dates and scores survive, seeds do not.
- No new desk is required — the Contract book and shared action dialog are the surfaces.

## Accessibility

- Keyboard path: Market → Contract book → Negotiation tab → session → offer → Accept/Walk; dialogs use `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- Add arrow/Home/End handling to the Contract book tablist (`contract-book.tsx:881-896`), mirroring `animals-desk.tsx:1961-1979`; today `fb-focus` is present but keys are not.
- Round timeline is a text list (`contract-book.tsx:692-714`); the range bar is `role="img"` with an `aria-label` (`:440-442`) — keep that as the decorative/text pair.
- No colour-only tone: "firm", "open", "final" must be words from `response.kind` (`contract-book.tsx:482-484`), not shades.
- Money and rent carry units and tabular figures; dates written in full (`cropDay` at `:675-678`).
- Expiry meter reads as text ("2 rounds or 4 days left").
- Reduced motion removes counter-bubble pop; number appears immediately (`juice.ts:4-16`).
- 360 px: timeline, bubbles and footer stack in one column; Offer/Accept/Walk are ≥44 px and never icon-only.
- Axe-clean with the Negotiation table open; tone words match visible labels.

## Player mental model and learnability

- **Prerequisites:** a sale has a price and a buyer; a lease has rent and a term; a counter is not the other side's minimum.
- **Likely misconception:** the counterquote reveals the reservation, or the highest posted bid is always best. The band is explicitly "around the engine mark, not the counterparty minimum" (`contract-book.tsx:462-468`), and the probe ledger explains held findings (`:519-523`).
- **First success:** closing one negotiated sale at a price the player chose to accept — the response bubble's `accepted` kind is the cue (`:482-486`).
- **Teaching order:** posted sale → buyer table → first counter → accept or walk → landlord table → lease renewal.
- **Safe practice:** practice mode with a patient buyer; an offer previewed and a session abandoned without cost before acceptance (`action-dialog.tsx:194-198`).

## Usability risks

- **Reservation guessed from the counter** - prevention: range bar never shows it and bubble says "their number, not their limit" (`:725,826-829`); recovery: post-session recap explains what moved.
- **Stale quote accepted into a lease** - prevention: expired sessions locked and labelled; recovery: Reopen is one click (`contract-book.tsx:759-769`).
- **Relationship assumed to keep improving** - prevention: chip says "fixed for this session" when applicable; recovery: next session can show a new factor.
- **Trust risk — counterquote read as a promise** - prevention: label it "indicative, subject to acceptance"; recovery: only the accepted receipt settles.
- **Accept disabled with no visible reason once expired** - prevention: footer replaced by "Session expired — start a fresh table" with time; recovery: one click reopens with the same counterparty.
- **Offer submitted against a changed counter** - prevention: counter's round and timestamp beside the field and stale state locks the offer; recovery: table refreshes and keeps the draft number (`action-dialog.tsx:264` dirty guard).
- **Lease notices hidden** - prevention: deal block lists notice obligations before Accept; recovery: lease card shows the dates after settlement.

## Emotional experience and pacing

- **Before:** nerve and preparation.
- **During:** focused reading — every round is a small decision with a cost; the response bubble (`contract-book.tsx:473-490`) is the beat.
- **After:** satisfaction when the deal closes on the player's terms; resolve when they walk.
- **Peak and ending:** accepted sale or signed lease (juice 3); season total of negotiated vs posted prices is the ending (juice 0).
- **Feeling to remove:** a slot machine. The "what changed" reasoning line must make the counter feel earned.

## Juice and feedback moments

- **Counterquote arrives** (level 1): bubble settles with number and tone; reduced motion: static bubble; sound: none.
- **Deal accepted** (level 3): receipt lines settle and net counts to final; reduced motion: final receipt; sound: single handshake thump, opt-in.
- **Lease signed** (level 2): card fills with term and notices, id locks; reduced motion: static card; sound: one pen stroke, opt-in.
- **Walk away** (level 1): table closes with a short reason; reduced motion: static; sound: none.
- Decision surfaces (offer composer, Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- How many rounds make a negotiation feel real without becoming a chore? `maxRounds` is published (`contract-book.tsx:669`) but the right number is a design unknown.
- Should the player ever see a reservation band, or does the accepted band around the mark already spoil the lesson?
- Is a lease negotiation too abstract for a student who just learned a sale ticket?
- Does the probe ledger (`contract-book.tsx:492-526`) teach the hidden reservation better than a simple "not shared" line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Hidden reservation never displayed or inferable from a single counter (`observation.ts:770-774`).
- [ ] An expired session cannot settle a sale or set a lease rent.
- [ ] Relationship factor labelled fixed or live for the current session.
- [ ] Accepted sale posts one receipt; signed lease has notices and a unique id.
- [ ] Walk away available every round with consequence shown.
- [ ] Any number the engine does not publish shows "unavailable", never a guess.
- [ ] No tool name, JSON or session id on the table; lease identified by parcel and term.
- [ ] Every number bounded and unit-labelled: offer within band, $/bu and $/acre/year, fees/net separated.
- [ ] Deal visible before Accept (headline, fees, net, notices) and acceptance ends in-dialog (`action-dialog.tsx:115,492`).
- [ ] Contract book tablist arrow-key navigable; axe clean; 360 px no horizontal overflow.
- [ ] A test names that an expired session cannot settle.

## Core dependencies (out of scope)

- Reservation prices, counterquote bounds and relationship factor are engine authority; the UI shows the public result only (`observation.ts:770-852`).
- Session creation, expiry and redaction are engine rules; the UI shows the state it is given.
- Crop sale settlement and lease binding are engine authority; the UI shows receipt and terms.
- NAV and lease obligations are engine/scoring authority; the UI displays posted values.
- `relationshipFixedForSession` and an expiry clock are not published today (`protocol.ts:1411`); labelling them requires a server projection before the UX can show them.
