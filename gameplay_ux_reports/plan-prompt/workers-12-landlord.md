# Landlord counterparty - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-12-landlord.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Land desk lists parcels, lease files with rent, term end, notice days and obligations, the Animals pasture sheet carries notice/renewal deadlines beside rent installments, conservation duty, notice day and clawback, and the lease renewal wizard embeds a working negotiation room shared with the Market contract book's band bar, probe ledger and offer composer; but there is no landlord card, no lease-form comparison, no renewals calendar with act-by urgency, no conservation acknowledgement or clawback response, and a pending rent renegotiation is still invisible to the player. The room's copy says the accepted band is not the counterparty's minimum and that the reservation price is not shared, which mitigates the old probe-ledger trust risk without removing it.

## What the prompt asks for

- Every lease form understandable: cash rent, flex, crop-share or grazing, and what each costs in a bad year.
- Negotiation as a bounded, readable game: rounds, concessions, relationship weight and an expiry date.
- No deadline sneaking up: notice dates, renewal windows and offer expiries on the calendar.
- Conservation restrictions and clawbacks visible before a breach.
- Standing shown as the thing that moves terms, not a hidden dial.
- A Landlord card, a Lease offers drawer, a Negotiation room, a Renewals calendar and conservation-term reminders.
- Manual negotiation and rent-renegotiation tools with forms for lease form, terms and counteroffers.
- An AI-cockpit negotiation job view with rounds, concessions, relationship weight, expiry and the settlement outcome.
- Before commitment: total rent, worst and best case for flex and share forms, standing effect and the exact next deadline.
- Warnings on expiring offers, shared downside and clawbacks; a missed deadline must produce a visible consequence, not a silent disappearance.
- Progressive unlocks: fixed cash first, the negotiation room after the first renewal, flex and crop-share after a good relationship, grazing with pasture, then conservation terms.
- Recovery for a lapsed offer, a failed negotiation, a conservation breach, an unpayable rent call and a standing drop.
- Accessibility: text rounds and deadlines, a real comparison table, word-plus-icon standing bands, one currency format, reduced motion, and focus-trapped dialogs with Sign separated from Cancel.
- The landlord stays an abstract counterparty, with a named lessor shown separately where the catalog provides one.
- No automation signs a lease; reminders are automatic, decisions are not; AI proposes a plan but the player confirms each round.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Landlord card: standing, leases, offers, next deadline | partial | partial | partial | Standing `counterparty-panel.tsx:186-215`; lease files `land-desk.tsx:456-491`; obligations `land-desk.tsx:635-651`; no combined card |
| Lease offers drawer and form cards | partial | partial | no | Structures accepted `leases.ts:137-144`; generic action form; no offer cards or comparison |
| Lease-form comparison (rent, risk, "good when") | no | no | no | Nothing in the dashboard compares fixed/flex/crop-share/grazing |
| Negotiation room: rounds, offer, relationship, expiry | yes | yes | partial | `lease-renewal-wizard.tsx:210-367`; band `contract-book.tsx:406-468`; probe ledger `contract-book.tsx:492-526`; hidden-fields note `contract-book.tsx:825-830` |
| Counteroffer preview (rent and standing effect) | partial | partial | no | Composer shows the mark multiplier and band warnings `contract-book.tsx:528-619`; no standing-effect preview |
| Renewals calendar with act-by dates | partial | partial | no | Land obligations `land-desk.tsx:635-651`; pasture notice/renewal rows `animals-desk.tsx:2745-2765`; Money calendar markers `finance-plan.ts:692-693, 744-805`; HUD pin `deadline-pin.ts:68-91` |
| Conservation terms, reminders, clawback response | partial | partial | no | Pasture sheet `animals-desk.tsx:2768-2790`; obligation strings `land-plan.ts:126-139`; no acknowledgement or response |
| Rent ledger (due, paid, late consequence) | partial | partial | no | Installments string `animals-desk.tsx:2727-2735`; calendar rent markers `finance-plan.ts:692-693, 744-805`; no ledger table |
| Missed deadline consequence visible | partial | partial | no | Close-deadline warnings `lease-plan.ts:266-281`; late flag `deadline-pin.ts:33-55`; expired renegotiation notices `financial-lifecycle.ts:343-380`; no lapsed-offer record |
| Signing preview and receipt | partial | partial | partial | Renewal preview `lease-renewal-wizard.tsx:144-169`; generic receipt `action-dialog.tsx:969-1134`; no lease settled lines |
| Pending rent renegotiation status | no | no | no | Tool `action-catalog.ts:1457-1466`; no projection of the pending request or its deadline |
| Accessibility of rounds, bands, dialogs | partial | partial | partial | Round as text `lease-renewal-wizard.tsx:227-240`; band `contract-book.tsx:406-468`; focus trap `action-dialog.tsx` |
| Empty state | partial | n/a | n/a | "No lease records on file." `lease-renewal-wizard.tsx:179` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard; n/a = the mode has no surface for it.

## Gaps

- The landlord story is split across four surfaces - standing in the Counterparty panel, leases on the Land desk, deadlines in the obligations list, rent markers in the Money calendar - with no landlord card tying them together (`counterparty-panel.tsx:186-215`; `land-desk.tsx:456-491, 635-651`; `finance-plan.ts:744-805`).
- Lease forms are a free `structure` select in the generic form (`leases.ts:137-144`); there is no card, no "good when" line and no worst/best case, so the cheapest rent still looks best.
- There is no renewals calendar. Notice and renewal rows exist only for pasture leases on the Animals desk (`animals-desk.tsx:2745-2765`), Land desk obligations are a flat list (`land-desk.tsx:635-651`), and Money calendar markers are buried in the Finance desk (`finance-plan.ts:744-805`).
- Conservation restrictions surface as raw `key: value` obligation strings (`land-plan.ts:126-139`) or pasture-sheet rows for duty, notice day and clawback (`animals-desk.tsx:2768-2790`): no plain-language list, no acknowledgement, no reminder schedule and no clawback notice with Pay/Review.
- A pending rent renegotiation (request, proposed rent, decision deadline) is never projected, so the player cannot see that the landlord owes an answer; the engine only posts an expiry notice (`financial-lifecycle.ts:343-380`).
- The negotiation room is step 0 of the Lease renewal wizard (`lease-renewal-wizard.tsx:210-367`) rather than a room opened from a lease; the same session renders again in the Market contract book (`contract-book.tsx:804-852`) with different affordances - the contract book shows an expiry date and relationship score (`:660-676`) while the wizard row shows only `expires day N` (`lease-renewal-wizard.tsx:249-252`).
- The band and probe ledger (`negotiation-plan.ts:13-28, 53-71`; `contract-book.tsx:406-526`) turn a counter outside the accepted band into a "held" inference about the hidden reservation price; the copy says the band is not the counterparty minimum and the reservation price is not shared (`contract-book.tsx:469-474, 725-727`), which mitigates but does not remove the trust risk.
- Rent is one installments string plus a calendar dot; there is no due/paid/late ledger with a consequence (`animals-desk.tsx:2727-2735`; `finance-plan.ts:744-805`).
- The signing preview lists lease fields but never total rent, worst case, standing effect and next notice date as one block above Sign (`lease-renewal-wizard.tsx:144-169`), and the receipt is the generic money-line receipt (`action-dialog.tsx:969-1134`).
- A missed deadline only warns while it is near (`lease-plan.ts:266-281`); for lease offers there is no lapsed record and no recovery card, and the late flag is a HUD pin rather than a lease row (`deadline-pin.ts:33-55`).
- **(new) The rent-renegotiation request has no status surface even though it is a catalog action with required inputs.** `Renegotiate rent` opens a form asking for `leaseId`, `managerId` and `proposedRentCents` (`action-catalog.ts:1457-1466`) and the per-lease verbs prefill only the lease id (`animals-desk.tsx:2810-2839`); after submission the request, the proposed rent and the decision deadline appear nowhere.
- **(new) The two negotiation surfaces read the same session differently.** The renewal wizard row omits the expiry date and relationship weight that the contract-book header prints (`lease-renewal-wizard.tsx:249-252` vs `contract-book.tsx:660-676`), so the same session reads differently in two places.

## Proposed UX

- **Landlord card** at the top of the Land desk: "Landlord" role label, standing band, leases held, open offers, and the next deadline ("Notice for Home Place in 9 days") with a primary `Review leases`.
- **Lease offers drawer:** one card per form - Fixed cash, Flex, Crop share, Grazing - each with rent, variability, who carries the downside, a one-line "good when", and a compare table whose flex/share columns are labelled estimates with a worst case.
- **Renewals calendar:** one ordered list/month strip of notice, renewal, offer expiry, rent due and conservation notice, each with an act-by date, an urgency word plus icon (never colour alone) and a link to the lease.
- **Negotiation room** as its own dialog from a lease: round meter "Round 3 of 5", the current offer, the landlord's last move, a concession indicator, a relationship bar, the expiry countdown, the accepted band, the transcript, a composer that previews rent and standing effect, and Settle/Withdraw/Reopen.
- **Conservation terms list:** each restriction in plain words with the fields it touches, the clawback at risk, an acknowledged state that starts reminders, and a clawback notice with `Pay` / `Review terms` / `Dispute`.
- **Rent ledger:** due date, amount, paid or receivable, late consequence, and links to `Sell grain` / `Borrow` when cash is short.
- **Signing preview block** directly above Sign: form, total rent, worst case, standing effect and next notice date; the receipt stays in the room with form, rent, start day, first due day and a link to the ledger.
- **Failure cards:** lapsed offer (`Reopen` / `Find other land`), failed negotiation (`New offer next cycle` / `Improve standing`), breach (`Pay` / `Review terms`), unpayable rent (`Sell grain` / `Borrow` / `Contact landlord`).
- **AI cockpit:** a lease job strip with round, concession, relationship, expiry and settlement outcome, quiet and evidence-first, while the player still confirms each round.

## Data and server needs

- Project lease-form quotes per structure with rent, variability, worst and best case, and the risk bearer, so the drawer has honest numbers.
- Project every lease's notice, renewal, offer expiry and rent due into `context.deadlines` (the `lease:<id>:notice|renewal` convention already exists in `animals-desk.tsx:2620-2628`).
- Project the pending rent renegotiation (id, current and proposed rent, status, decision due day) from `landAuctions.renegotiations` (written by `financial-lifecycle.ts:343-380`).
- Project conservation restrictions with an acknowledgement state and clawback notices with amount and due day (`animals-desk.tsx:2768-2790`).
- Project a rent schedule of due day, amountCents and status for the ledger.
- The negotiation session is already projected (`leaseNegotiations`, `lease-plan.ts:157-218`); add a landlord entry point and keep the hidden reservation price hidden.
- Keep absent values labelled "not reported", never zero, as `land-desk.tsx:74, 376-378` already does.

## Accessibility

- Rounds and deadlines are text plus a countdown, never only a shrinking bar.
- The lease comparison is a real table with row labels, stacking into cards on narrow screens.
- Standing bands pair colour with a word and an icon.
- Currency uses one format and one unit everywhere.
- Reduced motion disables the negotiation meter animation; the round number stays.
- Dialogs trap focus, Escape closes with a discard guard, focus returns to the offer card, and Sign is separated from Cancel.
- At 360 px the drawer and room stack with no horizontal overflow; counter, accept and sign keep 44 px targets.
- Axe reports no serious/critical violations in the room, and the round meter's accessible name reads "Round 3 of 5", matching what is visible.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be leased and that rent is a recurring cost.
- **Likely misconception:** the cheapest rent is the best lease. Flex and crop-share share the downside in a bad year, and a conservation breach can trigger a clawback larger than the saving.
- **First success:** compare lease forms for the first field and sign a fixed cash rent offer before its deadline.
- **Teaching order:** the offer drawer, the form comparison, the renewals calendar, then the negotiation room and conservation terms.
- **Safe practice:** the first lease is fixed cash rent on a small field with a full offer window before the deadline.

## Usability risks

- **Letting an offer expire** - prevention: the expiry countdown and the act-by date on the calendar; recovery: reopen if the landlord allows, or find other land.
- **Signing a share form without seeing the bad-year case** - prevention: the comparison shows worst and best case and labels them estimates; recovery: counter before accepting.
- **Missing a conservation restriction** - prevention: the list is shown before signing and reminders start after acknowledgement; recovery: `Review terms` and settle or dispute the clawback.
- **Misreading the rounds meter** - prevention: "Round 3 of 5" as text; recovery: the last move and concession indicator stay visible.
- **Reading flex or share rent as settled** - prevention: those figures stay labelled estimates with a worst case until rent posts; recovery: the ledger shows the posted amount.
- **The negotiation room trapping the player** - prevention: Escape closes with a discard guard and Accept/Sign are 44 px; recovery: focus returns to the offer card with the round count unchanged.
- **Treating the probe ledger as the landlord's true floor** - prevention: the copy says the reservation price is not shared and the band is an accepted range, not a minimum (`contract-book.tsx:469-474, 725-727`); recovery: the agreed price and the refusal reason are the only settled facts.

## Emotional experience and pacing

- **Before:** hope for more land.
- **During:** the pressure of a negotiation with a finite number of rounds.
- **After:** relief at a signed lease; tension until the rent ledger posts.
- **Peak and ending:** signing is the peak; the next renewal date is the ending. Remove the feeling that a deadline disappeared silently.

## Juice and feedback moments

- **Lease signed** (level 2 Guided Farm / 1 Manual / 0 AI cockpit): the lease card posts and the rent ledger gains its first due date; reduced motion: instant card; sound: none.
- **Negotiation round** (level 1): the round meter advances and the landlord's move appears; reduced motion: same; sound: none.
- **Clawback notice** (level 1): the notice states the amount and the restriction; reduced motion: same; sound: none.

## Open questions

- Are five negotiation rounds enough to feel like a negotiation and few enough to stay legible?
- Do students understand crop-share risk without an example year?
- Should the landlord's position band be more or less explicit than the accepted band and probe ledger now make it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare all lease forms and sign one without reading JSON.
- [ ] Rent, risk sharing and standing effects are previewed before signing.
- [ ] Every deadline is on the calendar with an act-by date and an alert.
- [ ] A missed deadline or a conservation breach produces a visible consequence and a recovery path.
- [ ] Negotiation shows rounds, concessions, relationship weight and expiry.
- [ ] Crop-share, flex, cash and grazing leases visibly settle differently.
- [ ] A rejected offer changes no cash, no NAV and no lease record.
- [ ] No raw tool name, JSON or landlord key appears on a lease surface; the counterparty is "Landlord" and the named lessor keeps his own card.
- [ ] Flex and share rent are labelled estimates with a worst case, and every round count and deadline is bounded text ("Round 3 of 5", "Act by Jun 3").
- [ ] The signing preview restates rent, risk sharing, standing effect and next notice date, and signing ends in an in-dialog receipt.
- [ ] The negotiation room closes on Escape with a discard guard and returns focus to the offer card.
- [ ] A submitted rent renegotiation shows its proposed rent, status and decision deadline somewhere the player can see.
- [ ] At 360 px the comparison table stacks without horizontal overflow, axe is clean of serious/critical violations, and a test fails if a deadline can pass without a visible consequence.

## Core dependencies (out of scope)

- Negotiation profile values, the concession schedule, relationship weight, reservation spread, expiry, rent settlement and clawback math are engine rules; the UX visualizes them.
- A named landlord identity for the generic landlord key is not in the catalog today; the named lessor is covered by its own prompt.
- No home-life or social relationship with the landlord is simulated.
