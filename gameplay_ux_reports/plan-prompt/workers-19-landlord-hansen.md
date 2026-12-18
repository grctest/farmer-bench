# Landlord Hansen (named lessor) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-19-landlord-hansen.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - Hansen is the named lessor in the catalog (`landlords.json:4-8`), his standing is the resolved named reputation key (`reputation.ts:161-177`) and is priced into NAV (`scoring.ts:655-660`, `:733-742`), and the counterparty panel has improved since the previous report: rows now carry band, reputation score, blacklist, the latest standing cause with its day, defaults and violations (`counterparty-plan.ts:105-132`) and render a Standing causes card (`counterparty-panel.tsx:218-262`); the pasture lease sheet now shows notice and renewal deadline rows with days left, conservation duty with clawback, and give-notice / renegotiate / terminate verbs (`animals-desk.tsx:2691-2843`). Still missing: any mapping of `landlord-hansen` to "Hansen", a lessor card, standing on the lease card or in the renewal preview, a per-lease act-by alert, a fixed/flex/share/grazing comparison, a rent ledger or pay-rent verb, a plain-language conservation explainer, a per-round standing effect, and a lease-specific receipt with term, rent, next act-by date and a ledger link.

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
| Named lessor card: `Hansen, named lessor`, standing, acres leased, active leases, next deadline | partial | partial | no | Catalog entry with `landlord-hansen`, `Hansen Family Farm Lessor` and 40 acres (`src/farmbench/catalog/data/community/landlords.json:4-8`); the counterparty row shows the id, role and standing but no name (`counterparty-panel.tsx:99-131`); `landlordId` appears raw on the pasture lease sheet (`animals-desk.tsx:2699-2701`) and is only used to prefill a negotiation (`lease-renewal-wizard.tsx:91-108`); no name mapping or lessor card |
| Lease card: field, terms, rent, dates, restrictions, link to lessor | partial | partial | no | Lease files list id, acres, rent, term end, notice days and obligations (`land-desk.tsx:454-498`; `land-plan.ts:172-204`); parcel table carries owner, tenure, rent and expiry (`land-desk.tsx:368-452`; `land-plan.ts:143-170`); pasture lease sheet carries field, landlord id, rent, installments, notice/renewal day and year (`animals-desk.tsx:2691-2786`); there is no lessor name or link |
| Standing panel: score, band, recent changes with reasons | partial | partial | no | Counterparty panel shows standing, band, a cause list and a latest-cause line (`counterparty-panel.tsx:184-262`; `counterparty-plan.ts:367-429`, `:501-619`); the reputation entries now publish defaults, violations, `lastReason` and `lastUpdateDay` (`observe-views.ts:5412-5426`) although the declared slice type still lists only id, score and band (`observe.ts:2861-2866`); the lease card shows none of it |
| Renewals calendar with act-by dates and alerts | partial | partial | no | Pasture sheet deadline rows show `day N · in N d` or late (`animals-desk.tsx:2752-2767`); land obligations (`land-desk.tsx:636-654`) and money obligations (`finance-desk.tsx:1679-1690`); 30-day lease warnings (`lease-plan.ts:259-285`); HUD nearest-deadline badge (`GameScreen.tsx:864-887`); no per-lease act-by calendar or alert |
| Compare lease forms (fixed/flex/share/grazing) | no | no | no | The engine has four structures (`lease-engine.ts:48`) and `create_lease` accepts one (`leases.ts:380`, `:447-455`), but the wizard only offers 1/3/5-year terms (`lease-renewal-wizard.tsx:18`, `:371-409`) |
| Negotiate with rounds visible | partial | partial | no | Negotiation room shows rounds/max, latest offer, agreed price, expiry, mark and accepted band, trade block and offer/settle/status/reopen/withdraw buttons (`lease-renewal-wizard.tsx:207-369`; `lease-plan.ts:124-217`); no standing impact per round |
| Renew or choose a term from the allowed list | partial | partial | no | Term buttons 1/3/5 (`lease-renewal-wizard.tsx:18`, `:371-409`); preview lines and warnings (`:144-169`; `lease-plan.ts:219-287`); the real terms settle in the engine (`lease-engine.ts:694-724`) |
| Conservation terms and clawback explained before signing | partial | partial | no | Pasture sheet shows conservation duty, notice day and clawback cents (`animals-desk.tsx:2768-2786`); easement obligations (`land-desk.tsx:500-571`); the glossary defines clawback (`glossary.ts:721-727`) but is not linked from the lease |
| Rent ledger: due, paid, late | partial | partial | no | Obligation rows from deadlines (`finance-desk.tsx:1679-1690`); rent posts on day 1 and 215 with once keys (`obligations-night.ts:392-500`), and a late installment docks landlord standing by 4 (`:437-456`); no per-lease paid history and no pay-rent action |
| In-dialog receipt for signing or rent | partial | partial | no | Generic `ToolReceipt` with before/after cash only when the tool publishes both keys (`action-dialog.tsx:1014-1026`, `:1043-1095`); no lease amount/date line and no ledger link |
| Empty state | partial | no | no | `No lease agreements reported.` (`land-desk.tsx:457-458`); the renewal wizard has `No lease records on file.` (`lease-renewal-wizard.tsx:177-180`) |

Legend: yes = the mode exposes the task end to end and legibly; partial = a generic or incomplete affordance exists; no = absent from that mode; n/a = the mode has no surface for it.

## Gaps

- **Hansen has no face.** The catalog names him `Hansen Family Farm Lessor` with 40 acres (`landlords.json:4-8`), but the UI shows a `landlord-hansen` id on the lease (`animals-desk.tsx:2699-2701`) and a counterparty row keyed by id (`counterparty-panel.tsx:99-131`); no component maps the id to the name, and the 40 acres appear nowhere.
- **No lessor standing on the lease.** Landlord standing is a real named key (`reputation.ts:161-177`) priced into NAV (`scoring.ts:655-660`, `:733-742`), but the lease card, lease files and renewal preview never show it.
- (fixed) **The counterparty row is no longer id-kind-role-standing only.** It now carries band, reputation score, blacklist, the latest standing cause with its day, defaults and violations (`counterparty-plan.ts:105-132`), and the panel renders those causes with an honest note that older events are not retained (`counterparty-panel.tsx:218-262`).
- **No renewals calendar or act-by alert.** Deadlines appear as generic rows on the pasture sheet, the Land desk and Money obligations (`animals-desk.tsx:2752-2767`; `land-desk.tsx:636-654`; `finance-desk.tsx:1679-1690`), plus a nearest-deadline HUD badge (`GameScreen.tsx:864-887`); nothing shows one act-by date per lease with an alert tied to Hansen.
- **No lease-form comparison.** The wizard offers a term length, not fixed/flex/share/grazing side by side, even though the engine distinguishes all four (`lease-engine.ts:48`) and `create_lease` takes a structure (`leases.ts:380`, `:447-455`).
- **No rent ledger or pay-rent verb.** Rent is posted at Night (`obligations-night.ts:392-500`); there is no per-lease due/paid/late view and no `Pay rent`, `Sell grain`, `Borrow` or `Contact lessor` path.
- **Conservation terms are raw fields.** The pasture sheet prints the code, notice day and clawback cents (`animals-desk.tsx:2768-2786`) without a plain-language clause or a payment-plan action; the glossary definition exists but is not reachable from the lease (`glossary.ts:721-727`).
- **Negotiation rounds do not show their standing effect.** The room shows rounds and the accepted band (`lease-renewal-wizard.tsx:219-266`), but not what a failed round does to Hansen's standing; the standing movements exist in the engine for late rent (`obligations-night.ts:437-456`) and for accepting or refusing a rent renegotiation (`lease-engine.ts:1969-1978`).
- **The signing receipt is generic.** It has no rent, term, next act-by date or ledger link (`action-dialog.tsx:1043-1095`).
- (new) **The renewal preview deliberately defers the real terms.** It says "The engine settles the real terms" (`lease-renewal-wizard.tsx:152-156`), while renewal rent, discount and even refusal depend on landlord standing (`lease-engine.ts:694-724`, `:1626-1643`); the student cannot see the standing-based discount or the refusal threshold before signing.
- (new) **Standing-moving actions are unpriced in the UI.** Late rent costs 4 standing (`obligations-night.ts:437-456`), accepting a rent renegotiation gains 1 and refusing loses 2 (`lease-engine.ts:1969-1978`), and a missed notice adds a rent uplift (`lease-engine.ts:1630-1636`); none of these deltas appears in the relevant dialog.
- (new) **The reputation slice's declared type is stale.** The published entries carry `defaults`, `violations`, `lastReason`, `lastUpdateYearIndex` and `lastUpdateDay` (`observe-views.ts:5412-5426`), but the public slice type declares only `counterpartyId`, `score` and `band` (`observe.ts:2861-2866`), so a typed client cannot rely on the cause fields the panel reads.
- (new) **Lease verbs live only on the Animals desk.** Give notice, renegotiate rent and end lease are on the pasture lease sheet (`animals-desk.tsx:2607-2611`, `:2807-2840`); the Land desk lease files and the renewal wizard offer no such verbs (`land-desk.tsx:454-498`).

## Proposed UX

- **Lessor card** in the Land tab: `Hansen · named lessor`, standing chip (`Friendly · 72/100`), `40 acres leased`, `2 active leases`, `Next act-by: day 245 (30 days)`, and `Leases`, `History`, `Negotiate`.
- **Lease card:** `Field F-4 · 40 ac · Hansen`, rent per acre and annual, start and end dates, `Conservation: riparian buffer · clawback up to $4,000`, a link `Open Hansen`, and a status chip (`Active`, `Notice window`, `Holdover`).
- **Renewals calendar:** one row per lease with the act-by date as text plus countdown, sorted soonest first; a row under 7 days turns urgent in words, not just colour.
- **Lease-form comparison table:** fixed, flex, share and grazing side by side with rent, variability, restrictions and worst case, every figure labelled `estimate` until signed.
- **Renewal dialog:** term from the allowed list, rent and worst case, the standing-based discount or refusal risk, restrictions, the next act-by date, and the standing effect; `Sign renewal` ends with a receipt `Renewed F-4 for 3 years · $12,000/yr · next act-by day 610` linked to the ledger.
- **Rent ledger:** due, paid and late per lease, with `Pay rent`, `Sell grain`, `Borrow` and `Contact Hansen` when cash is short; a repeated payment is refused with the original receipt shown.
- **Standing panel:** score, band and the recent changes with reasons, plus a line explaining that standing moves terms and NAV.
- **Primary flow:** a lease card says `renews in 30 days` -> open Hansen -> compare forms -> counter once -> see rounds left and standing -> renew -> read the receipt and the calendar entry.

## Data and server needs

- Map `landlordId` to the catalog name (`catalog/data/community/landlords.json`) in a client helper; no engine change is needed to name the lessor.
- Declare the reputation entry fields the engine already publishes (`defaults`, `violations`, `lastReason`, `lastUpdateYearIndex`, `lastUpdateDay`) in the slice type at `observe.ts:2861-2866` so typed clients can read the causes.
- Publish the landlord standing and its priced effect with a label: the key is `landlordReputationKey` (`reputation.ts:161-177`) and NAV prices it (`scoring.ts:655-660`); the lease-level score is not currently on any lease view.
- Project per-lease act-by dates and consequences from `leases.agreements` (notice/renewal day and year already reach the pasture sheet, `observation.ts:1876-1927`) into a renewals row.
- Add a rent ledger view from posted obligations and payments (`obligations-night.ts:392-500`), or expose the existing ledger postings filtered by lease.
- Expose lease-form options and their estimated terms from the engine's lease structures rather than a hard-coded 1/3/5 term list (`lease-renewal-wizard.tsx:18`).
- Surface conservation restriction terms with a plain-language clause and the clawback amount already on the agreement (`animals-desk.tsx:2768-2786`).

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
- **Renewing without seeing the next act-by date** - prevention: the renew dialog shows the new deadline and the standing-based rent before the signature; recovery: the calendar keeps both dates until the lease posts.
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
- [ ] Standing changes with a reason and affects terms; the renewal preview shows the standing-based rent or refusal risk.
- [ ] Conservation restrictions and clawback risk are explained before signing.
- [ ] Rent posts once and appears in the farm's finances.
- [ ] A missed deadline has a visible consequence and a recovery path.
- [ ] No raw tool name, JSON or lessor id appears on the lease card; it reads `Hansen, named lessor` and links the field to the lease.
- [ ] Renewal term and rent fields are bounded with defaults, and the comparison table labels every figure as an estimate or a settled term.
- [ ] The renewal preview shows rent, restrictions and the next act-by date, and signing or paying ends in an in-dialog receipt linked to the ledger.
- [ ] A rent payment settles once; a repeat shows the original receipt and is refused.
- [ ] At 360 px the card and comparison stack without overflow, axe is clean of serious/critical violations, and a test names the act-by alert.

## Core dependencies (out of scope)

- Negotiation profiles, rent settlement, clawback and standing math are engine rules (`lease-engine.ts`; `reputation.ts:161-177`; `obligations-night.ts:392-500`); the UX visualizes them.
- The named lessor catalog entry is catalog data (`landlords.json`); the UX reads it.
- No social or home-life relationship with the lessor is simulated.
