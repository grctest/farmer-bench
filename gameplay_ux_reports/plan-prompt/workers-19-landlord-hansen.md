# Landlord Hansen (named lessor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-19-landlord-hansen.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the named lessor id prices real leases and renewals through reputation, and the Land desk has a guided renewal wizard and a deadline list, but Hansen has no card, no standing panel, no renewals calendar, no lease-form comparison, no conservation acknowledgement, no rent ledger and no missed-notice or clawback surface.

## What the prompt asks for

- Give the named lessor a face in the UI: a named card, a standing band and a lease history.
- Make the lease-to-lessor link visible: this field, this lease, this landlord.
- Make standing move real terms and appear in the farm's value.
- Keep deadlines and conservation terms impossible to miss.
- Keep it professional: a working relationship, not a social life.
- Provide the Hansen card ("Hansen, named lessor", standing band, acres leased, active leases, next deadline).
- Provide a lease card with field, terms, rent, start and end dates, restrictions and a link to the lessor.
- Provide a standing panel (score, band, recent changes with reasons) and a renewals calendar with an "act by" date.
- Provide a rent ledger with due, paid and late.
- Provide the empty state "No leases with Hansen yet."
- Before commitment: rent, worst case, standing effect and the deadline.
- Warn "Renewal notice is due in 5 days" and "A conservation breach can trigger a clawback".
- After commitment: a signed lease, a rent obligation and a calendar entry; deadlines never silently pass.
- Support Compare (fixed, flex, share, grazing), Negotiate (a round is consumed), Renew, view Restrictions and Pay rent.
- Stage the teaching: the named lessor and a simple renewal, then the rounds view, then more forms after a good year, then conservation and multi-lease.
- Recover from a missed notice (Request new offer), a failed negotiation (old terms kept with a reason), a conservation breach (clawback with a payment plan) and short cash for rent (Sell grain, Borrow, Contact lessor).
- Keep reminders automatic and signatures manual; AI mode may propose terms, but the player confirms each round.
- Accessibility: deadlines as text plus countdown, a comparison table that stacks, standing as number plus band, consistent currency, no negotiation-meter motion under reduced motion, and focus trapped with destructive actions separated.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hansen card with standing, acres and next deadline | no | no | no | No Hansen component; the name appears only as a lease field or link and as a generic reputation row (`counterparty-plan.ts:163-199`) |
| Lease card linking field, lease and lessor | partial | partial | no | Lease files show id, acres, rent, term end and notice (`land-desk.tsx:444-488`); `landlordId` is a record link (`records.ts:128-147`) that no screen names |
| Standing panel with score, band and reasons | partial | no | no | `protocol.ts:937-942` forwards the reputation array; the detail shows a band and a reputation line without a gauge (`counterparty-panel.tsx:167-198`) |
| Renewals calendar with act-by dates | partial | partial | no | Lease obligations list deadlines as text (`land-desk.tsx:626-644`); the journal has a deadlines tab (`journal-panel.tsx:364-388`) |
| Compare lease forms side by side | no | no | no | The renewal wizard offers only term lengths (`lease-renewal-wizard.tsx:156-195`); engine settlement exists (`leases.ts:550`) |
| Negotiation with rounds | no | partial | no | `settle_negotiated_lease` (`leases.ts:550`), `reopen_negotiation` (`:700`), `request_rent_renegotiation` and `decide_rent_renegotiation` (`land-auctions.ts:683-820`) are raw tools |
| Renew with a rich preview | partial | partial | no | `lease-renewal-wizard.tsx:91-117` previews `leasePlan` lines and warnings; no worst case, standing or deadline |
| Conservation terms and clawback risk | partial | no | no | The engine carries `conservationRestriction` with `clawbackCents` (`lease-engine.ts:51-55`); it is an object field, so `fieldsOf` drops it (`records.ts:149-165`) |
| Rent ledger with due and paid status | partial | partial | no | `get_lease_status` returns installments, next rent and settlements (`leases.ts:1912-1974`); no lease ledger UI exists |
| Missed-notice consequence | no | no | no | The engine auto-renews with a 5% uplift (`lease-engine.ts:355-365`); no screen warns or records it |
| Standing visibly moves terms | partial | no | no | `leaseRenewalTerms` discounts rent by score and refuses below 15 (`lease-engine.ts:705-727`); the UI states no term effect |
| AI cockpit lease view | no | no | partial | `decision-trace.ts:3-83` has no leases domain, so lease calls group as Other; `AIScreen.tsx` streams logs |

## Gaps

- `src/farmbench/engine/scenario.ts:576` gives the starting lease `landlordId: NAMED_LANDLORD_ID`, and `:808` seeds `landlord-hansen` reputation, but `records.ts:17-30` skips the reputation block and `desks.community` (`protocol.ts:937-942`) carries only the observation's reputation array, so no screen presents Hansen's standing as a landlord.
- `src/_astro/src/components/game/neighbours-desk.tsx:282-284` renders `scalars(asRecord(community['reputation']))`; `reputation` is an array of `{counterpartyId, score, band}` (`observe.ts:2425-2429`), so the Reputation panel always says "No reputation reported" even when Hansen's score exists.
- `src/_astro/src/game/lease-plan.ts:121-190` builds lines from flat lease fields; `installments` is an array and `conservationRestriction` is an object, so both are invisible in records (`records.ts:149-165`) and neither the rent schedule nor the clawback can be shown from them.
- `src/_astro/src/components/game/lease-renewal-wizard.tsx:44-52` picks the first action matching /lease|renew|renegoti|sign|terminate|rent/, so the "Guided renewal" can open a negotiation, a termination or a lease creation form depending on catalog order; the wizard never names the lessor or the field.
- `src/_astro/src/components/game/land-desk.tsx:227-251` counts parcels, acres and obligations, but no card names Hansen as the lessor behind the leased acres; `land-plan.ts:140-158` reads an `owner` field that the parcel state does not carry.
- `src/farmbench/engine/lease-engine.ts:705-727` refuses renewal below standing 15 and discounts rent above 60, but nothing in the dashboard shows the score, the threshold or the resulting rent before the form.
- A missed notice auto-renews at `lease-engine.ts:355-365` with `MISSED_NOTICE_RENT_UPLIFT_PCT = 5`, yet no alert, card or journal entry reports the uplift or offers `request_rent_renegotiation` as recovery.
- `src/farmbench/engine/lease-engine.ts:1718-1805` posts a conservation clawback against the persisted restriction, but the restriction never reaches the client and no payment-plan surface exists.
- `src/_astro/src/game/language.ts:3-30` has no text for `UNKNOWN_LEASE`, `LEASE_TERMINATED`, `UNAUTHORIZED_BINDING` or `UNKNOWN_LANDLORD`, so the banner shows the generic code words (`outcome-banner.tsx:179-191`).

## Proposed UX

- **Hansen card (Land desk header or its own Landlord panel):** "Hansen · your lessor" with a barn glyph, "Standing 58 · Neutral", "40 ac leased · 1 active lease", "Next deadline: notice by day 185 (12 days)" and a line "Standing improves your renewal rent; below 15 he can refuse to renew." A footer distinguishes him from "Hansen Family Farm - neighbour" and "Hansen Family Farm - competitor".
- **Lease card:** field name, parcel, acres, structure (fixed, flex, share, grazing), rent per acre and total, start and end dates, notice and renewal days, the conservation restriction in plain words with the clawback in dollars, and a "Lessor: Hansen" link back to the card.
- **Standing panel:** "58/100 · Neutral", the rent multiplier it implies ("About 1% off the base renewal rent"), the renewal threshold, and a short list of recent changes with days and reasons (rent paid, clawback, negotiation).
- **Renewals calendar:** rows grouped This week / 30 days / Later with the act-by date, a countdown, the lease and the action; a missed row stays visible as "Window closed - auto-renewed at +5%".
- **Compare lease forms:** a table with headline rent, worst year, best year, cash due dates, who carries the downside, conservation duties and standing effect; identical units on every row, stacking into cards on narrow screens.
- **Negotiation room:** "Round 2 of 4", the current offer, Hansen's last move, the remaining rounds, the standing effect and the offer expiry; Counter, Accept and Withdraw, with Accept separated from Withdraw.
- **Signing preview:** annual rent, worst case, standing effect, first installment date and the next notice date, with Sign visually separated from Cancel.
- **Rent ledger:** due day, amount, paid or late, the late consequence and Pay; short cash offers Sell grain, Borrow and Contact lessor in place.
- **Clawback card:** the breached restriction, the amount, what was already paid and a payment plan.
- **Empty state:** "No leases with Hansen yet. Leases from the Land auction or a negotiation will appear here."
- **Primary flow:** "Hansen lease renews in 30 days" -> open the lease card -> compare forms -> negotiate a counter -> preview rent and standing -> sign -> the rent obligation and the next deadline appear on the calendar.

## Data and server needs

- Add a typed `leases` projection: leaseId, parcel and field ids, landlordId and name, structure, annual rent, per-acre rent, installments, start and end days, notice and renewal days, terminated flag, conservation restriction code and clawback cents, standing and next deadline; `get_lease_status` already returns most of it (`leases.ts:1912-1974`).
- Add a `landlord` projection: counterpartyId, display name, score, band, rent multiplier, renewal cutoff, acres leased, active leases and next deadline, from the reputation array (`observe.ts:2425-2429`) and `leaseRenewalTerms` (`lease-engine.ts:705-727`).
- Add a negotiation projection: session id, round, maxRounds, current offer, last move, concessions and expiry.
- Add a rent schedule and settlement list with due day, amount, paid or late and pending settlements.
- Surface a missed-notice event with the uplift amount and the enabling renegotiation tool.
- Emit lease notice, renewal and clawback deadlines as actionable alerts with a lease target.
- Map lease tools to a `leases` domain in `decision-trace.ts` so the AI cockpit groups them.

## Accessibility

- Deadlines are text plus a countdown, never only a colour or a shrinking bar.
- The lease comparison is a real table with row labels that stacks into cards on narrow screens.
- Standing is a number, a band word and a short effect sentence.
- Currency formatting is identical in the ledger, the card and the comparison.
- Reduced motion disables the negotiation meter animation; the round number stays.
- The signing dialog traps focus and keeps Sign separated from Cancel.

## Player mental model and learnability

- **Prerequisites:** the student has leased or rented a field and understands rent as a recurring cash obligation.
- **Likely misconception:** the landlord is automated and a missed renewal is harmless. The lease card must show the act-by date and what a missed window costs (auto-renewal at +5%).
- **First success:** open the Hansen lease card, compare two lease forms, and renew with rent and the next deadline visible.
- **Teaching order:** who Hansen is behind the field -> the lease terms -> renewing on time -> negotiating a counter -> conservation terms and clawbacks.
- **Safe practice:** lease-form comparison is read-only until signing, and a counter previews its standing and term effect before any round is consumed.

## Usability risks

- **Missing the renewal notice** - prevention: the renewals calendar shows the act-by date with a countdown and an alert; recovery: Request new offer explains the closed window and the late-offer cost.
- **Signing without seeing the conservation restriction** - prevention: Restrictions sits beside the terms with the clawback in dollars; recovery: a signed lease keeps the clause visible and offers a payment plan.
- **Treating a negotiation as a guaranteed win** - prevention: each round shows standing and rounds remaining; recovery: a failed negotiation keeps the old terms and explains why.
- **Confusing Hansen the lessor with Hansen Family Farm** - prevention: role suffixes, distinct glyphs and "your lessor" versus "neighbour"; recovery: each card states its role in one sentence.
- **Trust risk: standing is invisible but changes rent** - prevention: the standing panel shows the score, the multiplier and the threshold; recovery: the renewal preview shows the rent before and after.

## Emotional experience and pacing

- **Before:** respect and a little pressure - a real person holds this land.
- **During:** a business conversation, with standing and rounds visible.
- **After:** security when a renewal lands; a clear plan when rent is short.
- **Peak and ending:** signing a renewed lease at a fair rent is the peak; the calendar clearing for another year is the ending. Remove the feeling that Hansen is a faceless toll booth.

## Juice and feedback moments

- **Lease signed** (level 2): the signature line draws and the calendar entry appears; reduced motion: instant entry; sound: pen scratch, opt-in.
- **Negotiation round** (level 1): the terms table updates with the counter and the rounds left; reduced motion: same; sound: none.
- **Renewal countdown** (level 1): the deadline row moves from calm to urgent in words as well as colour; reduced motion: same; sound: one reminder ping, opt-in.
- **Conservation acknowledged** (level 1): the restriction chip turns from "unread" to "acknowledged" with a reminder date; reduced motion: same; sound: none.

## Open questions

- Does naming the lessor make students treat the lease more seriously, or just add flavour to the same form?
- How harsh should a missed renewal be - a lost field, a higher rent, or only a late fee?
- Are conservation terms understood before the first clawback, or does only the clawback teach it?
- Should the two Hansens share a family name on purpose, or should one be renamed to remove the ambiguity?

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

- Negotiation profiles, rent settlement, clawback and standing math are engine rules; the UX visualizes them.
- The named lessor catalog entry is catalog data; the UX reads it.
- No social or home-life relationship with the lessor is simulated.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/farmbench/engine/scenario.ts:576` gives the starting lease `landlordId: NAMED_LANDLORD_ID`, and `:808` seeds `landlord-hansen` reputation, but `records.ts:17-30` skips the reputation block and `desks.community` (`protocol.ts:937-942`) carries only the observation's reputation array, so no screen presents Hansen's standing as a landlord. - still open
  - `src/_astro/src/components/game/neighbours-desk.tsx:282-284` renders `scalars(asRecord(community['reputation']))`; `reputation` is an array of `{counterpartyId, score, band}` (`observe.ts:2425-2429`), so the Reputation panel always says "No reputation reported" even when Hansen's score exists. - still open
  - `src/_astro/src/game/lease-plan.ts:121-190` builds lines from flat lease fields; `installments` is an array and `conservationRestriction` is an object, so both are invisible in records (`records.ts:149-165`) and neither the rent schedule nor the clawback can be shown from them. - still open
  - `src/_astro/src/components/game/lease-renewal-wizard.tsx:44-52` picks the first action matching /lease|renew|renegoti|sign|terminate|rent/, so the "Guided renewal" can open a negotiation, a termination or a lease creation form depending on catalog order; the wizard never names the lessor or the field. - still open
  - `src/_astro/src/components/game/land-desk.tsx:227-251` counts parcels, acres and obligations, but no card names Hansen as the lessor behind the leased acres; `land-plan.ts:140-158` reads an `owner` field that the parcel state does not carry. - still open
  - `src/farmbench/engine/lease-engine.ts:705-727` refuses renewal below standing 15 and discounts rent above 60, but nothing in the dashboard shows the score, the threshold or the resulting rent before the form. - still open
  - A missed notice auto-renews at `lease-engine.ts:355-365` with `MISSED_NOTICE_RENT_UPLIFT_PCT = 5`, yet no alert, card or journal entry reports the uplift or offers `request_rent_renegotiation` as recovery. - still open
  - `src/farmbench/engine/lease-engine.ts:1718-1805` posts a conservation clawback against the persisted restriction, but the restriction never reaches the client and no payment-plan surface exists. - still open
  - `src/_astro/src/game/language.ts:3-30` has no text for `UNKNOWN_LEASE`, `LEASE_TERMINATED`, `UNAUTHORIZED_BINDING` or `UNKNOWN_LANDLORD`, so the banner shows the generic code words (`outcome-banner.tsx:179-191`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
