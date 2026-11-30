# Stage 4 — Claim

One indemnity posts via `claimPayoutCents` with coinsurance and deductible applied, and a settled-claim marker prevents a second payout on the same loss. The notice window is caller-manipulable. Evidence: **source-verified**. Finding: INS-01.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | claim tool in `insuranceToolEntries` with state-derived args |
| Reachable | Pass | active policy + documented loss + cash |
| Executed | Pass | `claimPayoutCents` (non-crop-insurance.ts:118) yields one payout |
| Effective | Partial | payout from state-derived loss but notice date from caller (INS-01) |
| Observable | Fail-as-specified | late claim does not fail closed if caller names a fresh `lossDay` |
| Settled/durable | Pass | one `cash`/`other_income` ledger posting; `settledKey` persisted |
| Repeatable | Pass | `ALREADY_FILED` on replay; claim count drives renewal premium |

## Complete trace

- **Public tool / schema:** `registry/insurance.ts` claim tool args `policyId`, `incidentId/eventId`, `lossDay` (caller), `reportedDay` (validated then ignored), `lossCents` (hint).
- **Registration / predicate:** `insuranceToolEntries` → `TOOL_REGISTRY`; `resolveNonCropLoss` must return `ok`.
- **Handler:** `registry/insurance.ts:989-1195` — `lossDay = numberArg(input,'lossDay',currentDay)` (:990), `reportedDay = currentDay` (:1045), `claimNoticeMet(lossDay, reportedDay)` (:1088), `claimPayoutCents` (:1106), ledger post (:1130-1146), `settledKey` + claim count persisted (:1160-1166).
- **Engine mutation:** `claimPayoutCents:118-141` → `deductiblePayoutCents:83` → `coinsurancePayoutCents:35`; no payout if `!noticeMet || !policyActive`.
- **Scheduler / Night:** insurance lifecycle night pass handles renewal; claim posts synchronously in the tool.
- **Persisted state / invariants:** ledger, `programsState.funds[settledKey/claimKey]`, notice `NON_CROP_CLAIM_PAID`; `invariants-insurance.ts:97` requires `claimNoticeMet === true` on paid policies.
- **Observation / alert:** result publishes `payoutCents`, `noticeMet`, `policyActive`, `lossSource`.
- **Ledger / NAV:** one balanced `cash` debit / `other_income` credit; no NAV mint.
- **Source symbols:** `registry/insurance.ts:990`, `:1045`, `:1088`, `:1106`, `:1130`; `non-crop-insurance.ts#claimNoticeMet:103`, `#claimPayoutCents:118`.
- **Evidence class:** source-verified.

## Finding

- **INS-01 (High):** derive `lossDay` from `resolveNonCropLoss`'s evidence (incident `openedYearIndex/openedDay`, event `startTick`, or asset purchase day) instead of accepting a caller value. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30: INS-01 resolved — claim notice day derives from persisted `claimLossDay`. Current symbols: `claimNoticeMet`, `noticedLossDay`, `underwriterInspection` (0 callers), `indemnityCentsFromPolicy`. Historical stage analysis above is retained.
