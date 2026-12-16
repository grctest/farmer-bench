# Stage 4 — PPE

**Verdict: partially functional.** PPE is bought, persisted and measurably reduces injury rates; quantity has an effect only up to headcount and lines do not compose.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `buy_ppe` (compliance, M/A/E) accepts `ppeId`/`ppe_id`, integer `quantity`; 7 profiles in `PPE_PROFILES` | source-verified |
| Reachable | pass | cash check `INSUFFICIENT_FUNDS`; invalid id/quantity `VALIDATION_ERROR`; line cap `RECORD_CAP_EXCEEDED` | source-verified |
| Executed | pass | `buyPPE` (`labour-compliance.ts:487`) merges into a stocked line, posts ledger | source-verified |
| Effective | partial | `ppeHazardFactor` (185) = `1 - coverage*(1-best)` with coverage = allocated/heads; allocation capped at employed headcount (`usablePPEQuantity`, 173) | source-verified |
| Observable | pass | `ppeStatus` returns eligible workers, factor, per-line quantity/allocated | source-verified |
| Settled/durable | pass | `equipment` debit / `cash` credit; cash reset from ledger; stock persists in extended systems | source-verified |

## Trace

- Tool/action/schema: `buy_ppe` (`compliance.ts:952`).
- Handler: `buyPPE`.
- Engine mutation: `ppe[]` line quantity; no per-worker assignment.
- Callers of the hazard factor: `labor-system.ts#rollInjury` (262-287), `machinery-system.ts` breakdown rolls (426-427), `registry-work-order-activation.ts` spray gate (494, 514), `compliance.ts` status (998-999), `labor.ts`/`observe.ts` reads.
- Persisted state/invariants: `MAX_PPE_LINES` = 12 distinct lines; quantity unbounded above.
- Observation/alert: hazard factor and allocation.
- Ledger/NAV: PPE cost is an `equipment` debit.
- Symbols: `PPE_PROFILES` (133), `ppeHazardFactor` (185), `usablePPEQuantity` (173).

## Notes

- LC-2: buying 50 respirators for 3 hands costs 50 × 4,500c but allocates only 3; the surplus is inert. `usefulQuantity` in the result reports the headcount cap, which mitigates but does not prevent the waste.
- LC-3: only the strongest line is applied; adding gloves beside a respirator changes nothing. This is documented in the helper but not surfaced in `ppeStatus`.
- `sprayPPEStocked` requires `applicator_respirator` for a spray order; this is a real hard gate (`registry-work-order-activation.ts:514`).
