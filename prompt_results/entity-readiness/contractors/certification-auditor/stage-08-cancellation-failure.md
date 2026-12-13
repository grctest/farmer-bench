# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Functional.** Lapse, failed audit and suspension have defined outcomes and reinstatement is the recovery path.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Expiry is derived from `expiresAt` | `certificationStatus:94-99` | source-verified |
| Suspension is derived with a bounded end day | `:85-93`; `suspendCertification` sets the end | source-verified |
| Reinstatement requires a suspended status | `registry/compliance.ts:1104-1125` (`VALIDATION_ERROR` otherwise) | source-verified |
| Reinstatement requires cash for the fee | `:1126-1139` (`INSUFFICIENT_FUNDS` with enabling tool) | source-verified |
| A failed path cannot mint a premium | premium requires status `certified` and complete records | source-verified |
| A suspension cannot be cleared without the fee or a lapsed term | `reinstate_certification` posts the fee; `certificationStatus` lapses on its own | source-verified |
| An unknown application is a specific error | `registry/compliance.ts:1058-1064` (`NOT_FOUND`) | source-verified |
| A charge with no certificate is possible only through the confirmed unreachable path | `apply_certification` `CONFIRM_REQUIRED` then `confirm:true` | source-verified |

## Trace

Audit failure -> suspend (365d) -> premium 0 -> reinstate (fee) -> certified -> later audit can suspend again. Expiry -> no premium.

## Notes

- Confirming an unreachable multi-year program charges the fee with no in-run certificate; that is explicit and warned, not silent.
