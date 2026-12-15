# Landlord Hansen (named lessor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-19-landlord-hansen.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Hansen is the named lessor in the catalog and his standing is a real reputation key priced into NAV, while the Land desk, guided renewal wizard, negotiation room and pasture lease sheet already show leases, rent, notice and renewal dates and conservation clawback; but there is no named lessor card, no standing panel on the lease, no act-by alert, no lease-form comparison and no rent ledger.

## What the prompt asks for

- A face for the named lessor: a named card, a standing band and a lease history.
- The lease-to-lessor link made visible: this field, this lease, this landlord.
- Standing that moves real terms and appears in the farm's value.
- Deadlines and conservation terms impossible to miss.
- Professional only: a working relationship, not a social life.
- Guided Farm: the Landlord directory, the Hansen lease card, the Renewals calendar and the standing panel. Manual: negotiation, rent and lease tools with the named lessor selected. AI cockpit: a lease job view with lessor, terms, rounds, deadlines and standing.
- The loop: notice a renewal in 30 days -> open the lessor and review terms, standing and history -> negotiate or renew -> preview rent, restrictions, standing and the next deadline -> live with it as rent posts and the next renewal starts from standing.
- Actions: view the lessor; compare fixed/flex/share/grazing forms; negotiate; renew; view conservation terms; pay rent; choose a renewal term from the allowed list.
- A lessor card (`Hansen, named lessor`, standing, acres leased, active leases, next deadline), a lease card (field, terms, rent, dates, restrictions, link to the lessor), a standing panel, a renewals calendar with act-by dates, a rent ledger and an empty state.
- Before commitment: rent, worst case, standing effect and the deadline. Warnings for a due notice and a conservation breach. After: a signed lease, a rent obligation and a calendar entry.
- Deadlines never silently pass; a missed one is recorded with its consequence.
- An in-dialog receipt for a signed renewal or paid rent with amount, date and a link to the ledger.
- Unlocks: the named lessor at the first leased field, the rounds view at the first negotiation, more forms after a good year, then conservation and multi-lease management.
- Recovery: a missed notice (Request new offer), a failed negotiation (terms stay, reason given), a conservation breach (clawback line with a payment plan), rent short (Sell grain, Borrow, Contact lessor).
- Reminders automatic, signatures manual; AI may propose terms but the player confirms each round.
- Accessibility: deadlines as text plus countdown, a labelled comparison table that stacks, standing as number plus band, consistent currency, reduced motion, focus trapped in signing, destructive actions separated, 360 px, 44 px, axe-clean, and an act-by date whose accessible name states the date and days left.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Named lessor card: `Hansen, named lessor`, standing, acres leased, active leases, next deadline | partial | partial | no | Catalog entry (`catalog/data/community/landlords.json:4-8`); `landlordId` appears on pasture leases (`animals-desk.tsx:2591-2593`; project `observation.ts:1700-1706`); no name mapping or card, and the counterparty row keeps only id, kind, role and standing (`counterparty-plan.ts:102-129`) |
| Lease card: field, terms, rent, dates, restrictions, link to lessor | partial | partial | no | Lease files (`land-desk.tsx:452-496`; `land-plan.ts:171-202`); parcel owner (`land-desk.tsx:366-450`); pasture lease sheet with notice/renewal days, years, conservation duty and clawback (`animals-desk.tsx:2633-2685`); no lessor link or name |
| Standing panel: score, band, recent changes with reasons | partial | partial | no | Reputation rows in the counterparty panel (`counterparty-panel.tsx:183-215`); the reputation slice publishes only id, score and band (`observe.ts:2882-2887`), so no per-change reasons |
| Renewals calendar with act-by dates and alerts | partial | partial | no | Land deadlines list (`land-desk.tsx:634-652`), finance obligations (`finance-desk.tsx:847-852`) and the lease plan's 30-day warnings (`lease-plan.ts:257-284`); no calendar, no act-by alert |
| Compare lease forms (fixed/flex/share/grazing) | no | no | no | No comparison surface; the wizard picks a lease and a 1/3/5-year term (`lease-renewal-wizard.tsx:370-409`) |
| Negotiate with rounds visible | partial | partial | no | Negotiation room with rounds, mark, band, offers and expiry (`lease-renewal-wizard.tsx:207-369`; `lease-plan.ts:122-215`); no standing impact shown per round |
| Renew or choose a term from the allowed list | partial | partial | no | Term buttons 1/3/5 (`lease-renewal-wizard.tsx:17`, `:370-409`); the preview lists plan lines and warnings (`:143-169`); the real terms settle in the engine |
| Conservation terms and clawback explained before signing | partial | partial | no | Pasture sheet shows conservation code, notice day and clawback cents (`animals-desk.tsx:2660-2679`); easement obligations (`land-desk.tsx:498-569`); no plain-language explainer on the lease card |
| Rent ledger: due, paid, late | partial | partial | no | Obligation rows from deadlines (`finance-desk.tsx:847-878`); rent posts at night (`obligations-night.ts:402`); no per-lease paid history and no pay-rent action |
| In-dialog receipt for signing or rent | partial | partial | no | Generic receipt (`action-dialog.tsx:883-981`); no lease amount/date line or ledger link |
| Empty state | partial | no | no | `No lease agreements reported.` (`land-desk.tsx:455-457`) |

Legend: yes = the mode exposes the task end to end and legibly; partial = a generic or incomplete affordance exists; no = absent from that mode; n/a = the mode has no surface for it.

## Gaps

- **Hansen has no face.** The catalog names him `Hansen Family Farm Lessor` (`landlords.json:6`), but the UI shows only a `landlordId` string on a lease and a `landlord-hansen` row in the counterparty list; no component maps the id to the name.
- **No lessor standing panel.** Landlord reputation is a real key (`reputation.ts:173-193`) and is priced into NAV (`scoring.ts:691`), but the lease card never shows it, and the reputation slice carries no cause history (`observe.ts:2882-2887`).
- **No renewals calendar or act-by alert.** Deadlines appear as generic rows in the Land desk and Money obligations (`land-desk.tsx:634-652`; `finance-desk.tsx:847-852`); there is no countdown per lease, no "act by" date and no alert tied to Hansen.
- **No lease-form comparison.** The wizard offers a term length, not fixed/flex/share/grazing side-by-side, so the student cannot see how the form changes rent and risk.
- **No rent ledger or pay-rent verb.** Rent is an obligation settled at night, with no per-lease due/paid/late view and no payment action; a shortfall has no `Sell grain`, `Borrow` or `Contact lessor` path.
- **Conservation terms are raw fields.** The pasture sheet prints the code, notice day and clawback cents (`animals-desk.tsx:2660-2679`) without a plain-language clause or a payment-plan action.
- **Negotiation rounds do not show their standing effect.** The room shows rounds and the accepted band (`lease-renewal-wizard.tsx:219-266`), but not what a failed round does to Hansen's standing.
- **The signing receipt is generic.** It has no rent, term, next act-by date or ledger link (`action-dialog.tsx:883-981`).

## Proposed UX

- **Lessor card** in the Land tab: `Hansen · named lessor`, standing chip (`Friendly · 72/100`), `40 acres leased`, `2 active leases`, `Next act-by: day 245 (30 days)`, and `Leases`, `History`, `Negotiate`.
- **Lease card:** `Field F-4 · 40 ac · Hansen`, rent per acre and annual, start and end dates, `Conservation: riparian buffer · clawback up to $4,000`, a link `Open Hansen`, and a status chip (`Active`, `Notice window`, `Holdover`).
- **Renewals calendar:** one row per lease with the act-by date as text plus countdown, sorted soonest first; a row under 7 days turns urgent in words, not just colour.
- **Lease-form comparison table:** fixed, flex, share and grazing side by side with rent, variability, restrictions and worst case, every figure labelled `estimate` until signed.
- **Renewal dialog:** term from the allowed list, rent and worst case, restrictions, the next act-by date, and the standing effect; `Sign renewal` ends with a receipt `Renewed F-4 for 3 years · $12,000/yr · next act-by day 610` linked to the ledger.
- **Rent ledger:** due, paid and late per lease, with `Pay rent`, `Sell grain`, `Borrow` and `Contact Hansen` when cash is short; a repeated payment is refused with the original receipt shown.
- **Standing panel:** score, band and the recent changes with reasons, plus a line explaining that standing moves terms and NAV.
- **Primary flow:** a lease card says `renews in 30 days` -> open Hansen -> compare forms -> counter once -> see rounds left and standing -> renew -> read the receipt and the calendar entry.

## Data and server needs

- Map `landlordId` to the catalog name (`catalog/data/community/landlords.json`) in a client helper; no engine change is needed to name the lessor.
- Publish landlord standing and its priced effect with a label: the reputation key is `landlordReputationKey` (`reputation.ts:173-193`) and NAV prices it (`scoring.ts:691`); the slice today is id, score and band (`observe.ts:2882-2887`).
- Project per-lease act-by dates and consequences from `leases.agreements` (notice/renewal day and year index already reach the pasture sheet, `observation.ts:1700-1720`) into a renewals row.
- Add a rent ledger view from posted obligations and payments (`obligations-night.ts:402`), or expose the existing ledger postings filtered by lease.
- Expose lease-form options and their estimated terms from the engine's lease structures rather than a hard-coded 1/3/5 term list (`lease-renewal-wizard.tsx:17`).
- Surface conservation restriction terms with a plain-language clause and the clawback amount already on the agreement (`animals-desk.tsx:2660-2679`).

## Accessibility

- Deadlines are text plus a countdown (`day 245 · 30 days left`), never colour alone; the act-by accessible name matches the visible text.
- The comparison table is a labelled table that stacks into definition lists on narrow screens.
- Standing is number plus band; currency formatting is shared between the ledger and the card.
- Reduced motion disables the negotiation meter animation.
- Focus is trapped in the signing dialog, Escape returns it, and destructive actions (`Terminate`) are separated from `Renew`.
- The lease card, table and renew action are keyboard-complete; the card stacks at 360 px with no horizontal overflow; Renew and Pay rent keep 44 px targets.
- Axe is clean of serious/critical violations in the signing dialog.

## Player mental model and learnability

- **Prerequisites:** the student has leased or rented a field and understands rent as a recurring cash obligation.
- **Likely misconception:** the landlord is automated and a missed renewal is harmless. The lease card must show the act-by date and what a missed window costs.
- **First success:** open the Hansen lease card, compare two lease forms, and renew with rent and the next deadline visible.
- **Teaching order:** who Hansen is behind the field, the lease terms, renewing on time, negotiating a counter, then conservation terms and clawbacks.
- **Safe practice:** comparison is read-only until signing, and a counter previews its standing and term effect before any round is consumed.

## Usability risks

- **Missing the renewal notice** - prevention: the calendar shows the act-by date with a countdown and an alert; recovery: `Request new offer` explains that the window closed and what a late offer may cost.
- **Signing without seeing the conservation restriction** - prevention: `Restrictions` sits on the lease card beside the terms with the clawback in dollars; recovery: a signed lease keeps the clause visible and offers a payment plan.
- **Treating a negotiation as a guaranteed win** - prevention: each round shows standing and rounds left; recovery: a failed negotiation keeps the old terms and explains why.
- **Renewing without seeing the next act-by date** - prevention: the renew dialog shows the new deadline before the signature; recovery: the calendar keeps both dates until the lease posts.
- **A rent line counted twice** - prevention: the ledger marks a payment settled once with its date; recovery: a repeat is refused with the original receipt.

## Emotional experience and pacing

- **Before:** respect and a little pressure - a real person holds this land.
- **During:** the negotiation should feel like a business conversation, with standing and rounds visible.
- **After:** security when a renewal lands; a clear plan when rent is short.
- **Peak and ending:** signing a renewed lease at a fair rent is the peak; the calendar clearing for another year is the ending. Remove the feeling that Hansen is a faceless toll booth.

## Juice and feedback moments

- **Lease signed** (level 2): the signature line draws and the calendar entry appears; reduced motion: instant entry; sound: pen scratch, opt-in.
- **Negotiation round** (level 1): the terms table updates with the counter and rounds left; reduced motion: same; sound: none.
- **Renewal countdown** (level 1): the deadline row moves from calm to urgent in words as well as colour; reduced motion: same; sound: one reminder ping, opt-in.

## Open questions

- Does naming the lessor make students treat the lease more seriously, or just add flavour to the same form?
- How harsh should a missed renewal be - a lost field, a higher rent, or only a late fee?
- Are conservation terms understood before the first clawback, or does only the clawback teach it?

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
- [ ] No raw tool name, JSON or lessor id appears on the lease card; it reads `Hansen, named lessor` and links the field to the lease.
- [ ] Renewal term and rent fields are bounded with defaults, and the comparison table labels every figure as an estimate or a settled term.
- [ ] The renewal preview shows rent, restrictions and the next act-by date, and signing or paying ends in an in-dialog receipt linked to the ledger.
- [ ] A rent payment settles once; a repeat shows the original receipt and is refused.
- [ ] At 360 px the card and comparison stack without overflow, axe is clean of serious/critical violations, and a test names the act-by alert.

## Core dependencies (out of scope)

- Negotiation profiles, rent settlement, clawback and standing math are engine rules (`lease-engine.ts`; `reputation.ts:173-193`; `obligations-night.ts:402`); the UX visualizes them.
- The named lessor catalog entry is catalog data (`landlords.json`); the UX reads it.
- No social or home-life relationship with the lessor is simulated.
