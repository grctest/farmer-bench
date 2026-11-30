# Stage 11 — Failure modes

## Claim under audit

Are a cash mint from donation, double-sale of a lot, unsafe/untraceable acceptance, replayed standing and capacity breach all real guarded failures with actionable recovery?

## Evidence matrix

| Failure | Evidence class | Observation |
|---|---|---|
| Cash mint from donation | source-verified | product gift posts no receivable (`commitDonation`); **sale tool can mint cash to food bank (FB-01)** |
| Double-sale / double-dispose | source-verified | inventory quantity check + transferId replay guard |
| Unsafe/untraceable lot accepted | source-verified | `lotConsumptionBlock` rejects; no mutation |
| Replayed standing gain | source-verified | `DUPLICATE_DONATION` at `community.ts:198-207` |
| Capacity breach | source-verified | product cap enforced; **cash cap bypassed (FB-02)** |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | replayed gift | engine-derived id | no second receipt/gain | n/a | receipts survive tick | `DUPLICATE_DONATION` | no cash | `community.ts#deriveDonationTransferId`, `:198-207` | source-verified |
| Guard | unsafe lot | safety gate | clean reject | n/a | lot intact | block code | no standing | `food-safety.ts#lotConsumptionBlock` | source-verified |
| Gap | sale to food bank | no kind gate | cash posted | n/a | — | — | minted cash | `community.ts:720-829` | source-verified (gap) |
| Gap | large cash gift | no cap | +≤12 standing | n/a | receipt | — | uncapped standing | `community.ts:1338-1366` | source-verified (gap) |

## Verdict

**Partially functional.** Four of five guard paths fail safely; the cash-mint boundary and cash capacity paths remain open (**FB-01/FB-02**). Runtime not re-probed.

## Regression scenarios

Positive: rejected unsafe/replayed/over-capacity attempts leave cash, inventory and standing unchanged. Negative: each stale gap must fail a test after its fix.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
