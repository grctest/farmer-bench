# Landlord counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-12-landlord.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk now renders parcel, lease, easement and auction tables with a guided renewal wizard and a deadline list, but there is no landlord card with standing, no lease-form comparison, no negotiation room, no renewals calendar with "act by" urgency, no conservation-term acknowledgement, no rent ledger and no missed-deadline consequence.

## What the prompt asks for

- Make every lease understandable: cash rent, flex, crop-share or grazing, and what each costs in a bad year.
- Turn negotiation into a readable, bounded game: rounds, concessions, relationship weight and an expiry date.
- Never let a deadline sneak up: notice dates, renewal windows and offer expiries on the calendar.
- Make conservation restrictions and clawbacks visible before a breach.
- Show standing as the thing that moves terms, not a hidden dial.
- Provide a Landlord card with standing, current leases, open offers and the next deadline.
- Provide a Lease offers drawer with each form as a card (rent, variability, who carries risk, "good when").
- Provide a Negotiation room with a round meter, current offer, the landlord's last move, a concession indicator, a relationship bar and an expiry countdown.
- Provide a Renewals calendar with "act by" dates and urgency, a conservation terms list with fields and clawback at risk, and a rent ledger.
- Support opening an offer, comparing forms, negotiating, accepting, renegotiating, acknowledging terms and responding to a clawback.
- Preview total rent, worst and best case, standing effect and the exact next deadline before signing.
- Warn about expiring offers, shared downside and conservation clawbacks.
- After signing: a lease card, a journal line, a scheduled rent obligation and the next deadline.
- A missed deadline must have a visible consequence, not a silent disappearance.
- Recover from a missed deadline, failed negotiation, conservation breach, unpayable rent and a standing drop.
- In AI mode, show rounds, concessions, relationship weight, expiry and the settlement outcome.
- Keep rounds and deadlines as text plus countdown, comparison as a real table, standing as band plus word plus icon, consistent currency, reduced motion and focus-trapped dialogs with Sign separated from Cancel.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Landlord card with standing and next deadline | partial | no | no | No landlord card; a landlord record may appear in the Neighbours counterparty panel (`counterparty-panel.tsx:124-297`), and `land-desk.tsx:227-251` shows parcel and obligation counts |
| Lease offers drawer with forms | no | no | no | No offer records are projected; `lease-renewal-wizard.tsx:44-52` picks only existing leases and a matching action |
| Compare lease forms side by side | no | no | no | No comparison component; `create_lease` is a raw form (`leases.ts:398-548`) |
| Negotiation room with rounds and concessions | no | partial | no | `settle_negotiated_lease` (`leases.ts:550-699`) and `reopen_negotiation` (`:700`) exist, but negotiation sessions are not projected to the client |
| Renewals calendar with act-by dates | partial | partial | no | `land-desk.tsx:626-644` lists deadlines; `journal-panel.tsx:364-388` shows kind, days and amount as text with no action |
| Conservation terms and clawback risk | partial | partial | no | Easements table (`land-desk.tsx:490-561`); obligations are raw `key: value` chips (`land-plan.ts:124-137`) |
| Rent ledger with due and paid status | no | partial | no | `get_lease_status` returns installments, notice status and settlements (`leases.ts:1912-1974`); no ledger UI |
| Preview rent, risk sharing and standing | partial | partial | no | `lease-renewal-wizard.tsx:91-117` previews plan lines and warnings; no worst/best case or standing |
| Signed lease card and rent obligation | partial | partial | no | Lease files (`land-desk.tsx:444-488`) and finance calendar markers (`finance-desk.tsx:1076-1082`); no signing receipt |
| Missed deadline consequence | no | no | no | No lapse state is computed or shown anywhere |
| Standing band and its effect on terms | partial | partial | no | `counterparty-plan.ts:337-350` derives a band for a generic row; the Land desk never states a term effect |
| AI negotiation view | no | no | partial | `AIScreen.tsx:343-353` and `:806-899` stream logs, not rounds or concessions |

## Gaps

- `src/_astro/src/components/game/lease-renewal-wizard.tsx:44-72` selects a lease and a term length, then opens whichever generic action matches; there is no offer, no form comparison and no counteroffer.
- `src/_astro/src/components/game/land-desk.tsx:626-644` renders deadlines as a title line; `journal-panel.tsx:364-388` does the same, so no screen carries an "act by" date, urgency group or action link.
- `src/_astro/src/game/lease-plan.ts:121-190` reads flat lease fields into lines and warnings; it has no concept of an offer, a round, a concession, a relationship weight or an expiry.
- Negotiation sessions exist in state and are settled by `settle_negotiated_lease` (`leases.ts:550-699`) and reopened by `reopen_negotiation` (`:700`), but `protocol.ts` has no negotiation view and `observation.ts` does not project sessions.
- `src/_astro/src/game/land-plan.ts:124-137` turns obligations into `"key: value"` strings; a conservation restriction never says what it forbids in plain words or how much clawback is at risk.
- `get_lease_status` (`leases.ts:1912-1974`) already publishes structure, annual rent, installments, notice and renewal days, the next rent due date and pending settlements; the Land desk shows only acres, rent, term end and notice as chips (`land-desk.tsx:444-488`).
- Landlord standing exists only as a generic counterparty field; `land-desk.tsx` has no standing band, effect sentence or history.
- `src/_astro/src/game/action-catalog.ts` has no lease verbs; `create_lease`, `give_lease_notice`, `terminate_lease`, `settle_crop_share` and the negotiation tools are all specialist forms.
- `src/_astro/src/components/game/finance-desk.tsx:1076-1082` marks capital calls and rent on a calendar strip, but the marker carries no amount, consequence or action.

## Proposed UX

- **Landlord card (Guided, Land desk header):** "Landlord (abstract lessor)" with standing "58 - Neutral", the effect sentence ("Neutral: standard terms"), active leases, open offers and the next deadline as a countdown. A note says named lessors appear on their own card.
- **Lease offers drawer:** one card per form - Cash rent, Flex, Crop-share, Grazing - each with rent, a variability strip, who carries the downside, and a "good when" line. Select two to compare.
- **Comparison table:** rows for headline rent, worst year, best year, cash due date, risk share, conservation restrictions and standing effect; identical units on every row.
- **Negotiation room:** "Round 3 of 5", the current offer, the landlord's last move, a concession indicator, a relationship bar and an expiry countdown. Counteroffer inside the published range; Accept is separated from Withdraw.
- **Renewals calendar:** every notice and renewal date grouped This week / 30 days / Later, with an "act by" date and a link to the lease and action.
- **Conservation terms list:** each restriction in plain words, the fields it touches, the clawback at risk and an Acknowledge that starts reminders.
- **Rent ledger:** due dates, amounts, paid or late status, the late consequence and a Pay action.
- **Signing preview:** total rent, worst and best case, standing effect and the next deadline, with Sign visually separated from Cancel.
- **Missed deadline card:** "The renewal window closed. The offer lapsed." with Reopen if the landlord allows, or Find other land.
- **Primary flow:** "Home Place lease expires in 14 days" -> open the offer -> compare forms -> negotiate -> preview -> sign -> the lease card and rent obligation appear on the calendar.

## Data and server needs

- Add a typed `leases` projection: leaseId, parcel or field ids, form (fixed, flex, cropShare, grazing), annual rent, variability, start and end day, notice day, restrictions, clawback cents, standing, status, installments and pending settlements.
- Add `landlordOffers` and `negotiation` projections: form, rent, risk share, expiry day, round, maxRounds, current offer, last move, concessions and relationship weight.
- Add a `rentSchedule` projection with due day, amount, paid status and late consequence.
- Project standing, band and term multiplier for the landlord counterparty from the same band vocabulary used by crew and neighbours.
- Extend `PreviewResult` for lease tools with rent, worst and best case, standing delta and the next deadline.
- Emit renewal, notice and call deadlines as actionable alerts with a lease target and enabling tool; `context.deadlines` is `unknown[]` rendered as text.
- Reuse `/preview`; a read-only `GET /api/sessions/:sessionId/leases` would let the Land desk refresh the ledger and offers without a tool round.

## Accessibility

- Rounds and deadlines are text plus a countdown, never only a shrinking bar.
- The comparison is a real table with row labels and stacks into cards on narrow screens.
- Standing bands pair colour with a word and an icon.
- Currency formatting is identical in the ledger, the card and the offer drawer.
- Reduced motion disables the negotiation meter animation; the round number stays.
- Dialogs trap focus and the destructive Sign action is separated from Cancel.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be leased and rent is a recurring cost. The negotiation room assumes they have read one offer.
- **Likely misconception:** the cheapest rent is the best lease. Flex and crop-share share the downside in a bad year, and a conservation breach can trigger a clawback larger than the saving - the worst/best-case comparison is the correction, shown before Sign.
- **First success:** compare forms for the first field and sign a fixed cash rent offer before its deadline.
- **Teaching order:** offer drawer -> form comparison -> renewals calendar -> negotiation room -> conservation terms. Riskier forms appear only after a good first relationship.
- **Safe practice:** the first lease is fixed cash rent on a small field with a full offer window; a rejected offer changes no cash, NAV or lease record.

## Usability risks

- **Letting an offer expire** - prevention: the expiry countdown on the card and the "act by" date on the calendar; recovery: reopen if allowed, or find other land.
- **Signing a share form without seeing the bad year** - prevention: the comparison shows worst and best case side by side; recovery: counter in the negotiation room before accepting.
- **Missing a conservation restriction** - prevention: restrictions appear before signing and reminders start after acknowledgement; recovery: `Review terms` and settle or dispute a clawback.
- **Trust risk: reading the round meter as unlimited** - prevention: "Round 3 of 5" as text with the landlord's last move and concession always visible; recovery: the expiry and remaining rounds stay on screen until a decision.
- **Mistaking the abstract landlord for a named person** - prevention: the card says "Landlord (abstract lessor)"; recovery: it links to the named lessor when the catalog provides one.

## Emotional experience and pacing

- **Before:** hope for more land, with some anxiety about rent.
- **During:** the productive pressure of a bounded negotiation - finite rounds, an expiry and a relationship that moves terms.
- **After:** relief at a signed lease, then steady attention until rent posts.
- **Peak and ending:** signing is the peak; the next renewal date on the calendar is the ending. Remove the feeling that a deadline disappeared silently.

## Juice and feedback moments

- **Lease signed** (level 2): the lease card posts and the rent ledger gains its first due date; reduced motion: instant card; sound: none.
- **Negotiation round** (level 1): the round meter advances and the landlord's move appears as a line; reduced motion: same; sound: none.
- **Clawback notice** (level 1): the notice states the amount and the restriction that caused it; reduced motion: same; sound: none.
- **Deadline enters the week** (level 2): the renewal row moves into the "this week" group with an act-by date; reduced motion: same grouping, no pulse; sound: none.

## Open questions

- Are five negotiation rounds enough to feel like a negotiation and few enough to stay legible?
- Do students understand crop-share risk without an example year on the card?
- Should the landlord's position band be more or less explicit than it is now?
- Does an "act by" calendar prevent lapses, or is a blocking interrupt still needed?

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

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/lease-renewal-wizard.tsx:44-72` selects a lease and a term length, then opens whichever generic action matches; there is no offer, no form comparison and no counteroffer. - still open
  - `src/_astro/src/components/game/land-desk.tsx:626-644` renders deadlines as a title line; `journal-panel.tsx:364-388` does the same, so no screen carries an "act by" date, urgency group or action link. - still open
  - `src/_astro/src/game/lease-plan.ts:121-190` reads flat lease fields into lines and warnings; it has no concept of an offer, a round, a concession, a relationship weight or an expiry. - still open
  - Negotiation sessions exist in state and are settled by `settle_negotiated_lease` (`leases.ts:550-699`) and reopened by `reopen_negotiation` (`:700`), but `protocol.ts` has no negotiation view and `observation.ts` does not project sessions. - still open
  - `src/_astro/src/game/land-plan.ts:124-137` turns obligations into `"key: value"` strings; a conservation restriction never says what it forbids in plain words or how much clawback is at risk. - still open
  - `get_lease_status` (`leases.ts:1912-1974`) already publishes structure, annual rent, installments, notice and renewal days, the next rent due date and pending settlements; the Land desk shows only acres, rent, term end and notice as chips (`land-desk.tsx:444-488`). - still open
  - Landlord standing exists only as a generic counterparty field; `land-desk.tsx` has no standing band, effect sentence or history. - still open
  - `src/_astro/src/game/action-catalog.ts` has no lease verbs; `create_lease`, `give_lease_notice`, `terminate_lease`, `settle_crop_share` and the negotiation tools are all specialist forms. - still open
  - `src/_astro/src/components/game/finance-desk.tsx:1076-1082` marks capital calls and rent on a calendar strip, but the marker carries no amount, consequence or action. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
