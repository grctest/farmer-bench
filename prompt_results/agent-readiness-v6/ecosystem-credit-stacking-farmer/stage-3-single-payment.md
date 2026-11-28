# Stage 3 — Single payment

**Verdict:** Fully functional. Each verified program-year pays once from state credits with no caller price and no cross-program duplicate in the state path.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Per-year dedupe | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear:306-308` returns the record unchanged when `lastVerificationYearIndex === yearIndex` | source-verified | pass |
| State-derived payment | `ecosystem-markets.ts#ecosystemCreditPaymentCents:563`; `verifyEcosystemCreditsFromState:371-382` uses state uncertainty | source-verified | pass |
| Settlement tool | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries:1596` | source-verified | pass |

## Complete trace

- **Exposed:** verify/settle each registered once; no caller price argument in the schema.
- **Reachable:** requires a verified record and real program.
- **Executed:** settlement posts `settlementQuoteCents` from the verified record through `advanced-systems.ts:1627`.
- **Effective:** one payment per program-year; credits derived from acres/years/rate and measurement uncertainty, not caller input.
- **Observable/recoverable:** already-verified reason disclosed; no double charge.
- **Settled/durable:** `note:'credits settled'` gates NAV carry (`ecosystemCreditsNavCents:391-408`).
- **Repeatable/economical:** second season pays again only after fresh verification; no cross-program duplicate was found in the state path. The cross-program **evidence** exploit is F101-01, not a payment-path defect.
- No new finding in this stage.
