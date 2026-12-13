# Stage 7 - Failure modes and recovery

Question: for a missing counterparty key, an out-of-range standing, a blocked sale on low standing, a missed lease notice and a caller-forged band, is each rejection specific, non-destructive and recoverable?

## Verdict

Partially functional. Missing-key, out-of-range and forged-band behaviour is safe. The missed-lease-notice path has no regulator consequence and no working filing tool, and a low regulator standing never blocks (it only discounts), so there is no "blocked sale" recovery path to verify.

## Evidence matrix

| Failure mode | Authority / exact symbol | Evidence class | Observed behaviour |
| --- | --- | --- | --- |
| Missing counterparty key | `reputation.ts#getCounterpartyReputation` lines 144-155 (`?? defaultCounterpartyReputation()`); `adjustReputation` lines 252-260 builds from `?? {}`; `invariants-community.ts#assertReputation` line 198 returns when `reputation` is undefined | source-verified | Tolerated: neutral 50, no crash, record created on first write |
| Out-of-range standing on write | `reputation.ts#adjustReputation` line 238 clamps via `clampScore` (0..100, non-finite -> 50) | source-verified | Clamped, non-destructive |
| Out-of-range standing persisted | `invariants-community.ts#assertReputation` lines 206-227 rejects score outside 0..100 or non-safe-integer | source-verified | Fails closed at the tick/persistence boundary |
| Blocked sale on low regulator standing | `buyer-standing.ts#buyerStandingBlock` lines 163-176 reads the *buyer's* blended band; `regulatorComplianceFactor` only scales price/terms | source-verified | No regulator block exists; max effect is -1.25% price/terms |
| Missed lease notice | `compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` `lease_notice` (dueDay 185, dailyPenalty 0, reputationHit -1); `compliance.ts#sweepComplianceFilings` lines 369-378 skips when `penaltyCents <= 0` | source-verified | **No regulator hit is applied - REG-05**; the only outcome is lease auto-renewal |
| Lease notice filing tool | `file_report` only; `report_type` unavailable at the boundary (REG-04) | source-verified | **Not fileable through the public schema** |
| Caller-forged band/score | No tool accepts a score or band. `get_reputation` is a read tool whose dispatch schema is the alias-expanded closed provider schema (`registry.ts` lines 810-830), so an extra `score`/`band` argument fails `VALIDATION_ERROR` | source-verified | Fail closed |
| Corrupted `violationMarks` | Persisted by cast but not declared in `ReputationState` nor checked by `assertReputation` | source-verified | **Unvalidated - REG-07** |

## Trace

Missing state is handled by neutral fallbacks rather than throws: every reader uses `getCounterpartyReputation`, which returns the default record, and every writer spreads from `?? {}`. Bounds are enforced twice - clamped on write, rejected by the invariant on persisted reads - so a corrupt score cannot silently price sales.

The weak points are the consequence and recovery paths. A missed lease notice (day 185) evaluates to zero penalty and is short-circuited before `recordViolationReputation`, so the published `reputationHit: -1` never lands; the same is true for `insurance_sales_closing` and `prevented_planting_notice` (REG-05). The filing that would cure it is not expressible at the tool boundary (REG-04). Low regulator standing never blocks a sale, so the "blocked sale" recovery scenario does not exist for this entity; the only remedy for a low score would be a positive adjustment, and there is none (REG-06). `violationMarks` can suppress a future hit for the same kind on the same day if it is corrupted, and nothing validates it (REG-07).

## Findings

- **REG-04 (High)**, **REG-05 (Medium)**, **REG-06 (Medium)**, **REG-07 (Low)**. See [findings-and-fixes.md](./findings-and-fixes.md).
