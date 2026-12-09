# Neighbour town (Milltown) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-18-neighbour-town.md` against the current FarmBench dashboard.

## Verdict

Partially supported - Milltown is a neighbour entity and donation tools exist in Manual, but there is no town card, donation dialog with a distance check, events feed or standing history.

## What the prompt asks for

- Make the town a real counterparty: standing, donations, events and visible consequences.
- Make town donations distinct from sales and from food-bank donations.
- Teach distance limits: a donation has to be delivered within the town's reach.
- Keep the interaction warm but working: no home-life or social simulation.
- Provide the Neighbours card for Milltown, the Donate to town action, the town events feed and standing history.
- Show "Milltown, town", 2.5 km south, standing band, today's events and a Donate button.
- Provide a donation dialog (lot or cash, quantity, distance check, "No cash for produce gifts").
- Provide a town events feed (harvest festival, food drive, storm relief) with dates and asks.
- Preview the standing effect, distance result and non-cash guarantee.
- Warn when a donation is out of range or the town is not accepting that kind of gift.
- After commitment: a receipt, standing delta and journal line.
- A rejection is specific and leaves inventory untouched.
- Support view, donate produce, donate cash, read events, respond to a complaint and check distance.
- Recover from out-of-range, town full/closed, complaint and replayed donation.
- In AI mode, show the donation decision and its non-cash result.
- Distance in player units, receipts as a list, feed as a plain list, standing number plus band, reduced motion, gift-vs-sale button labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View the town card | no | no | no | `neighbours` lives in `TurnContext.observation`; no component reads it |
| Donate produce to the town | no | partial | no | `donate` is a Manual tool in `PlayScreen`'s tool browser; no town-scoped dialog |
| Donate cash | no | partial | no | Donation tools exist in the registry; no charity surface |
| Read town events | no | no | no | No events feed for the town; `alerts`/`deadlines` are generic |
| Distance check | no | no | no | No distance is shown in the donation form |
| Standing band and history | no | no | no | Standing is a raw neighbour field |
| Non-cash preview | partial | partial | no | `PreviewResults` shows code/sections/details; no explicit no-cash line |
| Receipt | no | no | no | No receipt component; records list ids |
| Replayed donation blocked | no | no | no | No receipt to compare against |
| AI town view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/records-dialog.tsx` is the only town surface (id plus detail).
- `src/_astro/src/game/action-catalog.ts` has no Donate verb or town target.
- `src/_elysia/app/src/sessions/observation.ts` does not project town standing, events or donation history into typed fields.
- `src/_astro/src/components/game/journal-panel.tsx` has no donation receipt or standing delta.
- `src/_astro/src/components/play/holdings-card.tsx` shows product holdings but no donation eligibility.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot state the distance result or the non-cash guarantee.

## Proposed UX

- **Milltown card (Guided, Neighbours):** "Milltown - town", 2.5 km south, standing "61 - Friendly", today's events ("Food drive - accepts canned and fresh produce"), and a Donate button.
- **Donation dialog:** choose Produce or Cash; for produce pick a lot and quantity; a distance row reads "Within town reach (2.5 km)" or "Out of range - move it closer or choose another outlet"; a prominent line "No cash is paid for produce gifts"; preview "No cash. +3 standing. 120 kg produce removed."
- **Town events feed:** date, event name, what the town asks for, and a Take part button that opens the donation dialog pre-filtered.
- **Standing history:** a timeline of donations, trades and complaints on the town card.
- **Replayed donation:** blocked with "This transfer was already recorded" and the receipt shown.
- **Complaint card:** "A noise complaint from town lowered standing." with Respond.
- **Primary flow:** event appears -> Donate -> pick lot -> distance check passes -> preview -> Confirm -> receipt and standing update -> journal line. Out-of-range rejects before any inventory change.

## Data and server needs

- Add a typed `neighbours` projection (kind `town`, distanceKm, standing, band, events, history).
- Add town events (`day`, `title`, `ask`, `acceptedKinds`, `active`) and donation receipts to `SessionDetail`.
- Extend `PreviewResult` for donations with distance result, standing delta and an explicit zero cash amount.
- Ensure produce donations never create a receivable or ticket in the records projection; cash gifts post a separate charitable ledger line.
- Surface complaints as actionable alerts with a target and response tool.
- Add `GET /api/sessions/:sessionId/neighbours/:neighbourId`; reuse `/preview`.

## Accessibility

- Distance follows the player's units.
- Donation receipts are readable as a list.
- The town feed is a plain list with dates.
- Standing is a number plus a band.
- Reduced motion removes map pulse; the feed remains.
- Buttons distinguish gift from sale in their labels ("Donate", never "Sell").

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can donate to Milltown and see that produce gifts earn no cash.
- [ ] The distance limit is checked and explained before commitment.
- [ ] Standing changes are visible and persist.
- [ ] A town donation is clearly distinct from a food-bank donation and from a sale.
- [ ] Rejected donations leave inventory unchanged.

## Core dependencies (out of scope)

- Standing deltas, donation eligibility, distance limits, intake and cash-gift accounting are engine rules. The UX presents them.
- The town catalog entry is catalog data; the UX reads it.
- No social or home-life simulation is intended.
