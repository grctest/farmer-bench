# Stage 3 — Rent (installment schedules, rent-due settlement, improvement compensation)

## Intended behavior

Rent should be a real, dated cash obligation: two installments on the canonical days, posted at Night through the double-entry ledger, and adjustable when a renegotiation or improvement-compensation term applies. `lat.md/finance#Ledger` requires balanced postings through `postLedgerEntry`; `lat.md/finance#Obligations, tax, and bankruptcy` and `lat.md/land-water#Leases` pin lease rent into the payable wall and name `leaseInstallments`, `leaseRentDueToday` and `leaseImprovementCompensationCents` as the mechanics. Tenant NAV must carry unpaid contracted rent (`lat.md/scoring#NAV and outcomes`).

## What works now

- Schedules are real and even: `leaseInstallments` splits an annual total into two equal halves (`src/farmbench/engine/lease-shared.ts:11-19`); `splitLeaseRent` uses it for even totals and a floor/ceil split for odd ones (`src/farmbench/engine/lease-engine.ts:90-104`). `LEASE_INSTALLMENT_DAYS = [1, 215]` and `leaseRentDueToday` returns the amount due on either day (`lease-engine.ts:18`, `:196-209`).
- Fixed rent is actually charged: `leaseRentNight` posts `rent` debit / `cash` credit on days 1 and 215 using `payableLeaseInstallmentCents` (`src/farmbench/engine/finance/obligations-night.ts:278-330`, `lease-engine.ts:216-226`); the guard returns 0 for flex/crop-share and for non-positive amounts, so the night no longer throws on a zero-rent lease (P1, F1 fixed).
- Renegotiation is functional: `renegotiateLeaseRent` prices a request inside a ±10% band around a cycle-and-score-adjusted fair rent (`lease-engine.ts:761-834`). Seed 1 accepted 4,200,000¢ against 4,480,000¢ current and updated the agreement's rent/installments/parcel rent and `lastRenegotiated*` fields; 3,200,000¢ was refused `BELOW_FLOOR` (P9). `negotiate_lease` additionally grants up to a 5% standing discount (`src/farmbench/tools/registry/community.ts:511-630`).
- Tenant NAV counts unpaid contracted rent for fixed/grazing leases via `remainingContractedLeaseRentCents` folded into `outstandingObligationsCents` (`src/farmbench/engine/scoring.ts:580-617`, `lease-engine.ts:232-250`).
- Empty-argument leases are rejected up front: `create_lease {}` → `VALIDATION_ERROR` (P2), and `lease_pasture` rejects a non-positive quote (`src/farmbench/tools/registry/leases.ts:457-463`).

## What is broken / missing now

1. **Phantom base-rent payables (F5, High).** `upcomingObligationItems` emits installments for flex and crop-share leases (`obligations-night.ts:181-200`) that `leaseRentNight` never posts (`:291-294`) and NAV never counts (`scoring.ts:591-615`). Seed 1 showed 1,620,000¢ and 1,200,000¢ of such payables (P6). Rent scheduling for the persona's two signature structures is therefore inconsistent across the payable wall, `Observation.cashFlow`, deadlines, and the ledger.
2. **Improvement compensation has no reachable path (F9, Medium).** `leaseImprovementCompensationCents` computes `cost × min(1, yearsRemaining/usefulLifeYears)` (`lease-engine.ts:440-459`; P11 returns 300,000¢ for 1,000,000¢ / 10y / 3y) but has **zero callers**. Likewise `leaseEarlyTerminationCents` (`lease-engine.ts:413-437`) is never called. Stage 3's "improvement-compensation adjustments" are therefore purely notional: a tenant cannot book compensation for improvements when terminating or renewing, and cannot recover prepaid rent on early exit.
3. **The 14-day renegotiation decision window is inert (F13, Medium).** `expireRentRenegotiations` only acts on `status === 'pending'` (`lease-engine.ts:1111-1134`, `RENT_RENEGOTIATION_EXPIRY_DAYS = 14` at `:837`) and is wired from `financial-lifecycle.ts:331`, but both `request_rent_renegotiation` (`land-auctions.ts:506-516`) and `negotiate_lease` (`community.ts:533-613`) store only `accepted` or `refused` states. The `pending` object in `community.ts:534-542` never reaches state, so no renegotiation can ever expire.
4. **Day constants are duplicated (F6, Low).** Days 1, 215 and 185 appear in `lease-engine.ts:15-18`, `leases.ts:14-16`, `obligations-night.ts:290`, and `lease-shared.ts` defaults, so changing the rent schedule requires several edits.

## Exact fixes

- **F5:** align `upcomingObligationItems` with `payableLeaseInstallmentCents` by skipping `flex`/`crop_share` agreements (or representing them as a single scheduled share placeholder); add a regression test comparing payable-wall totals with actual Night postings.
- **F9:** expose improvement compensation and early-termination refunds through a tool (e.g. an `action:'settle_improvements'` variant on `terminate_lease` or a dedicated lease-settlement tool) that calls `leaseImprovementCompensationCents` / `leaseEarlyTerminationCents` and posts a balanced ledger entry; require a recorded improvement cost in state so it cannot be caller-fabricated.
- **F13:** keep `negotiate_lease` requests as `pending` in state with a `decidedByDay`, let `expireRentRenegotiations` move them to `expired`, and have a Night pass apply any accepted terms; or delete the expiry helper and constant if instant decisions are the intended contract.
- **F6:** centralize `LEASE_NOTICE_DAY`, `LEASE_INSTALLMENT_DAYS`, `LEASE_TERM_START_DAY` and `LEASE_TERM_END_DAY` in `lease-shared.ts` and import them everywhere (including `leases.ts` and `obligations-night.ts`).
- Keep the positive-rent guards at `lease-engine.ts:216-226` and `obligations-night.ts:292-294`; F1 is fixed and should not regress.
