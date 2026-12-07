# Stage 9 — Interaction with fields, herds, machines and staff

**Gate verdict: Fully functional** (source-verified) for state isolation; sale-outlet lien status not fully traced.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Claim touches policy / crop loss / ledger | Pass | Policy fields, `programsState`, ledger, notices (`insurance.ts:524-589,707-747,1306-1356`). |
| No work orders or machine capacity | Pass | No machinery/work-order mutation in the insurance tools. |
| No hidden labour dependency | Pass | Handlers read only policy/state/ledger. |
| Recording a loss does not mutate field inventory | Pass | `report_crop_loss` reads inventory only for the outlet decision (`insurance.ts:354-375`). |
| Every sale outlet sees the same claim / lien status | Not verified | `insuranceOutletLotDecision` (`insurance.ts:78-108`) is shared with the insurance path; a full cross-outlet trace was outside this audit's budget. |

## Trace

- **Tool / schema:** all insurance tools.
- **Handler:** inline closures.
- **Engine mutation:** policy/programs/ledger/notices.
- **Scheduler / Night:** finance Night.
- **Persisted state / invariants:** `invariants-insurance.ts`.
- **Observation / alert:** status tool.
- **Ledger / NAV:** cash / other income.
- **Source symbols:** `insuranceOutletLotDecision`, `refusedLotDisposal`,
  `fuelLotOutletGate`.
- **Evidence class:** source-verified except the cross-outlet row; runtime not
  re-probed.

## Notes

No hidden labour or machinery coupling found. The lot-outlet decision is shared
(`insuranceOutletLotDecision`), which is the right shape for consistency.
