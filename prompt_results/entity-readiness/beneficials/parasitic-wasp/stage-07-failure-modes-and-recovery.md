# Stage 7 — Failure modes and recovery (`parasitic_wasp`)

**Verdict: Partially functional.**

## Evidence matrix

| Case | Source symbol / code | Class | Result |
|---|---|---|---|
| Cap | `beneficials.ts:141-143` → `RECORD_CAP_EXCEEDED` | source-verified | active-only; no write |
| Insufficient cash | `beneficials.ts:161-163` → `INSUFFICIENT_FUNDS` | source-verified | pre-ledger guard |
| Insufficient inventory | `beneficials.ts:151-156` → `INSUFFICIENT_INVENTORY` | source-verified | unreachable from public tool (BEN-02) |
| Invalid product / crop | `beneficials.ts:131-136` → `UNKNOWN_PRODUCT`/`INCOMPATIBLE_BENEFICIAL` | source-verified | `beneficialTargetsCrop`; no charge |
| Expired release | `beneficials.ts:78-87` | source-verified | inactive; no stale suppression |
| Duplicate release | no duplicate guard in `releaseBeneficials` | source-verified | repeat same-day call posts a second charge up to cap (design note) |

## Complete trace

All rejection branches return before ledger/inventory writes; handler echoes `{fieldId, beneficialId}` on failure (`field-work.ts:1340`). No `releaseId` in the result to cite on retry (BEN-09). No runtime probe.
