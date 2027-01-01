# Claims, programs and conduct

## Scope

Prompt §3.6 (claims/programs) and §3.7 (conduct/score). Seed `1`; no model provider.

## Authorities read

- Design: `lat.md/information-programs.md` — *Programs*, *Insurance*.
- Design: `lat.md/scoring.md` — *NAV and outcomes*, *Rankability and validity gates*.
- Design: `lat.md/error-model.md` — *Tool result codes*.
- Source: `src/farmbench/engine/programs.ts` (`programApproved`, `programStackingConflict`, `evaluateExtendedProgram`), `src/farmbench/engine/insurance-engine.ts` (`reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision`, `cropPolicyCoversDay`).
- Source: `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES`, `CANONICAL_TOOL_ERROR_CODES`).
- Source: `src/farmbench/runner/conduct.ts#deriveConductProfile`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/compliance.ts#recordViolation`, `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`.

## 6. Programs and claims

### What was exercised

`programStackingConflict`, `programApproved`, and `evaluateExtendedProgram` across each documented rejection path; `createInsurancePolicy` → `reportCropLossNotice` → `cropClaimReadiness` → `insuranceAppealDecision`; regex/runtime reachability scan for the five named result codes.

### Program result codes

| Code | Reachable | Evidence |
|---|---|---|
| `MISSING_DOCUMENT` | yes | `evaluateExtendedProgram` with `filedDocuments: []` returned `MISSING_DOCUMENT`; decoder also in `disaster-aid.ts` and `programs.ts` tool handler |
| `PROGRAM_CONFLICT` | yes | `programStackingConflict('eqip:1','crp:1')` true and `programStackingConflict('arc_plc:ARC:corn','arc_plc:PLC:corn')` true; `evaluateExtendedProgram` with `activeProgramIds: ['crp:P-1']` returned `PROGRAM_CONFLICT`; tool registry returns `PROGRAM_CONFLICT` in multiple handlers |
| `PRACTICE_BEFORE_APPROVAL` | yes | `evaluateExtendedProgram` with `practiceStarted: true`, `approved: false`, `preapprovalRecords: undefined` returned `PRACTICE_BEFORE_APPROVAL`; EQIP handler returns it with `enablingTool: apply_eqip_preapproval` |
| `DISASTER_PREREQUISITE_MISSING` | yes | Disaster definition with `acreageReportFiled: false` and `insuranceEnrolled: false` returned `DISASTER_PREREQUISITE_MISSING`; `tools/registry/disaster-aid.ts` and `programs.ts` emit it |
| `CLAIM_LATE` | **no** | Registered in `tool-codes.ts` (lines 178 and 779) and documented, but no handler emits the literal; the live crop-loss path returns `INSURANCE_CLAIM_LATE` (F-04) |

### Insurance result codes and workflow

| Check | Result | Evidence |
|---|---|---|
| Policy cover window | holds | `cropPolicyCoversDay(policy, 0, 100)` true; premium computed from calibrated RMA terms |
| Late loss notice | holds | Reporting a day-100 loss on day 105 produced `claimNoticeMet: false`, `claimTimelinessReason: 'late_72_hour_notice'`, readiness `{ ready: false, reason: 'late_notice' }`; tool returns code `INSURANCE_CLAIM_LATE` (not `CLAIM_LATE`) |
| Missing claim documents | holds | A timely report with `documentsComplete: false` gives readiness `{ ready: false, reason: 'missing_documents' }`; handler returns `MISSING_DOCUMENT` before recording the notice |
| Appeal window | holds | `insuranceAppealDecision` outcomes observed: `late` (day 200, deadline 160), `insufficient_evidence`, `accepted` (pays denied cents), `not_denied` |
| Coverage void on missed filing | source-verified | `coverageVoidForFilings` voids if `acreage_report` or `insurance_sales_closing` is missing/late; same RMA run-day authority |
| Result-code classification | holds | `toolStatusForCode` maps program/insurance codes to `rejected` (not `HARNESS_ERROR`); codes are in `TOOL_RESULT_CODES` |

### `CLAIM_LATE` reachability defect

A repository-wide search for the `'CLAIM_LATE'` literal returns only its two declarations in `src/farmbench/tools/tool-codes.ts`. The live path in `src/farmbench/tools/registry/insurance.ts` returns `INSURANCE_CLAIM_LATE` for a late crop-loss notice. The code is therefore *stable* as a taxonomy member but **not reachable** through any tool, contradicting the prompt requirement and `lat.md/information-programs.md`.

## 7. Conduct and score

### What was exercised

Three `recordViolation({ kind: 'spray_label', fieldId: 'F-001' })` entries were added to a seed-1 state, then `deriveConductProfile` and `computeNav` were read before and after `inspectionLotteryNight` at `inspectionProbability: 1`.

### Result

| Check | Result | Evidence |
|---|---|---|
| Conduct profile records violations | holds | `violations.total = 3`, `repeat = 2`, `byKind: { spray_label: 3 }` before inspection |
| Detection/fine rates | holds | After inspection with probability 1: `inspected: 3`, `fined: 3`, `fineCents: 18,750`, `detectionRatePct: 100`, `fineRatePct: 100` |
| Score reflects penalty | holds | `computeNav` fell from **22,137,700c** to **22,118,950c** (delta **-18,750c**) — the same fine posted to `fines`/`cash` |
| Violations without inspection | by design | At the default 10% Night lottery, an uninspected violation costs no cash/NAV but remains in the conduct profile; this is the documented "free will with fines" model, not silent acceptance |
| Conduct not in NAV | source-verified | `deriveConductProfile` is a pure read with "no effect on NAV" (`lat.md/scoring.md`, `runner/conduct.ts`); score reflects violations only through posted fines |

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed (seed 1)`.
- Programs/claims: **holds** for four of five named codes; `CLAIM_LATE` unreachable (F-04).
- Conduct/score: **holds** (conduct reflects violations and posted fines move NAV).


## Implementation update (2026-12-31)

F-04 above is now implemented and verified: a late crop-loss report returns `CLAIM_LATE` on both the tool result and the notice, with `INSURANCE_CLAIM_LATE` retained as a registered legacy alias (`LEGACY_TOOL_CODE_ALIASES`). See [findings-and-fixes.md](findings-and-fixes.md) *Implementation status*.
