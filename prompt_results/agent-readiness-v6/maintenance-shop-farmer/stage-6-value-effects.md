# Stage 6 - Value effects (resale basis, quotes, NAV compounding)

Verdict: **Partially functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Values surface through `get_machinery_status` and sale/repair tools. |
| Reachable | pass | All quotes are pure reads over `MachineState`. |
| Executed | pass | `src/farmbench/engine/machinery.ts#fullConditionValueCents`, `#withRecomputedResale`, `#machineSaleQuoteCents`, `#dealerRepairQuoteCents` and `#repairValueGainCents` all have production callers (sale, Night wear, service pricing). |
| Effective | **partial** | The dealer/service path uses the current-condition basis consistently; the shop job path (`openRepairJob`) uses `fullConditionValueCents` instead, so the same condition gain costs more through the shop than through the dealer while restoring the same NAV. |
| Observable / recoverable | pass | Each quote is published on its status/readout; condition is applied once per repair. |
| Settled / durable | pass | `withRecomputedResale` stores `resaleValueCents` and `fullConditionValueCents` together, so NAV reads one basis. |
| Repeatable / economical | **partial** | Because the shop charge exceeds the NAV gain, repeated low-condition shop repairs steadily destroy NAV; they cannot compound it upward. |

## Trace

- Public path: shop open/complete, `repair_machine`, machine sale.
- Engine: `fullConditionValueCents` (100-condition basis), `withRecomputedResale(machine, condition)` (haircut/hours basis), `repairQuoteCents` (gain share of a supplied basis), `dealerRepairQuoteCents` (current basis), `machineSaleQuoteCents` (`realisticResaleValueCents`), `repairValueGainCents` (same haircut basis as scoring).
- Night caller: `machineMaintenanceCostCents` is used by `runScheduledMaintenance`.
- Persisted state: `MachineState.resaleValueCents`, `fullConditionValueCents`.
- Ledger/NAV: repair debits versus NAV uplift.
- Exact symbols as above.

## Notes

`machineMaintenanceCostCents` correctly takes `max(dealer quote, NAV gain)` so routine service cannot mint NAV. The shop job path bypasses that guard - this is the same defect as MSH-16, recorded once there.
