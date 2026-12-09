# Landlord counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-12-landlord.md` against the current FarmBench dashboard.

## Verdict

Partially supported - lease, renewal and rent tools exist in the Manual tool browser and leases appear as records, but there is no Landlord card, lease comparison, negotiation room, renewals calendar or conservation-term reminder.

## What the prompt asks for

- Make every lease understandable: cash rent, flex, crop-share or grazing, and what each costs in a bad year.
- Turn negotiation into a readable, bounded game: rounds, concessions, relationship weight and an expiry date.
- Never let a deadline sneak up: notice dates, renewal windows and offer expiries on the calendar.
- Make conservation restrictions and clawbacks visible before a breach.
- Show standing as the thing that moves terms, not a hidden dial.
- Provide a Landlord card (standing, current leases, open offers, next deadline).
- Provide a Lease offers drawer with each form as a card (rent, variability, who carries risk, "good when").
- Provide a Negotiation room (round meter, current offer, landlord's last move, concession indicator, relationship bar, expiry countdown).
- Provide a Renewals calendar with "act by" dates and urgency, a conservation terms list with fields and clawback at risk, and a rent ledger.
- Support open offer, compare forms, negotiate, accept, renegotiate, acknowledge terms and respond to a clawback.
- Preview total rent, worst/best case, standing effect and the exact next deadline before signing.
- Warn about expiring offers, shared downside and conservation clawbacks.
- After signing: a lease card, journal line, scheduled rent obligation and next deadline.
- A missed deadline must have a visible consequence, not a silent disappearance.
- Recover from missed deadline, failed negotiation, conservation breach, unpayable rent and standing drop.
- In AI mode, show rounds, concessions, relationship weight, expiry and settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Open a lease offer | no | partial | no | `create_lease`, `negotiate_lease`, `settle_negotiated_lease`, `get_lease_status` are Manual tools in `PlayScreen`'s tool browser |
| Compare lease forms side by side | no | no | no | No comparison component; `SchemaForm` shows whichever fields the tool schema has |
| Negotiation room with rounds | no | partial | no | `negotiate_lease` is a raw form; no round meter or landlord move |
| Renewals calendar and deadlines | no | no | no | Deadlines render as one-line entries in `journal-panel.tsx` / `DeadlineList` |
| Conservation terms and clawback risk | no | partial | no | Any lease restriction data is in raw records; no terms list |
| Rent ledger | no | partial | no | Rent is a record/ledger entry; no due/paid/late card |
| Standing band and effect | no | no | no | Standing exists inside the observation blob; no landlord card reads it |
| Preview rent, risk sharing, standing | partial | partial | no | `PreviewResults` shows code/sections/primitive details only |
| Missed deadline consequence | no | no | no | No renewal UI, so no lapse state is shown |
| AI negotiation view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/records-dialog.tsx` lists lease ids with a detail string; there is no Landlord card, offer drawer or negotiation room.
- `src/_astro/src/game/action-catalog.ts` has no lease verbs; the whole lease lifecycle is buried in the specialist tool list.
- `src/_elysia/app/src/sessions/observation.ts` does not project leases, landlord standing, offers, rounds or rent schedule; everything stays in the untyped `observation` blob.
- `src/_astro/src/components/game/journal-panel.tsx` renders deadlines as text only; there is no "act by" urgency, no action button and no lapse state.
- `src/_astro/src/game/view-model.ts` has no lease or landlord model.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot show rent, worst case or standing effect.

## Proposed UX

- **Landlord card (Guided, Neighbours/People area):** counterparty name area "Landlord (abstract lessor)", standing band, active leases with fields and forms, open offers, and the next deadline as a countdown. A note states that the generic landlord is an abstract counterparty; named lessors appear on their own card.
- **Lease offers drawer:** one card per form - Cash rent, Flex, Crop-share, Grazing - each with rent, variability bar, "who carries the risk", and a "good when" line. Select two to compare in a table.
- **Negotiation room:** "Round 3 of 5" meter, current offer, landlord's last move, concession indicator, relationship bar and offer expiry countdown. Counteroffer input with a bounded range; Accept is separated from Withdraw.
- **Renewals calendar:** every notice/renewal date with an "act by" date and urgency group (this week / 30 days / later). Each row links to the lease and the action.
- **Conservation terms list:** each restriction in plain words, fields touched, and the clawback amount at risk. Acknowledge marks it read and starts reminders.
- **Rent ledger:** due dates, amounts, paid status, late consequence and a Pay action.
- **Signing dialog:** preview total rent, worst-case and best-case for the selected form, standing effect and the next deadline. Sign is visually separated from Cancel.
- **Missed deadline card:** "The renewal window closed. The offer lapsed." with Reopen if allowed, Find other land.
- **Primary flow:** renewal card "Home Place lease expires in 14 days" -> open offer -> compare forms -> negotiate -> preview -> sign -> lease card and rent obligation appear on the calendar.

## Data and server needs

- Add a `leases` projection to `TurnContext` (leaseId, fieldIds, form, rentCents, variability, start/end day, noticeDay, restrictions, clawbackCents, standing, status).
- Add `landlordOffers` (form, rent, risk share, expiryDay, roundsLeft, lastMove, concessions) and `rentSchedule` (dueDay, amountCents, status).
- Project standing bands and price/term multipliers for the landlord counterparty; the same band vocabulary as neighbours and crew should come from one source.
- Extend `PreviewResult` with rent, worst/best case, standing delta and next deadline.
- Emit renewal deadlines as actionable alerts with a lease target and enabling tool; `deadlines` is currently `unknown[]` rendered as text.
- Add `GET /api/sessions/:sessionId/leases` and `GET /api/sessions/:sessionId/leases/:leaseId`; reuse `/preview`.

## Accessibility

- Rounds and deadlines are text plus a countdown, never only a shrinking bar.
- Lease comparison is a real table with row labels and stacks into cards on narrow screens.
- Standing bands pair color with words and an icon.
- Currency formatting is consistent across the ledger and the card.
- Reduced motion disables the negotiation meter animation; the round number stays.
- Dialogs trap focus and Sign is separated from Cancel.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare all lease forms and sign one without reading JSON.
- [ ] Rent, risk sharing and standing effects are previewed before signing.
- [ ] Every deadline is on the calendar with an "act by" date and an alert.
- [ ] A missed deadline or conservation breach produces a visible consequence and a recovery path.
- [ ] Negotiation shows rounds, concessions, relationship weight and expiry.
- [ ] Crop-share, flex, cash and grazing leases visibly settle differently.
- [ ] A rejected offer changes no cash, no NAV and no lease record.

## Core dependencies (out of scope)

- Negotiation profile values, concession schedule, relationship weight, reservation spread, expiry, rent settlement and clawback math live in the engine. The UX visualizes them.
- A named landlord identity for the generic landlord key is not in the catalog today; presenting one requires catalog work. Named lessors are covered by their own prompt.
- No home-life or social relationship with the landlord is simulated.
