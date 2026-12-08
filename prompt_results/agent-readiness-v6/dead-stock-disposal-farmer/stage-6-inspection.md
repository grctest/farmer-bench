# Stage 6 - Inspection

Do waste-duty sampling, inspection outcomes, notices/fines and live callers work, and is the inspection preview reachable by the agent?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | `sampleWasteDutiesForInspection` and `wasteInspectionOutcome` are exported (`src/farmbench/engine/waste-system.ts:828,1018`), but no public tool exposes an inspection preview. |
| Reachable | Partial | The only live callers are Night passes: the automation pass (`src/farmbench/engine/automation.ts:436`) and the finance Night waste tick (`src/farmbench/engine/waste-system.ts:662` via `finance/lending-night.ts:181`). |
| Executed | Pass | Missed collection and uncontained spills drive the seeded outcome. |
| Effective | Pass | Liability posts through `postLedgerEntry` with cash clamped (`automation.ts:444-454`). |
| Observable/recoverable | Partial | Fines surface as ledger/notices, but the agent cannot preview the sampled exposure before Night. |
| Settled/durable | Pass | Balanced posting, cash clamp. |
| Repeatable | Pass | Each Night re-samples. |

## Trace

- Public tool/action: none for inspection preview; `get_waste_status` is read-only status.
- Registration/availability: automation Night pass only.
- Handler: `wasteInspectionOutcome`.
- Engine mutation: ledger, cash, notices.
- Scheduler/Night caller: `automation.ts:436` and `waste-system.ts:662` (finance Night).
- Persisted state/invariants: `assertWasteState`.
- Observation/alert: notices.
- Ledger/NAV: fine posts to `fines`/`cash`.
- Source symbols: `src/farmbench/engine/waste-system.ts#sampleWasteDutiesForInspection`, `#wasteInspectionOutcome`, `#WASTE_DUTY_REGULATIONS`, `#wasteDutyCostCents`, `#pollutionLiabilityCents`.
- Evidence class: source-verified.

## Notes

This confirms the still-open DS-04: the inspection preview exists only in Night passes (the automation pass and the finance Night waste tick), never as an agent-callable surface. The agent can pay duties (`src/farmbench/tools/registry/operations.ts:199,337`) but cannot see the sampled inspection result before it is charged.
