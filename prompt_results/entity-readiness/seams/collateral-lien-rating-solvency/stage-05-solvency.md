# Stage 5 — Solvency

Verifies overdraft distress and the NAV basis agree on one terminal outcome with no free cash.

| Claim | Evidence | Class |
|---|---|---|
| Distress gate | `engine/credit.ts#applyOverdraftDistress:529-543` requires cash<0, debt at line, and `negativeCashDays >= 3` | source-verified |
| Fee posting | `:544-568` posts 10,000¢ debit `fines` / credit `cash`, recomputing cash from the ledger | source-verified |
| Fee repeats nightly | no once-per-event marker on `applyOverdraftDistress`; `lending-night.ts:165` calls it every night while distressed — CLN-01 | source-verified |
| Rating persisted once | `:569-576` overwrites a single `CREDIT_RATING_PREFIX` marker (idempotent) | source-verified |
| NAV/bankruptcy basis | `computeNav`, `bankruptcyReason` and `lat.md/scoring.md` share the ledger cash/asset basis | source-verified, committed-artifact |
| No cash mint | every distress fee has a balanced contra (`fines` debit, `cash` credit) | source-verified |

**Trace:** negative cash → distress fee + rating → ledger cash → NAV → terminal outcome. Fee is balanced but repeats.
**Verdict:** PARTIAL — CLN-01.
