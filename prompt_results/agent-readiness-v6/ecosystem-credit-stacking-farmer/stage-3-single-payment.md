# Stage 3 — Single payment

**Verdict:** Fully functional. Each verified program-year pays once from state credits with no caller price and no cross-program duplicate in the state path.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Per-year dedupe | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear:300-308` returns record unchanged when `lastVerificationYearIndex === yearIndex` | source-verified | pass |
| State-derived payment | `ecosystem-markets.ts#ecosystemCreditPaymentCents`; `verifyEcosystemCreditsFromState` uses state uncertainty | source-verified | pass |
| Settlement tool | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** verify/settle each registered once; no caller price argument; requires verified record and real program.
- **Executed:** settlement posts `settlementQuoteCents` from the verified record through `advanced-systems.ts`.
- **Effective:** one payment per program-year; credits derived from acres/years/rate and measurement uncertainty, not caller input.
- **Observable/recoverable:** already-verified reason disclosed; no double charge.
- **Settled/durable:** `note:'credits settled'` gates NAV carry.
- **Repeatable/economical:** second season pays again only after fresh verification; no cross-program duplicate in the state path. The cross-program **evidence** exploit is F101-01, not a payment defect.
- No new finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `requiredActionsForPractice`, `verifyEcosystemCreditsFromState`, `certificationEvidenceCorroborated`, `recordLoanDefaultConsequences`. Historical stage analysis above is retained.
