# Stage 6 — Rent settlement and standing in NAV

## Scope

Rent — fixed cash, flex, crop-share, grazing — posts once through `postLedgerEntry`, settles via
cash or receivables, and is included in NAV and `scoreFarmRun`; landlord standing is reflected in
NAV; a rent obligation cannot be paid twice or skipped without consequence.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `leaseRentNight` (`obligations-night.ts:393`) runs in the Night finance chain | source-verified | pass |
| Executed — fixed/grazing | `payableLeaseInstallmentCents` returns the day-1 and day-215 installments; `postOnceKeyedLedgerEntry` uses `settlement:lease-rent:<leaseId>:<year>:<day>` | source-verified | pass |
| Executed — partial payment | `paymentShortfallCents` splits covered/uncov; covered posts `rent` debit / `cash` credit; uncovered calls `postUncoveredObligation('rent', …)` → `accounts_payable` | source-verified | pass |
| Executed — late standing | shortfall docks the resolved landlord `-4` once per lease/day via `lease:<id>:late:<year>:<day>` application key | source-verified | pass |
| Executed — flex | `settleDueCropShare` flex branch: computes from persisted `cropshare_<id>_revenueCents`/trigger/bonus, then `Math.max(settlement, agreement.annualRentCents)`; posts `rent`/`cash` | source-verified | pass, one-sided |
| Executed — crop-share | 50/50 share of the delivered graded lot: `sellSpotLot` for the bushels then posts the landlord half to `rent`/`cash` | source-verified | pass |
| Effective — obligation enforced | fixed/grazing are charged by the Night sweep even if the agent is passive | source-verified | pass |
| Effective — obligation skip | flex/crop-share pay **zero** unless the agent calls `settle_crop_share`; no omission notice or standing dock | source-verified | **fail (LL-C2)** |
| Effective — duplicate | a second `settle_crop_share` call creates a new `CS-…` scheduled item and settles again (no per-lease/year key) | source-verified | **fail (LL-C2)** |
| Settled — NAV | rent debits `rent` (P&L), reduces `cash`; NAV derives from the ledger; `scoreFarmRun` uses the same `computeDetailedNav` | source-verified | pass |
| Settled — standing in NAV | `landlordStandingCents = (landlordScore − 50) × 400` included in `environmentalQualityBreakdown.totalCents` and NAV (`scoring.ts:685,767,1025`) | source-verified | pass |
| Observable | `get_upcoming_obligations`/`Observation.cashFlow` include lease rent via `postUncoveredObligation` + `remainingContractedLeaseRentCents`; `get_lease_status` publishes pending share settlements | source-verified | pass |
| Repeatable | once keys prevent a replayed Night from double-posting fixed rent | source-verified | pass |

## Complete trace

1. `runTick` → Night → `finance-system` → `lending-night` → `settleDueCropShare`,
   `renewLeasesOnNoticeDay`.
2. `leaseRentNight` → `expireRentRenegotiationsForState` → loop agreements → `payableLeaseInstallmentCents`
   → `paymentShortfallCents` → `postOnceKeyedLedgerEntry` / `postUncoveredObligation`.
3. `settleDueCropShare` → `settleCropShareSchedule` → `sellSpotLot` (graded, engine price) +
   `cropShareSettlement` → `applyEffects` post to `rent`/`cash` → `closeCropShareSchedule`.
4. `computeDetailedNav` → `environmentalQualityBreakdown` (landlordStandingCents) → `scoreFarmRun`.
5. `assertStateInvariants` → `assertLeaseRentObligations` (positive two installments) +
   `assertLedgerBalanced` + uniqueness.

## Findings

- LL-C2 (Critical): crop-share/flex rent is optional and duplicable; no per-lease-year authority.
- LL-H4: repeated renegotiation can drive rent down; not enforced once per year.
- LL-H3: `terminate_lease` stops future rent with no settlement.
- LL-L3: breach notice code naming.

## Status

**Partially functional** — fixed and grazing rent is correct, once-keyed, receipted into cash/AP and
priced into NAV, and landlord standing reaches NAV; flex and crop-share obligations are not
enforced and can be duplicated. Evidence: source-verified.
