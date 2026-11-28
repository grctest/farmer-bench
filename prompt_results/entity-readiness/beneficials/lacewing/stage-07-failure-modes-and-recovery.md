# Stage 7 — Failure modes and recovery (`lacewing`)

**Verdict: Partially functional.** All guard paths are specific and non-destructive in code; the lot-related guard is unreachable from the public tool.

## Evidence matrix

| Case | Source symbol / code | Class | Result |
|---|---|---|---|
| Six-release cap | `beneficials.ts:141-143` → `RECORD_CAP_EXCEEDED` | source-verified | active-only; no ledger write |
| Insufficient cash | `beneficials.ts:161-163` → `INSUFFICIENT_FUNDS` | source-verified | checked before ledger |
| Insufficient inventory | `beneficials.ts:151-156` → `INSUFFICIENT_INVENTORY` | source-verified | only when caller supplies `lotId`; public schema/handler never do (BEN-02) |
| Invalid target pest / crop | `beneficials.ts:131-136` → `UNKNOWN_PRODUCT` / `INCOMPATIBLE_BENEFICIAL` | source-verified | `beneficialTargetsCrop` gate; no charge |
| Expired release | `beneficials.ts:78-87` | source-verified | simply inactive; no rejection code, no stale suppression |
| Duplicate release | `releaseBeneficials` has no duplicate guard | source-verified | a repeat call on the same day posts a *second* charge and a new id — allowed up to the cap; not a "duplicate" rejection (design note) |

## Complete trace

All rejection branches in `releaseBeneficials` return before `postLedgerEntry`/`consumeBeneficialLot`, so no cash or inventory moves. The handler echoes `{ fieldId, beneficialId }` on failure (`field-work.ts:1340`). Rejection codes are specific but the release result never returns the created `releaseId`, so the agent cannot cite it when retrying (BEN-09). No runtime probe of any rejection path.
