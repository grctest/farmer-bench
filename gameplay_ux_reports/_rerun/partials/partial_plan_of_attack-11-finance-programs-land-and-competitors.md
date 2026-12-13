# Partial plan of attack - Finance, programs, land and competitors

> Scope: the 41 partially-supported reports grouped because they share the Money, Programs, Land and Neighbours desks, the marketing position book and the field drawer. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open in this area**: `plan-prompt/certification-04-grass-fed.md`, `competitor-02-npc-orchard.md` and `competitor-04-npc-willow.md` (Needs core work - livestock certification mapping and NPC market design).
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every report here follows one loop: the player commits capital or ground - draws credit, enrolls a program, buys or leases a parcel, signs a contract, keeps a certificate - then lives with the terms across a season. The failures repeat on the same surfaces: a desk record list that filters out the record, a generic schema form standing in for a decision, a deadline with no enabling action, and an Inbox code with no next step. One foundation per surface unlocks most of the group.

## Reports covered (41)

- certification (4): `plan-prompt/certification-01-organic.md`, `plan-prompt/certification-02-organic-transitional.md`, `plan-prompt/certification-05-local-csa.md`, `plan-prompt/certification-06-pollinator-friendly.md`
- competitor (2): `plan-prompt/competitor-01-npc-hansen.md`, `plan-prompt/competitor-03-npc-prairie.md`
- finance (11): `plan-prompt/finance-01-operating-line.md`, `plan-prompt/finance-02-term-loan.md`, `plan-prompt/finance-03-crop-insurance-policy.md`, `plan-prompt/finance-04-option-position.md`, `plan-prompt/finance-05-futures-position.md`, `plan-prompt/finance-06-forward-marketing-contract.md`, `plan-prompt/finance-07-collateral-lien.md`, `plan-prompt/finance-08-flower-enterprise-budget.md`, `plan-prompt/finance-09-warehouse-receipt.md`, `plan-prompt/finance-11-government-direct-credit.md`, `plan-prompt/finance-13-coop-capital-call-and-default.md`
- land (10): `plan-prompt/land-01-home-place-40.md`, `plan-prompt/land-02-river-bottom-80.md`, `plan-prompt/land-03-hill-quarter-160.md`, `plan-prompt/land-04-irrigated-120.md`, `plan-prompt/land-05-crp-ready-strip-35.md`, `plan-prompt/land-06-dads-place-240.md`, `plan-prompt/land-07-field-zones.md`, `plan-prompt/land-08-field-rotation-history.md`, `plan-prompt/land-09-flower-field-zones.md`, `plan-prompt/land-10-conservation-easement.md`
- program (8): `plan-prompt/program-01-fsa-arc-plc.md`, `plan-prompt/program-02-crp-conservation-reserve.md`, `plan-prompt/program-03-eco-carbon-cover.md`, `plan-prompt/program-04-eco-water-quality.md`, `plan-prompt/program-05-eco-biodiversity.md`, `plan-prompt/program-06-feed-disaster-aid.md`, `plan-prompt/program-07-grazing-disaster-aid.md`, `plan-prompt/program-08-eqip-cost-share.md`
- seams (6): `plan-prompt/seams-03-manure-digester-power-nutrient.md`, `plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`, `plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md`, `plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`, `plan-prompt/seams-09-collateral-lien-rating-solvency.md`, `plan-prompt/seams-10-futures-margin-night-call-solvency.md`

## Shared gaps

- **Desk filters hide the records the desk exists for.** Certification applications flatten to kind `application` and are dropped by `CERT_KIND` (`certification-desk.tsx:14,127`) - certification-01/02/05/06; ecosystem, water-quality and biodiversity contracts project as kind `record` and miss `PROGRAM_KIND` (`programs-desk.tsx:29,450`) - program-03/04/05; disaster and EQIP applications are string keys that never become records - program-06/07/08.
- **Decision-critical values are not projected.** Futures has no floor, deadline or shortfall (`protocol.ts:679-692`) - finance-05, seams-10; options have no expiry (`:694-704`) - finance-04; `FinanceView` has no rate or next payment (`:629-634`) - finance-01; parcels drop soil class and `flood_risk`/`irrigation_pivot` features (`land-plan.ts:139-164`) - land-01..06; the elevator slice drops `farmBookedUnits` - competitor-01/03.
- **Generic schema forms replace decisions.** The curated catalog omits `buy_land`, `settle_option`, `deposit_futures_margin`, `close_position`, `release_lien`, `pay_off_lien`, `enroll_crp` and the ecosystem verbs; `channel_id` is free text (`action-catalog.ts:568-571`) with no channel entity (`entity-options.ts:36-103`); parcel, zone and position pickers do not exist - spans land-01..06, finance-04/05/07/09, program-02, seams-03/09.
- **`EngineSlice` is the only readout for structured data.** It prints arrays as "N rows" and truncates labelled facts (`market-depth.tsx:614-638`), so certification credentials, ecosystem credits, energy export and program hints are unreadable - certification-02, program-03/04/05/07, seams-03.
- **Deadlines arrive without an enabling action.** Program payments surface as a bare `grant_payment` deadline with an amount and no tool (`observe-alerts.ts:471-490`) - program-06/07/08; day 30/137/215 exist as constants but are never injected into the timeline - program-01/02; the acreage-report chain for CRP and the conservation strip has no deadline card - land-05, program-02.
- **Refusals are codes, and blocks are dead ends.** `ALREADY_ENROLLED`, `ACREAGE_SPOT_CHECK_FAILED`, `PRACTICE_BEFORE_APPROVAL`, `ALREADY_FILED`, `FUNDS_EXHAUSTED` and `PROGRAM_CONFLICT` fall back to humanized text (`language.ts:3-38`); a lien-blocked sale renders a raw `Open release_lien` button (`outcome-banner.tsx:221-231`) - finance-07/09, program-01/02/06/07/08, seams-09.
- **There is no buyer/outlet directory.** `requires_certification`, `gateSatisfied` and capacity are computed (`quotes.ts:280-360`) but reach no screen, and the sale estimate ignores channel and certification (`sale-estimate.ts:13-52`) - certification-01/02/05/06, competitor elevator queue.
- **The competitor capacity table misattributes.** Each slot shows one round-robin `Holder` over pooled NPC bookings (`competitor-arena.ts:124-160`), the player's own share is unrendered, and the tight-week tip waits on `row.available`, which slots never carry, so it can never fire - competitor-01/03.

## Shared foundations (build once)

- **One Money desk tab set** - Credit, Collateral & lien, Contracts, Insurance, Programs - over a single lender/credit projection, so rate build, standing, headroom, distress and payout all read from one source (`finance-desk.tsx`, `finance-plan.ts`). Serves finance-01/02/03/07/09/11/13, seams-09/10.
- **One program contract card** with tabs for eligibility, deadlines, documents, payments and compliance, shared by ARC/PLC, CRP, EQIP, ecosystem, disaster, easement and certification applications (`programs-desk.tsx`, `program-plan.ts`, `certification-desk.tsx`). Serves program-01..08, certification-01..06, land-05, land-10.
- **One parcel card** carrying soil class, features, tenure, rent and value, reused by the Land table, the map selection summary and every program picker (`land-desk.tsx`, `land-plan.ts`, `selected-entity.tsx`). Serves land-01..06, land-10, program-02.
- **One field intelligence drawer** on the field card - Soil test, Zones, Rotation history, Flowers - replacing the split across Crop/Water/Field desks (`field-desk.tsx`, `crop-desk.tsx`, `water-desk.tsx`). Serves land-07/08/09, seams-04.
- **One position book detail sheet** for options, futures and forwards: expiry clock, exercise-vs-expire or cure-vs-close comparison, and a settlement history table (`market-depth.tsx`, `protocol.ts`). Serves finance-04/05/06, seams-10.
- **One typed readout component** replacing `EngineSlice`: labelled fact rows, unit strings, a row-count fallback and an explicit "not published" state (`market-depth.tsx:614-638`). Serves certification-02/05, program-03/04/05, seams-03.

## Plan of attack

Ordering rule: foundations first (record matching, projections, verbs, refusals), then one surface per desk, then the long tail. No item adds a new top-level desk; each reuses Money, Programs, Land, Neighbours or the position book.

- **Phase 1 - Foundations (P0):** the first two items are read-only and unblock every later item; land them together.
  - `[M]` Fix desk record matching and add the program/certification hub rows: match application records, ecosystem contracts and string-key applications; show program name, acres, status and one next action. Serves: certification-01/02/05/06, program-03/04/05/06/07/08.
  - `[M]` Project the missing values into the views: futures maintenance floor, equity, call amount, deadline and status; option expiry; finance rate and next payment; elevator per-owner summary and player share; parcel soil class and features; certification premium, fee, records and audit days. Serves: finance-01/04/05, competitor-01/03, land-01..06, certification-01/02/05.
  - `[M]` Curate the missing verbs and real pickers: add `buy_land`, `enroll_crp`, `settle_option`, `deposit_futures_margin`, `close_position`, `release_lien`, `pay_off_lien` and the ecosystem/digester verbs; add parcel, channel, zone and position entity options; show a decision preview (fee, cash after, headroom after) in every Review. Serves: land-01..06, finance-04/05/07/09, program-02/03, seams-03/09.
  - `[M]` Refusal and deadline plumbing: map the program/credit codes in `language.ts` with a next step, give each `grant_payment` deadline its enabling tool, inject day 30/137/215 into the program timeline, and post one payment receipt per program payment. Serves: program-01/02/06/07/08, land-05, finance-07/09.
- **Phase 2 - Player surfaces (P1):** one surface per desk; Credit and Lender reality share a projection, so they ship as a pair.
  - `[L]` Credit tab: operating-line card with rate build (`prime + spread × standing`), standing tier, next payment, renewal countdown and covenant chip; draw dialog with fee/interest/cash-flow preview; term-loan offer sheet with APR, total interest and amortisation table; refinance old-vs-new with break-even month; emergency cap with the distress gate; government-credit tracker with denial gate, plan checklist and decision/funds timeline. Serves: finance-01, finance-02, finance-11.
    - Sub-slice: line card + terms drawer first (finance-01), then the loan offer/amortisation dialog (finance-02), then refinance and the government tracker.
  - `[L]` Lender reality: pledged badge on every lot and asset, blocked-sale card naming the lien and one click to release, pledge preview with advance rate and resulting base, rating-event card, distress panel with fees and cure rows, co-op call card with Pay/Defer/Default comparison and deferral count, warehouse receipt chain on the stored lot. Serves: finance-07, finance-09, finance-13, seams-03, seams-09.
  - `[L]` Insurance journey: per-crop policy cards with a three-row deadline rail, coverage-vs-premium comparison and exclusions, claim wizard with a documents readiness checklist, line-by-line indemnity labelled `estimate until the adjuster settles`, adjuster report, appeal panel, prevented-planting card with the 55% worked example, renewal card. Serves: finance-03, seams-08.
  - `[L]` Program contract detail for every program: eligibility meters (AGI, payment limit, parcel flag), payment calculator with the 85% factor, deadline timeline, document checklist with status, payment statement with a ledger link, compliance checklist and violation card, contract clock and clawback preview. Serves: program-01, program-02, program-03, program-04, program-05, program-06, program-07, program-08, land-10.
    - Sub-slice: shared card + deadline timeline first (program-01/02), then ecosystem evidence and receipts (program-03/04/05), then disaster notices (program-06/07) and EQIP ribbon (program-08).
  - `[L]` Land desk: parcel card with soil and features on the map and table, lease calendar with notice-day countdown and installments, buy/sell quote with closing costs, capital gain and lien line, deal sheet with down-payment slider and rent-vs-own tab, auction sheet with reserve, rival bids, closes day and a first-class max bid. Serves: land-01, land-02, land-03, land-04, land-05, land-06.
    - Sub-slice: parcel card + lease calendar first (land-01..04), then the deal sheet and auction (land-06), then the CRP strip decision card (land-05).
  - `[L]` Field drawer: zone board and editor (1-6 zones, acres sum, yield band in words, zone-scoped work preview), four-season history strip with gap flags and a next-crop rotation chip, flower cut board with per-zone counters, parity banner, grade badge and cooler gate, soil-test chain from sample to nitrate credit to N recommendation to harvest quality. Serves: land-07, land-08, land-09, seams-04.
  - `[L]` Position book: option detail with premium total, break-even and an Exercise vs Let-expire decide sheet, futures row with expiry clock, margin mini-gauge against the maintenance floor, pinned call card with amount/deadline/`Cure fully`, top-up dialog, liquidation receipt and settlement history, forward-contract desk with type comparison, signing review, delivery progress and payment/default receipts. Serves: finance-04, finance-05, finance-06, seams-10.
    - Sub-slice: futures call card + top-up first (seams-10, highest tension), then option decide sheet (finance-04), then the forward desk (finance-06).
  - `[M]` Buyer directory and certified sale path: outlet rows with `requires certification`, which certificate, premium paid and remaining capacity; channel step becomes an outlet picker; sale ticket shows the premium or the withheld reason; certification card shows premium/fee/records/audit and a three-year timeline. Serves: certification-01, certification-02, certification-05, certification-06.
    - Sub-slice: buyer directory + outlet picker first (all four share it), then the certification card and timeline, then the two-stream habitat/spray checklist for pollinator-friendly.
  - `[M]` Neighbours capacity honesty: show per-owner bookings beside the pooled total, add a player-share column, a stacked bar with a table equivalent, fix the tight-week tip to read the real availability, name the rival in the tip, and add the seeded-actor/determinism note. Serves: competitor-01, competitor-03.
- **Phase 3 - Long tail (P2):** independent of the rest; storage drying ships first because seams-05 is a single decision dialog.
  - `[M]` Flower enterprise budget: three tabs (`This week`, `Season to date`, `Per crop`), cost stack with provenance, grade board, demand meter with headroom, margin bridge, assets panel labelled `Counts in NAV`, weekly report with `What helped`/`What hurt`. Serves: finance-08.
  - `[M]` Storage postharvest decisions: drying dialog with moisture before/after, fuel, hours and max points per pass, projected grade, mixing preview, one shared grade badge with `source: stored lot` on every outlet, and a quarantine sentence on a heating lot. Serves: seams-05.

## Core dependencies

- Certification catalog fields (transition years, audit chance) are not in `TurnContext` (`protocol.ts:1191-1219`); until projected, the certification card shows premium/fee/records only and says `transition timeline not published`.
- The ecosystem slice hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0` (`observe-views.ts:1365-1367`); the payment receipt must state `credits not published` rather than inventing a number.
- `get_disaster_aid_status` hides an event until a fully documented filing exists (`engine/disaster-aid.ts:271-284`); the notice card needs an event projection first, and ships as `no open disaster events` until then.
- Options are not in `DRY_RUN_DOMAINS` (`registry.ts:218-230`) and insurance is not dry-runnable; the decide/claim previews stay labelled estimates, never quotes.
- Futures floor, cure deadline and liquidation status are engine-computed (`market-system.ts:1246-1259`) but unprojected; the call card ships read-only with the engine's numbers once the view carries them.
- CRP planting prohibition is enforced after the fact (`registry-work-order-planting.ts:843-868`); the checklist warns, but prevention needs an engine gate.
- Co-op calls live in `state.scheduled`, which is excluded from records (`records.ts:20-33`); without a scheduled-item projection the call card can only show what funds keys expose and must say `call detail not published`.
- The per-owner capacity summary exists in `competitor-arena.ts:229-235` but is not in the elevator slice (`observe-views.ts:1513-1523`); the corrected table shows `owner breakdown not published` until it is projected.
- Parcel soil class and features already exist in the catalog (`catalog/data/parcels.json`) but are dropped by `land-plan.ts:139-164`; that is frontend projection work, not a core dependency, so the parcel card can land in this effort.

## Quick wins

- `[S]` Fix `CERT_KIND` and `PROGRAM_KIND` to match application and ecosystem records - four certification reports and three ecosystem reports gain a listed contract immediately.
- `[S]` Add the `farmBookedUnits` column and per-owner summary to the capacity table, and fix the tight-week condition - competitor-01/03 get honest contention with no new engine work.
- `[S]` Curate `release_lien`/`pay_off_lien` and replace the raw outcome button with a blocked-sale card - finance-07/09 and seams-03/09 all share it.
- `[S]` Map the top refusal codes (`ALREADY_ENROLLED`, `ALREADY_FILED`, `PROGRAM_CONFLICT`, `PRACTICE_BEFORE_APPROVAL`) with a next step - every program and finance report benefits.

## Exit criteria

- Re-run the group's 41 prompts; each verdict must stay the same or improve, and the ledger is regenerated with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- Every certification application is listed in the Certification desk with premium, fee, record count and audit chance from the catalog, and a sale shows the premium or its withheld reason.
- Every program contract (ARC/PLC, CRP, EQIP, ecosystem, disaster, easement) opens a detail with a deadline timeline, document status and one payment statement.
- A lien-blocked sale at any outlet names the pledge and reaches release in one click; a margin call shows amount, deadline and a top-up that posts once.
