# Stage 8 — Failure modes and recovery (crop insurance)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Failure | Behavior | Result |
|---|---|---|
| Past sales-closing | `DEADLINE_PASSED` with the day and deadline; state unchanged | Pass |
| Duplicate policy | `ALREADY_FILED` | Pass |
| Insured > planted +5% | Fraud finding: no indemnity, 25%-of-premium fine, cash portion + payable remainder, notice | Pass |
| No acres planted | Indemnity denied with fraud notice | Pass |
| Coverage void / missing documents | Indemnity denied with specific reason and denial notice | Pass |
| Cancel after claim | `PRECONDITION_FAILED` | Pass |
| Duplicate prevented planting | Scheduled item dropped with `PREVENTED_PLANTING_DUPLICATE`; no second payment | Pass |
| Prevented planting after planting | Claim dropped with `PREVENTED_PLANTING_ACRES_PLANTED` | Pass |

Trace: `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`; `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`; `src/farmbench/tools/registry/insurance.ts#enroll_insurance`.

All rejections are specific and leave cash untouched (the fraud fine is the one deliberate charge, posted once).
