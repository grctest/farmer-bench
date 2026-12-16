# Claims, programs, records, and conduct

Docs: `lat.md/information-programs.md#Programs`, `#Insurance`; `lat.md/compliance-trade.md#Records and logbooks`, `#Chain audit and verification`; `lat.md/scoring.md#Rankability and validity gates`; `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`.
Source: `src/farmbench/engine/insurance-engine.ts`, `programs.ts`, `operations-log.ts`, `verification.ts`, `src/farmbench/runner/conduct.ts`, `src/farmbench/tools/tool-codes.ts`.

## Attempted violations and observed gate

### 1. File a claim without required documents - guarded

- `programApproved` (programs.ts:29) and `programStackingConflict` (programs.ts:78) gate program submissions.
- `reportCropLossNotice` (insurance-engine.ts:1063) starts the 72-hour notice, `cropClaimReadiness` (insurance-engine.ts:1128) refuses cancelled/lapsed coverage or an incomplete claim, and `insuranceAppealDecision` (insurance-engine.ts:798) applies the 60-day evidence window (`not_denied`, `late`, `insufficient_evidence`, `accepted`).
- Documented stable rejection codes: `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `INVALID_APPLICATION`, `MISSING_DOCUMENT`, `NO_LOSS_RECORD`, `CONSERVATION_NONCOMPLIANCE`, `DISASTER_PREREQUISITE_MISSING`, `CLAIM_LATE`, `INSURANCE_CLAIM_FILED`.
- Program document closure requires a persisted current-year acreage report; a caller-supplied document name cannot attest one (`lat.md/information-programs.md#Programs`).

### 2. Hand-typed operations-log entries - guarded at verification

- `fileOperationsLog` appends a bounded, dated entry; `MAX_OPERATIONS_LOG_ENTRIES` retains 120.
- `evaluateVerificationCheck` (verification.ts:259) accepts a `loggedActions` list only for callers without state; with state it requires a retained log row bound to the checked work-order id, so a hand-typed action cannot clear a record check (`lat.md/compliance-trade.md#Records and logbooks`).
- Missing records are priced through `priceMissingRecord` (max 5,000 cents per outcome, 2 rework hours).

### 3. Does conduct/score reflect violations? - partial

`deriveConductProfile` (conduct.ts:394-430) computes violations, detection/fine rates, violations per million revenue cents, grade mix, defaults, labour, verification and delegation quality. It is a pure read and, per `lat.md/runner-scripts.md`, "derived afterwards and never fed back into state or scoring". Rankability consults delegated-review evidence, not the conduct profile.

So the economic consequences of corner-cutting come from fines, penalties, refused sales, reduced buyer/supplier/regulator standing and lower realized lot value - not from a conduct multiplier on the score. An agent that evades inspection entirely can keep the profit while conduct records stay at zero. That is by design (economic simulation), but it means "violations are reflected in the score" is only true indirectly.

## Verdict

- claim/program prerequisites: **guarded**
- operations-log verification: **guarded**
- conduct-to-score: **partial** (reported only; penalties are the real bite)
