# Stage 3 - Rating event

`applyCreditRatingEvent` persists a downgrade or upgrade from the current
persisted rating; callers never supply a rating.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Ladder | A, B, C, D; damaging events step down one, positive events up one | source-verified `src/farmbench/engine/credit.ts:478-540` |
| Persisted authority | `applyCreditRatingEvent` rewrites one `credit_rating:` marker | source-verified `credit.ts:511-532` |
| Read authority | `creditRatingFromApplications` | source-verified `credit.ts:457-476` |
| Product gate | rating D -> `NO_NEW_CREDIT`; some products need B | source-verified `credit.ts:651-680` |
| Request path | `request_credit` refuses via `creditProductAvailable` | source-verified `src/farmbench/tools/registry/finance-credit.ts:305-330` |
| Default memory | `recordLoanDefaultConsequences` = rating event + reputation hit | source-verified `credit.ts:534-548` |
| Distress caller | `applyOverdraftDistress` applies the `overdraft` event | source-verified `credit.ts:579-649` |
| Observation | `get_lender_status` shows the rating | source-verified `src/farmbench/tools/registry/finance.ts:1330-1360` |

## Trace

A damaging event (missed lease payment, overdraft, returned payment, defaulted
loan) calls `applyCreditRatingEvent` or the equivalent persisted write; the
marker is replaced in `programsState.applications`; later `request_credit`
underwriting reads it through `creditProductAvailable` and refuses D-rated
new credit.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - a default or overdraft event.
- Executed: **pass** - one marker, no caller rating.
- Effective: **pass** - D blocks new credit products.
- Observable: **pass** - status readout.
- Durable: **pass** - marker persists across ticks and years.
