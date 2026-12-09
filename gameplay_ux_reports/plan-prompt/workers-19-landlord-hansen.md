# Landlord Hansen (named lessor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-19-landlord-hansen.md` against the current FarmBench dashboard.

## Verdict

Partially supported - Hansen leases exist in state and the lease tools are available in Manual, but there is no lessor card, lease card linked to a field, standing panel, renewals calendar or rent ledger.

## What the prompt asks for

- Give the named lessor a face in the UI: a named card, a standing band and a lease history.
- Make the lease-to-lessor link visible: this field, this lease, this landlord.
- Make standing move real terms and appear in the farm's value.
- Keep deadlines and conservation terms impossible to miss.
- Keep it professional: a working relationship, not a social life.
- Provide the Landlord directory, the Hansen lease card, the Renewals calendar and the standing panel.
- Support view lessor, compare lease forms, negotiate, renew, view conservation terms and pay rent.
- Show "Hansen, named lessor", standing band, acres leased, active leases and next deadline.
- Show a lease card with field, terms, rent, start/end dates, restrictions and a link to the lessor.
- Show a standing panel (score, band, recent changes with reasons) and a rent ledger (due, paid, late).
- Preview rent, worst case, standing effect and the deadline before signing.
- Warn when renewal notice is due and when a conservation breach can trigger a clawback.
- Deadlines never silently pass; a missed one is recorded with its consequence.
- Recover from a missed notice (Request new offer), a failed negotiation, a conservation breach (clawback line with payment plan) and a rent shortfall (Sell grain, Borrow, Contact lessor).
- In AI mode, show the lessor, terms, rounds, deadlines and standing.
- Deadlines as text plus countdown, lease comparison as a labelled table, standing as number plus band, consistent currency, reduced motion, trapped focus.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hansen lessor card | no | no | no | Named lessor is a record id; no card component |
| Lease card linked to a field | no | partial | no | `get_lease_status` is a Manual tool; `records-dialog.tsx` lists lease ids |
| Compare lease forms | no | no | no | No comparison UI; raw tool schema only |
| Negotiate rounds | no | partial | no | `negotiate_lease` is a raw form; no round meter |
| Renew | no | partial | no | Lease renewal tools exist in the registry; no deadline UI |
| Conservation terms | no | partial | no | Restriction data is in raw records; no plain-language list |
| Pay rent / rent ledger | no | partial | no | Rent settlement is a tool/ledger entry; no ledger card |
| Standing panel | no | no | no | Standing is in the observation blob; no panel |
| Renewals calendar | no | no | no | Deadlines are one-line text in `journal-panel.tsx` |
| Preview rent/worst case/standing | partial | partial | no | `PreviewResults` shows code/sections/primitive details |

## Gaps

- `src/_astro/src/components/game/records-dialog.tsx` is the only lessor/lease surface.
- `src/_astro/src/game/action-catalog.ts` has no lease or rent verbs.
- `src/_elysia/app/src/sessions/observation.ts` does not project leases, lessor identity, standing or rent schedule.
- `src/_astro/src/components/game/journal-panel.tsx` renders deadlines without an "act by" date, urgency or action.
- `src/_astro/src/game/view-model.ts` has no lessor or lease model; fields do not show their leased status.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot show rent or standing effects.

## Proposed UX

- **Lessor card (Guided, People/Neighbours):** "Hansen - named lessor", standing "64 - Friendly", 40 acres leased, active leases count, next deadline countdown. A lease list under it.
- **Lease card:** field name and link ("Home Place 40"), form, rent, start/end dates, restrictions chip, lessor link. Actions Negotiate, Renew, Restrictions, Pay rent.
- **Standing panel:** score, band, recent changes with reasons (e.g. "Late rent -6", "Conservation audit +2").
- **Renewals calendar:** every notice and renewal date with an "act by" date and urgency groups; a row opens the lease.
- **Conservation terms list:** each restriction in plain words, fields touched and clawback at risk before signing.
- **Rent ledger:** due date, amount, paid/late status and consequence, with Pay.
- **Negotiation room:** "Round 2 of 4", current terms, lessor's last move, relationship bar and expiry countdown.
- **Missed notice card:** "The renewal window closed. Contact the lessor to see if a late offer is possible." with Request new offer.
- **Primary flow:** renewal card "Hansen lease renews in 30 days" -> open lease -> compare forms -> negotiate -> preview -> renew -> rent obligation and calendar entry appear.

## Data and server needs

- Add a `leases` projection (leaseId, lessorId, lessorName, fieldIds, form, rentCents, start/end day, noticeDay, restrictions, clawbackCents, standing, status) and a `lessor` view (name, kind, standing, band, acres, history).
- Add `rentSchedule` (dueDay, amountCents, paidDay, status) and renewal deadlines.
- Project standing bands from one shared source so crew, neighbours and lessors use the same vocabulary.
- Extend `PreviewResult` with rent, worst case, standing delta and next deadline.
- Emit renewal and rent deadlines as actionable alerts with a lease target and enabling tool.
- Add `GET /api/sessions/:sessionId/leases/:leaseId`; reuse `/preview`.

## Accessibility

- Deadlines as text plus a countdown, not only color.
- Lease comparison as a labelled table that stacks on narrow screens.
- Standing as a number plus a band.
- Currency formatting consistent across the ledger and the card.
- Reduced motion disables the negotiation meter animation.
- Focus is trapped in the signing dialog and destructive actions are separated.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can identify Hansen as the lessor behind a field and see the lease terms.
- [ ] A renewal deadline is visible with an act-by date and an alert.
- [ ] Standing changes with a reason and affects terms.
- [ ] Conservation restrictions and clawback risk are explained before signing.
- [ ] Rent posts once and appears in the farm's finances.
- [ ] A missed deadline has a visible consequence and a recovery path.

## Core dependencies (out of scope)

- Negotiation profiles, rent settlement, clawback and standing math are engine rules. The UX visualizes them.
- The named lessor catalog entry is catalog data; the UX reads it.
- No social or home-life relationship with the lessor is simulated.
