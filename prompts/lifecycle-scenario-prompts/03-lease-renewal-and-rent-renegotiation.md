# Prompt: The lease-renewal and rent-renegotiation farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a tenant farmer renegotiates rent with a landlord, faces the renewal/notice deadline, and has to keep the parcel or lose it**. The purpose is to find out whether the rent-renegotiation and lease-renewal loop works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Leases` — lease terms, rent installments, crop-share settlement, notice deadlines, renewal and renegotiation.
- `lat.md/land-water.md#Parcels and ownership` — parcel tenure and ownership routes.
- `lat.md/community-welfare.md#Community standing` — the landlord relationship and standing consequences.
- `lat.md/finance-night.md#Tax and obligations` — rent installments and the obligation wall.
- `lat.md/land-water.md#Reconsidered land enterprises` — competing land uses that can change the landlord's alternatives.

From these documents first, understand who decides a rent renegotiation, how notice and renewal work, and what the landlord can and cannot see.

## 2. Adopt the persona

Adopt the perspective of an AI agent tenant farmer on a lease that is up for renewal or a rent reset. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Request a rent renegotiation, respond to a landlord proposal, file or withhold a notice, settle the resulting rent, and see what happens if the notice is missed. Record the actual accepted rent, installments and standing changes.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real ledger/lease/standing effect, not a notice-only result):

1. **Orientation** — does `get_lease_status` expose current term, annual rent, installment days, notice deadline, renewal state and landlord standing?
2. **Request a renegotiation** — does `request_rent_renegotiation` open a real negotiation tied to the lease and landlord rather than accepting a caller-shaped decision?
3. **Discovery of the counterparty's offer** — is the landlord's counter/offer visible and is the hidden reservation price kept private?
4. **Decision** — does `decide_rent_renegotiation` apply the accepted/countered rent with a clear accept/reject/counter outcome?
5. **Settled rent** — does `settle_negotiated_lease` (and the lease engine's rent schedule) adopt the accepted rent for the correct future installments without rewriting past payments?
6. **Notice and renewal** — do `give_lease_notice` / `terminate_lease` honour `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay` and `leaseRenews`, including the consequence of a missed notice?
7. **Rent settlement** — do `leaseRentDueToday`, `leaseInstallments` and crop-share/flex settlement pay the correct amount to the correct landlord account?
8. **Standing and re-bid** — does the negotiation change landlord standing, and if the parcel is lost, can the agent find/auction a replacement (`bid_on_land_auction`)?
9. **Guard against self-dealing** — can the same caller both request and decide a renegotiation, stack multiple renegotiations, or re-price rent indefinitely?
10. **Evidence** — does a fixed-seed renegotiation/renewal exercise show the accepted rent, deadline and standing effects, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the renegotiation and renewal helpers are wired and whether the decision authority is real. Specifically verify:

- `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`, `#renewLeasesOnNoticeDay`, `#leaseRenews`, `#leaseRentDueToday`, `#cropShareSettlementCents`, `#pendingLeaseSettlements`
- `src/farmbench/engine/lease-shared.ts#leaseInstallments`, `#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`
- `src/farmbench/tools/registry/land-auctions.ts` (`request_rent_renegotiation`, `decide_rent_renegotiation`)
- `src/farmbench/tools/registry/leases.ts` (`settle_negotiated_lease`, `give_lease_notice`, `terminate_lease`, `get_lease_status`, `create_lease`)
- Confirm the caller cannot decide their own renegotiation, that the accepted rent is persisted rather than caller-supplied, and that a missed notice repeats on the documented recurrence day.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on lease renewal, rent renegotiation and the notice deadline. Do not audit crop/agronomy mechanics beyond what the lease settlement touches. Do not weaken a guard or inflate a compensation; report the gap instead. Expected rejections (no pending request, missed deadline) are successful outcomes; a self-approved rent cut is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/lease-renewal-and-rent-renegotiation/` under `prompt_results/`. Within it create markdown documents mapping each stage of the lease-renewal loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed lease exercise showing the observed result.
