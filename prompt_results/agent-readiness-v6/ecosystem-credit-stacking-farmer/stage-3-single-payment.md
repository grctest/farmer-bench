# Stage 3 - Single payment

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `settle_ecosystem_credits` (`advanced-systems.ts:1790`) and Night auto-settle | source-verified |
| Reachable | Pass | record must be `verified` (`1804-1806`) | source-verified |
| Executed | Pass | `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:761`) | source-verified |
| Effective | Pass | price from `program.credit_price_cents`, no caller price (`768`) | source-verified |
| Observable/recoverable | Pass | `NOT_VERIFIED`, `ALREADY_SETTLED`, `NOTHING_TO_SETTLE`, `UNKNOWN_PROGRAM` | source-verified |
| Settled/durable | Pass | manual settle checks `note === 'credits settled'` (`1807-1809`); Night checks `ecosystemCreditsSettled` (`359-365`) | source-verified |
| Repeatable | Pass | cross-program duplicate blocked by `ecosystemStackingConflict` (`534-547`) | source-verified |

## Trace

- **Tool/schema:** `settle_ecosystem_credits` (`recordId`).
- **Registration/availability:** `advancedSystemsToolEntries`.
- **Handler:** `settleEcosystemTool`.
- **Engine mutation:** `verifyEcosystemCreditsForYear` returns the record unchanged when `lastVerificationYearIndex === yearIndex` (`466-468`), so a second verify cannot raise credits.
- **Scheduler/Night:** `expireEcosystemRecordsForState` settles the quote at term end (`ecosystem-markets.ts:683-727`).
- **Persisted state/invariants:** `settledYearIndex`, `settledDay`, `note`, `creditsIssued`.
- **Observation/alert:** `ECOSYSTEM_CREDITS_SETTLED` notice.
- **Ledger/NAV:** settlement `cash`/`other_income` once (`1828-1844`); NAV excludes settled records (`ecosystem-markets.ts:585-589`).
- **Source symbols:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`, `#verifyEcosystemCreditsForYear`, `#ecosystemCreditsSettled`.
- **Evidence class:** source-verified.

Manual settlement writes only `note: 'credits settled'`, which the Night guard and NAV filter both recognise, so a manual settle followed by term expiry cannot pay twice. Fully functional.
