# Stage 2 — Purity gates

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `IP_ISOLATION_REQUIRED_M` and `REFUGE_REQUIRED_PCT` gate isolation and refuge; a breach downgrades or blocks the lot.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | specialty sample/delivery tools; input market refuge checks | source-verified |
| Reachable | Yes | programme terms expose required metres and refuge share (`src/farmbench/engine/specialty-contracts.ts:306`, `413`) | source-verified |
| Executed | Yes | `refugeComplianceMet` (`specialty-contracts.ts:416`) called in `input-market.ts:382`, `1305`, and terms check at `1254`; isolation compared at `markets-specialty.ts:747` | source-verified |
| Effective | Partially | isolation is a delivery-time check, not a planting gate (SP-04); refuge is checked against published terms | source-verified |
| Observable/recoverable | Yes | sample response reports `isolationRequiredM` and `met` (`markets-specialty.ts:737-747`) | source-verified |
| Settled/durable | Yes | failed lots settle at the failed-lot price (`identityPreservedSettlementCents`, `specialty-contracts.ts:361-380`) | source-verified |
| Repeatable/economical | Yes | purity/off-type tolerance re-evaluated per sample (`offTypeToleranceMet`, line 319) | source-verified |

## Stage trace

- Tool/action: specialty contract sample/settle; input purchase with refuge.
- Handler: `isolationComplianceMet`-style distance check; `refugeComplianceMet`.
- Engine mutation: lot spec pass/fail, premium or discount.
- Scheduler/Night: n/a.
- Persisted state/invariants: signed contract records (`assertCertifications`).
- Observation/alert: sample response fields.
- Ledger/NAV: premium vs failed-lot discount settlement.

## Notes

The purity arithmetic is sound (`offTypePctFromSeedPurity`, `offTypeToleranceMet`, `failedLotPriceCents`). The gap is enforcement timing: a breach is discovered after the crop is grown, so the agent bears a full season of cost before the gate fires. That is a recoverability concern, not a money mint.

**Result: partially functional.**
