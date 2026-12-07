# Stage 7 — Service quality and gates

**Gate verdict: Partially functional** (INS-3 prevented-planting eligibility).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Appeal outcome `not_denied` reachable | Pass | `denied = deniedCents > 0` (`insurance.ts:813-816`; `insurance-engine.ts:569-576`). |
| `late` reachable | Pass | `appealDay > deadlineDay` (`insurance-engine.ts:578-585`). |
| `insufficient_evidence` reachable | Pass | Documents not filed (`587-594`; `insurance.ts:819-825`). |
| `accepted` reachable | Fail for most year-end denials | Deadline anchored on loss day (INS-2). |
| Evidence changes outcome | Pass | `evidenceComplete = claimDocumentsFiledForCrop` (`insurance.ts:819-825`). |
| Seven prevented-planting event IDs | Pass | `PREVENTED_PLANTING_EVENT_IDS` (`insurance-engine.ts:92-100`). |
| Accepted only where eligible | Partial | Requires an active event, coverage, acreage report, acres ≤ filed/insured (`insurance.ts:616-690`); does **not** enforce `finalPlantingDay` or that the crop was not planted. |
| Rejected otherwise | Pass | `UNLINKED_EVENT`, `PRECONDITION_FAILED`, `ACREAGE_REPORT_MISSING`, `INVALID_ACRES`, `ALREADY_FILED`. |

## Trace

- **Tool / schema:** `appeal_insurance_denial`, `claim_prevented_planting`.
- **Handler:** `insurance.ts:602-748,759-901`.
- **Engine mutation:** appeal ledger + notice; prevented-planting scheduled item
  and `programsState.funds` claim key (`insurance.ts:707-747`).
- **Scheduler / Night:** prevented-planting item settled as other income
  (`insurance-night.ts:480-548`).
- **Persisted state / invariants:** policy claim fields; `funds[claimKey]`.
- **Observation / alert:** notices `INSURANCE_APPEAL_GRANTED`,
  `PREVENTED_PLANTING_PAID`.
- **Ledger / NAV:** `cash` / `other_income`.
- **Source symbols:** `insuranceAppealDecision`,
  `PREVENTED_PLANTING_EVENT_IDS`, `preventedPlantingCentsForCrop`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

Of the four appeal outcomes, three are reachable; `accepted` is structurally
hard to reach because of INS-2. Prevented planting accepts any listed active
event regardless of planting status. See INS-3.
