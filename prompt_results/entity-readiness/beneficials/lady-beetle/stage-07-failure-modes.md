# Stage 7 - Failure modes and recovery

**Verdict: Partial** (source-verified). Every documented failure is rejected before any charge and leaves state untouched, but several are underspecified for recovery and one silent trap is not a rejection at all.

## Evidence matrix

| Failure | Code path | Specific? | Non-destructive? | Recoverable? | Class |
|---|---|---|---|---|---|
| Six active releases | `beneficials.ts` lines 149-154 -> `RECORD_CAP_EXCEEDED`; tool data `{fieldId, beneficialId}` (`field-work.ts` line 1796) | Partly: no active count, no earliest expiry, no cap value | Yes (before ledger) | Yes: wait for expiry; scouting shows days remaining | source-verified |
| Insufficient cash | lines 172-174 -> `INSUFFICIENT_FUNDS`, canonicalized to `INSUFFICIENT_CASH` (`src/farmbench/tools/tool-codes.ts` line 67) | Partly: no shortfall amount | Yes | Yes: sell/earn | source-verified |
| Insufficient inventory | lines 162-167 -> `INSUFFICIENT_INVENTORY` | No: no lot id, no reason, and a zero-quantity lot triggers it | Yes | Trapped: the stale zero lot keeps matching (BEN-H1) | source-verified |
| Invalid beneficial id | tool lines 1738-1740 -> `UNKNOWN_PRODUCT` with `{beneficialId}` | Yes | Yes | Yes: catalogue lists ids | source-verified |
| Crop with no targeted guild | `beneficialTargetsCrop` -> `INCOMPATIBLE_BENEFICIAL` | Yes (domain code registered, `tool-codes.ts` line 272) | Yes | Yes: choose a host crop | source-verified |
| No crop stand | `NO_ACTIVE_CROP` | Yes | Yes | Yes: plant first | source-verified |
| Duplicate same-day release | tool lines 1745-1759 -> `PRECONDITION_FAILED` with `code: DUPLICATE_RELEASE`, `reason` | Yes | Yes | Yes: next day | source-verified |
| Expired release | not an action input; expired records are filtered from active views and settlement | n/a | n/a | Re-release is allowed (cap freed) | source-verified |
| Release in a non-susceptible stage (e.g. `grain_fill`) | **accepted and charged**; settlement narrows the target away -> suppression 1 | n/a | No (money spent for no effect) | No recovery; the fee is not refunded | source-verified |

## Trace

- **Tool/schema:** `release_beneficials`.
- **Registration/availability predicate:** phase `M/A/E` only; no state predicate (so refusals are handler-level).
- **Handler:** `field-work.ts#release_beneficials`; engine `beneficials.ts#releaseBeneficials`.
- **Engine mutation:** none on any rejection (original state returned).
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** no partial writes; the dispatcher commits only the returned replacement state.
- **Observation:** codes are agent-visible; `toolStatusForCode` maps them to `rejected`.
- **Ledger/NAV settlement:** none on rejection.
- **Exact source symbol:** `releaseBeneficials` guard chain, `beneficialTargetsCrop`, `beneficialReleasedToday`.
- **Evidence class:** source-verified.

## Findings

- **BEN-H1 (High):** the inventory rejection is neither specific nor recoverable while a zero-quantity lot shadows the product.
- **BEN-M3 (Medium):** an overlapping release of the same beneficial on a later day is accepted at full price while suppression takes the strongest active release; no rejection, no marginal-days disclosure, and the cap is consumed.
- **BEN-M2 (Medium):** no stage/window guard on the target pest.
- Rejections that are already good: duplicate same-day, incompatible crop, no crop, unknown id, insufficient cash, cap - all before any ledger or inventory write.
