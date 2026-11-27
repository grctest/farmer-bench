# Stage 3: Rent and renegotiation — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — day-1/215 installments and flex/crop-share exclusion are correct; shortfall handling posts full rent without receivable.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Day 1/215 installments | `leaseRentDueToday` `lease-engine.ts:334-347`; `leaseRentNight` `obligations-night.ts:282-352` with `clock.day===1||215` `:294` | source-verified | pass |
| Flex/crop-share excluded from ordinary rent | `payableLeaseInstallmentCents` `lease-engine.ts:354-364` returns 0 for flex/crop_share `:361` | source-verified | pass |
| Renegotiation offers | `renegotiateLeaseRent` `lease-engine.ts:899+`; public `request_rent_renegotiation` → `land-auctions.ts:634`; `leaseImprovementCompensationCents` `:578` | source-verified | pass |
| Parcel rent synchronization on renewal | `renewLeasesOnNoticeDay` `lease-engine.ts:1250-1255` updates `parcel.annualRentCents` | source-verified | pass |
| Shortfall handling | `paymentShortfallCents` `obligations-night.ts:299`; reputation -4 once via application key `:310-329`; full `amount` still posted `:331-352`, no receivable | source-verified | gap (F4) |

## Complete trace
- **Night ordering**: `createFinanceSystem` calls `leaseRentNight` at `finance-system.ts:128` before `settlementSweepsNight` `:143` (crop-share/renewal).
- **Ledger**: rent debit/cash credit once per due day (no repeated application).
