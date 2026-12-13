# Stage 7 - Profit

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Verification findings have real cash and inventory
consequences, and the clean-audit credit posts once. But the credit gate is
hard to reach (VR-02, VR-07), most conduct output is non-scoring telemetry,
and no run establishes profitability.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | missing-record rework | - | `priceMissingRecord` | ledger debit | verify_field | - | `MISSING_RECORD_REFILE` | max 5,000 c | `tools/registry/scheduler-verification.ts`; `operations-log.ts:27-56` | source-verified |
| Effective | verification extras | `verify_field` | handler | cash/inventory/standing | - | notices | verify notice | 1,500 / 5,000 / 5% lot / -5 standing | `scheduler.ts:946-1092` | source-verified |
| Effective | compliance fines | - | `recordSprayStopBreachViolations`; inspection lottery | fines | Night | violations | notices | `fines` debit | `compliance.ts:876-897`; `finance/compliance-night.ts#inspectionLotteryNight` | source-verified |
| Effective | certification inspection | certification tools | `applyCertificationInspection` | suspend on failed draw | Night | application status | notice | premium lost | `labour-management.ts:447-490`; `certifications.ts#suspendCertification` | source-verified |
| Effective | blocked sales | sale tools | residue/quality gates | refusal | - | lot hold | refusal code | zero payable | `food-safety.ts#residueTestRequired`; `chain-audit.ts#chainAuditTraceable` | source-verified |
| Executed | audit packet | `compile_audit_packet` (`labor.ts:1879`) | `compileInspectionPacket` | none | - | reads certifications + spray tickets | `ready`, entries, spray lift | no posting | `labour-management.ts:392-445` | source-verified |
| Effective | clean-audit credit | - | `recordVerificationOutcome` | ledger cash | - | once per run | - | +5,000 c | `verification.ts:796-838` | source-verified |
| Observable | stewardship signals | - | `stewardshipSignals` | none | - | - | score card | report only | `scoring.ts:1239-1268, 1393` | source-verified |
| Settled | NAV | - | `scoreFarmRun` | terminal mark | season end | dual basis | outcome | holding/forced | `scoring.ts#scoreFarmRun` | source-verified |
| Durability | outcomes cap | - | - | slice(-200) | - | `MAX_VERIFICATION_OUTCOMES` | - | - | `verification.ts:689, 786-788` | source-verified |

## Trace

- Missing records are priced first on any finding: `min(floor(count),2) x 2 h x
  1,500 c`, capped at 5,000 c and posted `labor`/`cash`
  (`scheduler-verification.ts`; `operations-log.ts:27-56`).
- Kind-specific findings post 1,500 c (feed), 5,000 c (calibration), a 5%
  lot write-down (bin probe), a 5-point neighbour standing hit (spray card)
  or a reseed proposal (stand count) (`scheduler.ts:946-1092`).
- `compile_audit_packet` reports per-application record completeness and a
  spray-ticket lift (`labour-management.ts:392-445`); it posts nothing, and
  the `spray.lift` figure has no scoring consumer.
- `recordVerificationOutcome` posts the 5,000 c clean-audit credit once per
  run when the gate flips (`verification.ts:796-838`). `stewardshipSignals`
  republishes that credit and an `auditReadiness` ratio on the score card,
  but they sit beside `profitCents` rather than inside NAV
  (`scoring.ts:1370-1394`). Only `traceabilityCreditCents`
  (`environmentalQualityBreakdown`) and the posted credit enter NAV.
- `chainAuditTraceable` feeds traceability-gated residue tests
  (`chain-audit.ts:93-98`; `compliance-trade.md#Chain audit and verification`).
- A second audit cycle is the same code path with a new year; conduct and
  chain rows persist, but the outcome list is capped at 200 so old rows age
  out (`verification.ts:689`).

## Findings

- **VR-15 (Medium, economic).** The persona's edge is mostly non-scoring
  telemetry: conduct fields do not enter NAV or rankability (VR-01), and the
  only scored rewards are the 5,000 c once-per-run credit and the
  traceability NAV bucket. Profitability from audit readiness is not
  established from source.
- **VR-16 (Low).** The audit packet's spray-ticket lift is published but
  never consumed (`labour-management.ts:440-444`).
