# Core proposal 01 - Settlement, credit and scoring

> Theme: money leaves the farm here. Modules: `finance`, `scoring`, `leases`, `programs`, `insurance`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 120 clusters from the finance, scoring, lease, program and insurance reports.

## 1. Why this is the highest-risk theme

Every other theme can be wrong and still be corrected: a wrong yield curve is a number a student
can argue with. Settlement is different. If a lien guard, a NAV bucket or a Night posting is
wrong, the run's cash, debt or score is silently wrong and nobody can reconstruct why afterwards.
The reports in this theme consistently say the same thing in different words: *the UI must
display the engine's settled number, never estimate it* ("the borrowing base and eligible
collateral must be exposed by the engine; the UI must not estimate them", and "NAV must price
the asset from one authority", B477 - both from the projection bucket worked this session).

So the proposals here are conservative by design: single authority, structured refusals,
persisted state for anything the UI shows twice, and exactly-once posting.

## 2. Where this sits today

- `TurnContext.finance` carries only cash, debt, operating line and NAV
  (`src/_elysia/app/src/protocol.ts#FinanceView`), built in
  `src/_elysia/app/src/sessions/observation.ts#buildTurnContext`.
- The sales desk already projects saleable lots, buyer standing, elevator, marketing, contracts
  and buyer terms (`protocol.ts#SalesDeskView`), and the storage desk projects lot-level holding
  risk (`protocol.ts#StorageLotView`).
- The lender observation exists in the engine (`src/farmbench/engine/lender.ts`, projected as
  `desks.lender`), as do leases (`engine/lease-engine.ts`) and programs
  (`engine/programs.ts`).
- Night settlement is where money moves (`engine/finance/transfers-night.ts`), and the ledger
  (`engine/ledger.ts`) is the accounting authority.
- NAV is computed by the scoring layer (`engine/scoring.ts`, `engine/state/nav.ts`) and is
  already what `FinanceView.navCents` reports.

## 3. Proposals

### P-01-1 One lien-aware sale gate, with a structured refusal `[state]`

**Backlog items:** B005 (4 reports), B012, B446, B448, B454, B456, B289, B293, B297, B319, B712,
B718, B1122.

**Today:** each sale path (spot, elevator, auction, livestock, warehouse receipt) carries its own
lien checks, and the UI learns about a block only when the tool refuses. The reports name the
consequence: badges and sale guards can disagree, and a blocked sale has no plain-language card.

**Change:** one engine query that answers "what is the lien status of this asset or lot, and can
it be sold?" returning a bounded record:

```text
{ assetId, lienHolder?, pledged, payoffReady, releaseRequired,
  saleBlocked, code: 'SALE_REQUIRES_LIEN_RELEASE' | 'OK', enablingTool }
```

Every sale path calls it; the UI renders the same answer as a badge on the lot and as the
blocked-sale card. The reason code is structured, never a caller string.

**Why it matters:** a student who sells grain that is pledged to a lender has made an
irreversible mistake. The guard has to be identical on every path and visible before the attempt.

**Acceptance:** selling a pledged lot refuses with the structured code and the enabling tool on
every path; releasing the lien makes the same sale succeed with no other change; the badge and
the refusal always agree in a test that walks each path.

**Risks/dependencies:** depends on warehouse receipt identity (B455 in the projection bucket)
and on the storage theme's lot passports (theme 05). Change the engine first, then the UI.

### P-01-2 One NAV authority for damaged, optional and pledged assets `[state]`

**Backlog items:** B002 (5 reports), B020, B275, B279, B282, B286, B481, B493, B570, B585,
B1040, B453, B458, B477, B676, B748.

**Today:** NAV is computed centrally, but several buckets are optional and may have no producer
(power-continuity, power-availability), storm damage and resale can be priced by different
paths, and stored-versus-pledged grain has no documented NAV treatment. The reports keep asking
*one authority*.

**Change:**

1. Decide, per optional bucket, whether a producer exists. If not, the bucket is removed from
   the NAV breakdown rather than shown as zero.
2. Make storm damage and resale value feed a single `assetNavCents(asset)` function.
3. Document and enforce the stored-vs-pledged grain treatment (pledged grain is collateral, not
   freely counted twice).
4. Publish the NAV basis label next to the number so "basis vs resale" (B020) is never a guess.

**Acceptance:** the finance desk's asset/liability ledger reconciles to the NAV total with the
existing residual check (`finance-desk.tsx` residual row) for every bucket that is displayed;
no bucket is displayed without a producer; a pledged lot never adds to both inventory NAV and
collateral NAV in a test.

**Risks:** touching NAV touches the score. Any change must be compared against a golden run
before and after.

### P-01-3 Structured eligibility and refusal reasons for credit surfaces `[exposure]`

**Backlog items:** B432, B438, B448, B456, B468.

**Today:** the preview returns a code and generic details; the desk cannot tell a student *why*
they were refused or what unlocks the next step.

**Change:** every credit refusal carries `{ code, reason, enablingTool, shortfallCents? }`.
The lender desk renders a card with the reason and a button to the enabling tool. No new
economics; this is shape, not policy.

**Acceptance:** each refusal code has a test asserting the reason and enabling tool; the UI
shows the reason for the five codes named by the reports.

### P-01-4 Lending desk: credit pricing, covenants, collateral, guarantee `[state]`

**Backlog items:** B167, B421, B424, B426, B434, B435, B459, B463, B464, B469, B471, B472,
B473, B156, B159, B422, B423, B425, B442, B452, B465, B466.

**Today:** underwriting, accrual, covenants and collateral valuation live in the engine
(`engine/finance-system.ts`, `engine/lender.ts`), but pieces of the desk's story are missing:
per-position nightly P&L and margin floor as structured data (B435), deferral as a real action
with a persisted count (B472), one authoritative call id per year (B471), and the farm-plan /
cash-flow evidence persisted as state instead of free text in a tool argument (B465).

**Change:**

1. Extend the nightly mark output with per-position P&L, margin balance and floor.
2. Persist deferral counts and the annual call id; remove any shadow pay-now path.
3. Persist the farm plan and cash-flow evidence as documents the lender desk reads.
4. Keep the duplicate-refinancing guard shared with term loans (B423/B425).

**Acceptance:** a deferral survives save/load and cannot be double-counted; the call id is
unique per year; the nightly mark reconciles position P&L to the ledger; the lender package
reads the persisted plan, never a raw argument.

### P-01-5 Exactly-once Night disbursement and indemnity posting `[state]`

**Backlog items:** B466, B473, B1113, B1119, B600, B681, B684.

**Today:** Night settlement posts disbursements, indemnities and program payments. Reports worry
about once-only guards and year-boundary behaviour.

**Change:** assert the once-only guard in the settlement path (idempotency key per obligation),
and add a test that replays the same Night twice and asserts a single posting. Expose the posted
lines to the UI so the student can reconcile.

**Acceptance:** replay test posts once; the journal shows the posting; no duplicate on year
boundary.

### P-01-6 Leases: payoff-gated release and crop-share settlement `[state]`

**Backlog items:** B398, B425, B447, B457, B537, B569, B577, B590, B593, B600, B608, B845,
B1043.

**Today:** release is payoff-gated in the engine and must stay that way; crop-share and flex
lease settlement are engine rules; field/zone history persistence (four-season bound, ordering)
is server state. The reports also note that compensation for soil improvements on leased land
is not modelled.

**Change:**

1. Keep release payoff-gated; add a test that a release without payoff is impossible.
2. Settle crop-share and flex leases in the Night path with a line item the UI displays.
3. Decide whether soil-improvement compensation is modelled. If not, the UI says improvements
   attach to the field (already stated) and makes no payment promise.
4. Persist zone histories with the documented bound and ordering invariant (shared with the
   crops theme's rotation proposal).

**Acceptance:** release without payoff refuses; crop-share settlement reconciles to the ledger;
history survives save/load bounded to four seasons.

### P-01-7 Programs: CRP state, spot checks and multi-year contracts `[state]`

**Backlog items:** B175, B404, B681, B684, B697, B698, B702, B703, B996.

**Today:** CRP enrollment exists as program state; spot-check mechanics post at Night; multi-year
program contracts need a documented contract model. Field conservation condition is derived by
the environmental systems.

**Change:** expose CRP enrollment and the spot-check outcome as structured program state the UI
reads; document the multi-year contract model used by program and certification reports; keep
the once-only guards for payments.

**Acceptance:** the program desk can show enrollment and a spot-check result without parsing tool
text; a rejected spot check does not double-post.

### P-01-8 Insurance: live policy dates, appeal and force majeure policy `[state]`

**Backlog items:** B027, B138, B207, B428, B985, B987.

**Today:** legacy and live deadline dates have differed (reports cite 15/137/200 vs
74/196/227). Appeal policy and force-majeure qualification are engine policy.

**Change:** publish only live policy dates from the policy record (remove legacy constants from
UI reads); document exactly what an appeal restores and which events qualify as force majeure,
and surface both in the claim flow. HPAI draws and control zones stay engine events with
indemnity and blocked-sale state (B027).

**Acceptance:** no UI surface reads a legacy date constant; appeal and force-majeure copy matches
engine policy in a test.

### P-01-9 Scoring: official versus neighbour boards `[state]`

**Backlog items:** B115, B117, B056, B548.

**Today:** neighbour reporting and the official leaderboard are separate server concerns, but
nothing in the UI prevents mixing them.

**Change:** tag every leaderboard row with its board source and refuse a mixed view at the
server; explain protected-enterprise value at a high level in the scoring help.

**Acceptance:** a mixed query is refused with a reason; rows always carry their board.

## 4. Full item inventory

All 120 items in this theme, ordered by how many reports raised them. `Conf` is the module
attribution confidence; `low` items deserve a re-hunt during the session.

## 5. Cross-theme dependencies

- Lien status depends on warehouse receipts and storage lot identity (theme 05).
- Auction settlement depends on machinery auction paths (theme 03).
- NAV depends on power/infrastructure asset values (theme 05) and digester bookkeeping
  (theme 06).
- Rotation/service credits touch the crops theme (theme 02).

## 6. Risks

| Risk | Mitigation |
|---|---|
| NAV change alters every historical score | Compare against a golden run before/after; version the scoring change |
| Lien gate blocks a legitimate sale | Structured refusal with enabling tool plus a per-path test matrix |
| Double posting in Night settlement | Idempotency key per obligation and a replay test |
| Persisted state changes break old saves | Additive optional state with a default, as the state invariants already require |

## 7. Owner questions

1. Should optional NAV buckets without a producer be removed from the breakdown or shown as
   zero with an explanation? (Proposal: removed.)
2. Is soil-improvement compensation on leased land in scope? (Proposal: no, state it plainly.)
3. Should deferral be a real action with a persisted count, or remain an advisory? (Proposal:
   real action - the UI already shows it twice.)
4. Which date constants are authoritative for insurance deadlines - the policy record only, or
   a catalog table? (Proposal: the policy record.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B002 | scoring | settlement-nav | medium | 5 (infra-03-lane, infra-04-field-entrance +3) | Storm damage and NAV pricing come from the engine. |
| B005 | finance | settlement-nav | medium | 4 (processing-02-butter-line, processing-03-canning-line +2) | Sale gates, lien checks and NAV. |
| B012 | finance | settlement-nav | medium | 2 (equipment-06-combine-class9, equipment-08-second-grain-truck) | Auction and lien settlement are core. |
| B020 | scoring | settlement-nav | high | 2 (perennial-03-peach-orchard, perennial-05-strawberry-planting) | NAV basis versus resale is a scoring detail. |
| B1017 | finance | settlement-nav | medium | 1 (44-negotiated-sale-farmer) | Receivable risk and buyer default depend on the contract and reputation models. |
| B1049 | finance | rules-model | medium | 1 (52-land-auction-farmer) | Financing options depend on the lender system. |
| B1089 | finance | settlement-nav | medium | 1 (62-flower-specialty-contract-farmer) | Delivery scheduling and receivable posting are engine systems. |
| B1122 | finance | settlement-nav | medium | 1 (71-warehouse-receipt-collateral-farmer) | Warehouse receipt issuance and lien state are engine/state rules. |
| B1123 | finance | settlement-nav | medium | 1 (71-warehouse-receipt-collateral-farmer) | Whether the lien is hard-blocking or memo-only is a core enforcement decision; the player-facing requirement is that a pledged lot cannot settle. |
| B1124 | finance | rules-model | medium | 1 (71-warehouse-receipt-collateral-farmer) | The operating-line due day and review package are lender rules. |
| B1127 | finance | settlement-nav | medium | 1 (72-deferred-payment-fee-farmer) | Receivable booking and Night collection are finance-system rules. |
| B156 | finance | rules-model | high | 1 (contractors-13-accountant) | Whether a projection is required versus optional for the lender package is a core credit rule; the UI reflects it. |
| B159 | finance | settlement-nav | medium | 1 (contractors-14-lawyer) | Whether legal advice should feed counterparty standing or a lien guard is a core rule; the UI reflects the gate that exists. |
| B167 | finance | settlement-nav | high | 1 (contractors-17-farm-lender) | Credit pricing, covenant math, collateral valuation and the guarantee economics are engine-owned; the UX presents them faithfully. |
| B169 | finance | rules-model | medium | 1 (contractors-17-farm-lender) | Full tax and accounting depth belongs to the accountant engagement; the lender desk only consumes the projection it produces. |
| B185 | finance | settlement-nav | medium | 1 (contractors-22-equipment-dealer) | Equipment-loan pricing and settlement, and auction/relist fee rules. |
| B209 | finance | rules-model | medium | 1 (crops-03-soybean) | Nitrogen-credit accounting, rotation quality bonus and pathogen pressure in the engine. |
| B230 | finance | rules-model | medium | 1 (crops-08-canola) | The actual legume-credit predicate in the rotation logic. |
| B260 | finance | rules-model | medium | 1 (crops-15-cover-mix) | Residue decay and the per-field-year service-credit watermark are engine bookkeeping the UI can only display. |
| B289 | finance | settlement-nav | medium | 1 (equipment-01-utility-tractor-75) | Auction commission, transport and lien release are server-side settlement rules. |
| B293 | finance | settlement-nav | medium | 1 (equipment-02-row-crop-tractor-150) | Auction settlement and lien rules are server-side. |
| B297 | finance | settlement-nav | medium | 1 (equipment-03-row-crop-tractor-300) | Auction and lien settlement are server-side. |
| B319 | finance | settlement-nav | medium | 1 (equipment-09-skid-loader) | Auction settlement and lien rules are core. |
| B421 | finance | rules-model | medium | 1 (finance-01-operating-line) | Credit pricing, standing factors and covenant evaluation live in the engine. |
| B422 | finance | settlement-nav | medium | 1 (finance-01-operating-line) | Entity-specific seed evidence for interest is still thin; the UI must reconcile against the ledger, not assume. |
| B423 | finance | rules-model | medium | 1 (finance-01-operating-line) | Refinancing duplicate-id protection is shared with term loans and is a core guard. |
| B424 | finance | rules-model | medium | 1 (finance-02-term-loan) | Underwriting, interest accrual and covenant evaluation live in the engine. |
| B426 | finance | settlement-nav | medium | 1 (finance-02-term-loan) | Collateral valuation is engine-side. |
| B429 | finance | rules-model | low | 1 (finance-03-crop-insurance-policy) | Adjuster standing and fraud-fine handling are engine-side fairness rules; the UI can only report the outcome. |
| B433 | finance | rules-model | low | 1 (finance-04-option-position) | A dry-run exercise preview that does not mutate state is an engine/route dependency. |
| B434 | finance | rules-model | low | 1 (finance-05-futures-position) | Margin rates, maintenance floor and standing uplift are engine-owned; the UI only displays and previews them. |
| B435 | finance | rules-model | low | 1 (finance-05-futures-position) | The nightly mark must expose per-position P&L, margin balance and floor as structured data. |
| B439 | finance | tool-contract | low | 1 (finance-06-forward-marketing-contract) | Contract terms, fallback pricing, default and reputation effects are engine-owned; the UI can only present them. |
| B442 | finance | rules-model | low | 1 (finance-06-forward-marketing-contract) | Force majeure must be an engine decision with a structured result, not a caller label. |
| B446 | finance | settlement-nav | medium | 1 (finance-07-collateral-lien) | Lien status must be queryable per asset so badges and sale guards agree everywhere. |
| B448 | finance | settlement-nav | medium | 1 (finance-07-collateral-lien) | A structured `SALE_REQUIRES_LIEN_RELEASE` reason with an enabling tool is needed for the blocked-sale card. |
| B452 | finance | rules-model | low | 1 (finance-08-flower-enterprise-budget) | The demand cap and unsold-lot fallback must be an engine rule, not a UI guess. |
| B454 | finance | settlement-nav | high | 1 (finance-09-warehouse-receipt) | Receipt records, eligible collateral, advance rates and lien guards are engine-owned. |
| B456 | finance | tool-contract | low | 1 (finance-09-warehouse-receipt) | A structured sale-block reason with an enabling tool is needed for the blocked-sale card. |
| B459 | finance | rules-model | low | 1 (finance-10-emergency-microloan) | Caps, period rate, period length and distress eligibility are engine-owned. |
| B463 | finance | rules-model | medium | 1 (finance-10-emergency-microloan) | A second-draw guard and unique loan ids are engine rules; the UI can only surface them. |
| B464 | finance | rules-model | low | 1 (finance-11-government-direct-credit) | Product caps, eligibility, denial authority and disbursement lag are engine-owned. |
| B465 | finance | persistence-lineage | low | 1 (finance-11-government-direct-credit) | The farm-plan and cash-flow evidence must be persisted state, not free text in a tool argument. |
| B466 | finance | settlement-nav | low | 1 (finance-11-government-direct-credit) | Night disbursement must create the cash and debt posting exactly once. |
| B468 | finance | tool-contract | low | 1 (finance-11-government-direct-credit) | A structured `NOT_ELIGIBLE` reason with an enabling tool is needed for the eligibility card. |
| B469 | finance | rules-model | low | 1 (finance-13-coop-capital-call-and-default) | The call percentage, deferral cap, write-down share and standing penalties are engine-owned. |
| B471 | finance | rules-model | low | 1 (finance-13-coop-capital-call-and-default) | One authoritative call id per year is engine state; a shadow pay-now path would need removal in core. |
| B472 | finance | persistence-lineage | low | 1 (finance-13-coop-capital-call-and-default) | Deferral must be a real engine action with persisted count. |
| B473 | finance | settlement-nav | low | 1 (finance-13-coop-capital-call-and-default) | Year-boundary settlement behaviour is engine-owned; the UI can only warn. |
| B531 | finance | rules-model | medium | 1 (input-04-compost) | Amendment profiles, effect sizes, duration, stacking caps and nutrient-credit maths are engine-owned. |
| B578 | finance | rules-model | medium | 1 (land-03-hill-quarter-160) | Crop rotation credits are engine agronomy. |
| B671 | finance | settlement-nav | medium | 1 (processing-01-cheese-line) | Sale-gate enforcement across outlets, lien checks and NAV computation. |
| B686 | finance | settlement-nav | medium | 1 (program-03-eco-carbon-cover) | Credit rates, unit conversion, uncertainty math, evidence resolution, clawback percentages, NAV valuation and multi-year contract accounting are engine-owned. The UI can only display them faithfully. |
| B692 | finance | settlement-nav | medium | 1 (program-05-eco-biodiversity) | Credit rates, imagery freshness rules, evidence resolution, uncertainty, clawback percentages, NAV valuation and multi-year accounting are engine-owned. |
| B704 | finance | settlement-nav | medium | 1 (seams-03-manure-digester-power-nutrient) | Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned; the UI presents them faithfully. |
| B706 | finance | rules-model | high | 1 (seams-03-manure-digester-power-nutrient) | The lender's pledge and release authority belongs to the credit/lender system; the UI consumes its state. |
| B712 | finance | settlement-nav | high | 1 (seams-05-storage-drying-sale-grade-single-gate) | Warehouse receipts and lien state are shared with the lender system; the UI shows a blocked sale and its release path. |
| B716 | finance | settlement-nav | medium | 1 (seams-09-collateral-lien-rating-solvency) | Collateral valuation, advance rates, rating math, fee accrual, liquidation and NAV computation are engine-owned. The UI faithfully presents them and flags disagreements rather than resolving them. |
| B721 | finance | rules-model | medium | 1 (seams-10-futures-margin-night-call-solvency) | Emergency micro-credit terms belong to the credit system; the UI quotes them. |
| B872 | finance | settlement-nav | medium | 1 (03-cash-bid-weight-advice-farmer) | A real order executor that converts an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle. |
| B027 | insurance | rules-model | medium | 1 (animals-01-layer-hen) | Natural HPAI draws and control-zone enforcement are engine rules; the UX assumes the engine reports them as events with indemnity and a blocked-sale state. |
| B1113 | insurance | scheduler-night | medium | 1 (68-noncrop-insurance-claim-farmer) | Night posting of the indemnity is a finance-system behavior. |
| B1119 | insurance | scheduler-night | medium | 1 (70-revenue-protection-guarantee-farmer) | Night posting and policy year scoping are finance-system rules. |
| B138 | insurance | tool-contract | medium | 1 (contractors-07-custom-tillage) | Conservation-plan rules beyond "no-till refuses" would need core policy design. |
| B207 | insurance | rules-model | medium | 1 (crops-02-corn-early) | Insurance and prevented-planting rules; the UI can explain them but cannot invent coverage the engine does not model. |
| B428 | insurance | rules-model | medium | 1 (finance-03-crop-insurance-policy) | Legacy and live deadline dates have differed (15/137/200 versus 74/196/227); the UI must display the live policy dates only. |
| B985 | insurance | rules-model | medium | 1 (35-contract-default-appeal-farmer) | What an appeal legally restores is engine policy; the UI must describe it exactly. |
| B987 | insurance | rules-model | medium | 1 (36-roll-cancel-force-majeure-farmer) | Which events qualify as force majeure is engine policy. |
| B1043 | leases | rules-model | medium | 1 (51-structure-land-sale-farmer) | Parcel ownership, leases and transfers come from the land/lease engine. |
| B398 | leases | rules-model | medium | 1 (equipment-34-root-storage-cellar) | Cure/hold timers are currently lot-day arithmetic in the engine; exact stage transitions are engine-side. |
| B425 | leases | rules-model | medium | 1 (finance-02-term-loan) | Refinancing currently can bypass the duplicate-id guard and compound a fee; that is a core guard dependency. The UI must show the actual posted fees. |
| B447 | leases | rules-model | medium | 1 (finance-07-collateral-lien) | Release must remain payoff-gated in the engine. |
| B457 | leases | rules-model | medium | 1 (finance-09-warehouse-receipt) | Payoff and release must remain engine-gated. |
| B537 | leases | rules-model | medium | 1 (input-05-biochar) | Lease compensation for soil improvements is not modelled; the UI only states that improvements attach to the field. |
| B569 | leases | settlement-nav | medium | 1 (land-01-home-place-40) | Crop-share and flex lease settlement rules are engine rules. |
| B577 | leases | rules-model | low | 1 (land-03-hill-quarter-160) | Whether stone, compaction and slope can all be improved, and by how much, is engine design. |
| B590 | leases | rules-model | low | 1 (land-07-field-zones) | Spatial realism gating (`realism_v1`) and the bit-identical `standard` path are engine rules. |
| B593 | leases | persistence-lineage | low | 1 (land-08-field-rotation-history) | Field and zone history persistence, bounding to four seasons and the ordering invariant are server-side state. |
| B600 | leases | settlement-nav | low | 1 (land-10-conservation-easement) | Payment posting happens in the Night settlement; the UI displays it. |
| B608 | leases | rules-model | medium | 1 (manure-01-manure-pit) | A field-scout read of pit fill and days-to-full is not currently exposed; the UI uses the barn card until it is. |
| B845 | leases | settlement-nav | medium | 1 (workers-19-landlord-hansen) | Negotiation profiles, rent settlement, clawback and standing math are engine rules. The UX visualizes them. |
| B175 | programs | rules-model | medium | 1 (contractors-19-certification-auditor) | Whether the Local CSA program needs an outlet flag is a core/market question; the UI reflects the configured outlets. |
| B404 | programs | rules-model | medium | 1 (equipment-35-grain-dryer) | Dry-matter conservation and shrink rules are engine-side. |
| B681 | programs | settlement-nav | low | 1 (program-01-fsa-arc-plc) | The spot-check mechanics and rejection code, Night payment posting and once-only guards. |
| B684 | programs | scheduler-night | low | 1 (program-02-crp-conservation-reserve) | Spot-check mechanics, Night posting and once-only guards. |
| B697 | programs | rules-model | low | 1 (program-06-feed-disaster-aid) | Whether the pool is replenished is a core rule; the UI only reports the pool it is given. |
| B698 | programs | settlement-nav | low | 1 (program-07-grazing-disaster-aid) | Forage event generation, loss evaluation, rates, pools, acreage caps, posting and recovery-stacking rules are engine-owned. |
| B702 | programs | rules-model | high | 1 (program-08-eqip-cost-share) | CRP enrollment state belongs to the CRP program; the UI reads it for the conflict check. |
| B703 | programs | rules-model | medium | 1 (program-08-eqip-cost-share) | Field conservation condition is derived by the environmental systems; the UI displays it. |
| B996 | programs | persistence-lineage | medium | 1 (39-specialty-contract-farmer) | Persisted document-filing state and multi-year programme contracts depend on the core contract model. |
| B056 | scoring | rules-model | medium | 1 (animals-08-guardian-dog) | Scoring of protected-enterprise value is engine truth; the UI explains it at a high level. |
| B1032 | scoring | settlement-nav | high | 1 (48-used-equipment-sale-farmer) | Gain/loss accounting and the machinery NAV bucket come from the finance/scoring engines. |
| B1040 | scoring | settlement-nav | high | 1 (50-machine-age-condition-farmer) | The machinery NAV bucket and net-worth aggregation come from the scoring/finance engines. |
| B1044 | scoring | settlement-nav | high | 1 (51-structure-land-sale-farmer) | NAV buckets for land and structures come from the scoring engine. |
| B1053 | scoring | settlement-nav | high | 1 (53-solar-wind-electricity-farmer) | NAV treatment of energy assets and liabilities comes from scoring. |
| B1061 | scoring | settlement-nav | high | 1 (55-biogas-revenue-farmer) | NAV treatment of the digester asset comes from scoring. |
| B1065 | scoring | settlement-nav | high | 1 (56-ecosystem-credit-sale-farmer) | How credit value enters NAV comes from scoring; the UI can only display what exists. |
| B1128 | scoring | settlement-nav | high | 1 (72-deferred-payment-fee-farmer) | NAV treatment of receivables is a scoring rule. |
| B115 | scoring | rules-model | high | 1 (competitor-01-npc-hansen) | Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them. |
| B117 | scoring | rules-model | medium | 1 (competitor-02-npc-orchard) | Official-board versus neighbour reporting is a scoring-server concern; the UI cannot opt a neighbour into the board. |
| B275 | scoring | settlement-nav | medium | 1 (energy-01-solar-array) | Whether the optional power-continuity NAV bucket has a producer is a core question the UI cannot settle. |
| B279 | scoring | settlement-nav | medium | 1 (energy-02-wind-turbine) | Whether the power-continuity NAV bucket has a producer is a core question. |
| B282 | scoring | settlement-nav | medium | 1 (energy-03-biogas-digester) | NAV inclusion of the digester and digestate handling costs are core bookkeeping. |
| B286 | scoring | settlement-nav | medium | 1 (energy-04-power-export-meter) | Whether the optional power-availability NAV bucket has a producer is a core question. |
| B481 | scoring | settlement-nav | medium | 1 (infra-02-culvert) | The damage caps and NAV pricing must come from one engine authority. |
| B493 | scoring | settlement-nav | medium | 1 (infra-05-fence) | Storm damage and NAV pricing come from one authority. |
| B548 | scoring | settlement-nav | medium | 1 (input-08-crop-protection) | Residue settlement and certification consequences are engine and scoring rules. |
| B570 | scoring | settlement-nav | high | 1 (land-01-home-place-40) | The soil-quality NAV adjustment is engine scoring. |
| B585 | scoring | settlement-nav | medium | 1 (land-05-crp-ready-strip-35) | Annual payment posting and the NAV bucket live server-side; the UI can only display what the engine settles. |
| B587 | scoring | settlement-nav | high | 1 (land-06-dads-place-240) | Soil-quality NAV adjustment and bounded capital gain are server-side scoring. |
| B629 | scoring | settlement-nav | high | 1 (perennial-01-apple-orchard) | NAV basis versus removal resale is a scoring detail; the UI must show the numbers the engine actually uses. |
| B632 | scoring | settlement-nav | high | 1 (perennial-02-vineyard-grape) | NAV basis versus removal resale is a scoring detail; the UI displays the engine's numbers. |
| B635 | scoring | settlement-nav | high | 1 (perennial-04-cherry-orchard) | NAV basis versus removal resale is a scoring mismatch the UI must present honestly, not paper over. |
| B682 | scoring | persistence-lineage | high | 1 (program-01-fsa-arc-plc) | Program election persistence across years and NAV/scoring treatment. |
| B685 | scoring | persistence-lineage | high | 1 (program-02-crp-conservation-reserve) | Contract persistence over the multi-year commitment and NAV/scoring treatment. |
| B748 | scoring | settlement-nav | high | 1 (water-03-water-right-acquisition) | NAV treatment of rights is engine scoring. |
| B757 | scoring | settlement-nav | high | 1 (water-05-frost-and-winterisation) | Insurance and NAV effects of frost losses are engine scoring. |
| B794 | scoring | settlement-nav | high | 1 (workers-01-farm-owner) | Off-farm income and NAV treatment are engine scoring. |
| B795 | scoring | rules-model | medium | 1 (workers-02-foreman) | Span limits, allowlist/blocklist, review scoring and the override floor are engine rules. |
| B862 | scoring | rules-model | medium | 1 (workers-23-flower-cutting-crew) | No-show probability and reliability scoring are engine-owned; the UI shows a risk band only if it is published. |
