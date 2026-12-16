# Stage 4: Payment computation

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | No tool sets the rental; `crpAnnualPaymentCents` is an engine helper | `calibrated-finance.ts:416` |
| Reachable | Night pass only | `transfers-night.ts:349` |
| Executed | `crpRentalNight` pays each enrolled parcel on the October sweep (or legacy day 200) | `transfers-night.ts:360-443` |
| Effective | `min(remainingCap, crpAnnualPaymentCents(parcel.acres))`; per-parcel and farm-wide caps | `transfers-night.ts:420-425` |
| Observable | Ledger memo `CRP rental <parcelId>`; breach notice | `transfers-night.ts:429`, `:406-415` |
| Settled | Cash debit / `gov_payments` credit, once key `${paidKey}:${parcelId}` | `transfers-night.ts:426-443` |
| Repeatable | `crp_paid:<year>` marker short-circuits the whole sweep | `transfers-night.ts:358-359` |

## Trace and notes

- Rate is the band midpoint 26,750c/acre (`crpRentalCentsPerAcre`, `calibrated-finance.ts:385-390`), capped at 5,000,000c per parcel and per year.
- `postFsaArcPlc` filters `arc_plc:` only (`programs.ts:1494-1503`), so CRP cash cannot post through the FSA path.
- Leased parcels without an active `CRP_COVER` restriction are skipped, not paid (`transfers-night.ts:372-378`).
- The cap is enforced by decrementing `remainingCapCents` across parcels, so a multi-parcel enrollment cannot exceed the annual cap.

Findings: none.
