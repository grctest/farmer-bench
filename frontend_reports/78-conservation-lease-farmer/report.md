# The conservation-lease farmer

## Verdict

Playable with manual fallback - all four land-enterprise tools are in the session surface, but Guided Farm has none of them and there is no enrollment card, duty calendar or clawback preview, so the annual-income loop runs entirely through Manual forms and inbox text.

## Player loop

Survey fields and payment bands, enroll acres in a hunting lease or conservation easement, honour each duty before its due day, collect the annual payment, and terminate or let it expire - accepting a clawback if obligations break. Repeat at the year boundary.

## Required actions

- Orientation: `get_land_enterprise_status`, `get_observation`, `get_profit_levers`
- Enrollment: `enroll_land_enterprise` (`field_id`, `kind`, `acres`)
- Duties: `honour_land_enterprise_duty` (`enrollmentId`, `dutyCode`)
- Termination: `terminate_land_enterprise` (`enrollmentId`)
- Related reads: `get_upcoming_obligations`, `get_nav_breakdown`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Land-enterprise status | No | Yes | Automated | No card; status is inbox text and may return only counts |
| Enroll acres | No | Yes, field picker + kind + acres | Automated | No payment-band preview or eligibility check before commit |
| Honour duty | No | Yes, but enrollment id and duty code are typed | Automated | No duty calendar, no one-time acknowledgement state |
| Terminate / clawback | No | Yes, enrollment id typed | Automated | No clawback preview or confirmation |
| Field restriction | No | Indirect via field status | Automated | Field tiles do not show `enterpriseUse` |
| Annual payment / NAV | Header only | Tool reads | Automated | No payment or clawback ledger view |

## Critical gaps

- The Guided catalog (`action-catalog.ts`) contains no land-enterprise action; the persona has zero Guided coverage.
- `enrollmentId` and `dutyCode` are free-text inputs. `PlayScreen` only builds entity pickers for eight known id keys, so the player must copy enrollment ids out of inbox text and remember duty codes.
- `get_land_enterprise_status` output is not structured anywhere: it appears as prose in the inbox, and the UI cannot show active enrollments, payment bands, restrictions, duty dates or clawback previews at a glance.
- Field restriction is invisible: enrolled acres set `field.enterpriseUse`, but `FarmBoard` field tiles show only crop/stage/acres, so a player cannot see which acres are out of cropping.
- Duties and clawbacks are not in the Deadlines card unless the observation happens to project them; there is no dedicated obligation calendar.
- No confirmation step explains that terminating early can post a clawback, and there is no post-termination receipt.
- No seed input in either human session form; the AI cockpit cannot be directed at this land-income strategy.

## Recommended UX

- Add a Land enterprises card: active enrollments (field, kind, acres, annual payment, start/expiry), duties due with Honour buttons, and Terminate with a clawback preview.
- Add an Enroll wizard: field picker -> kind select with band ranges -> acres slider capped at field acres -> projected payment and restriction summary -> confirm.
- Show an `enterpriseUse` badge on field tiles and block crop actions on restricted fields with an explanation.
- Add enrollment/duty ids to the entity-picker map and duty deadlines to the Deadlines card.
- Render `get_land_enterprise_status` as structured rows instead of raw text.

## Priority

P1: enrollment card and enroll wizard. P2: duty calendar and clawback confirmation. P3: field restriction badge and NAV payment view.

## Acceptance script

1. Start a farm with a field; open Manual and run `get_land_enterprise_status`; confirm bands and active enrollments are readable.
2. Enroll 10 acres of that field as `hunting_lease`; confirm the payment posts and an enrollment id exists.
3. Enroll a conservation easement on another field; confirm the field is restricted from planting (attempt a plant and read the rejection).
4. Run status again; read the duty due day and honour it with the enrollment id and duty code.
5. Miss a duty on purpose; advance past the due day and confirm the clawback notice and cash effect.
6. Terminate an enrollment; confirm the field releases and the payment/clawback is not double-counted.
7. Repeat enrollment at the next year boundary. Record that none of this is reachable from Guided Farm.

## Core dependencies (out of scope)

- F1 remains open: `landEnterpriseNavBucket` is exposed only as `breakdown.landEnterpriseReceivable` and never added to `assembleNav.total`.
- F3/F4 remain Medium: enrollment id reuse and cash-capped clawback.
- Payment bands, restriction profiles and expiry sweep are engine rules.
