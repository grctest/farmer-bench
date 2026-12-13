# Stage 5 - Pivot C: exit or re-scope

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `cancel_work_order`, `terminate_crop`, `terminate_intercrop`,
`terminate_land_enterprise`, `fire_worker`, `sell_machine`,
`retire_enterprise`.

## Evidence matrix

| Gate | Result | Exit | Handler | Settlement / cleanup | Orphan risk | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `cancel_work_order` | scheduler entry | `cancelWorkOrder` releases machine and operator | none for the order; field effects stay | `src/farmbench/tools/registry/scheduler.ts:486`; `engine/scheduler/work-orders.ts#cancelWorkOrder` | source-verified |
| Exposed | Pass | `terminate_crop` | field-work entry | ends the stand/enterprise on the field | field stays | `src/farmbench/tools/registry/field-work.ts:...` | source-verified |
| Exposed | Pass | `terminate_intercrop` | intercropping entry | terminates the intercrop seam | field stays | `src/farmbench/tools/registry/intercropping.ts:...` | source-verified |
| Effective | Pass | `terminate_land_enterprise` | `terminateLandEnterprise` | posts the early-exit clawback (50% of annual payment) as program-account debit, cash credit for what can be paid and accounts-payable for the rest; removes the enrollment; clears the field's `enterpriseUse`/`enrolledAcres` | none observed | `src/farmbench/engine/land-enterprises.ts:348-431` | source-verified |
| Effective | Pass | `fire_worker` | labor entry | keeps accrued `payAccruedCents` as a final paycheck moved to `wagesPayableCents` with a payroll due stamp; marks `employed: false`; refuses the owner | bound work orders must be re-assigned | `src/farmbench/tools/registry/labor.ts:1060-1125` | source-verified |
| Effective | Pass | `sell_machine` | machinery entry | refuses leased kit (`LEASED_MACHINE`), a pledged machine without release (`SALE_REQUIRES_LIEN_RELEASE` + `release_lien`) and a machine bound to a work order (`MACHINE_IN_USE`); settles sale proceeds | guarded | `src/farmbench/tools/registry/machinery.ts:1490-1530` | source-verified |
| Effective | Partial | `retire_enterprise target=livestock` | diversification entry | only sets `livestock: []`; no write-off/sale ledger, no feed-reserve or product-lot settlement, no work-order/scheduled-item cleanup, no contract settlement | **yes** (F15-02) | `src/farmbench/tools/registry/diversification.ts:668-682` | source-verified |
| Effective | Partial | `retire_enterprise target=apiary` | diversification entry | clears `apiary` and `apiarySeams`, marks contracts `settled` with `fulfilledColonies: 0`; does not reverse the booking deposit or post a final settlement (AS-02) | partial | `diversification.ts:683-706` | source-verified |
| Effective | Pass | `retire_enterprise target=energy/digester` | `retireDiversifiedEnterprise` | engine-owned retirement with data | engine-guarded | `diversification.ts:707-720` | source-verified |
| Invariants | Pass | after retirement | livestock domain deactivates (enabled false) so `assertDomainCapabilities` passes; the fixed system set still contains the livestock/apiary system and iterates empty arrays harmlessly | - | - | `active-domains.ts:109-118`; `systems.ts#createStandardSystems` | source-verified |
| Recoverable | Pass | invalid target | `VALIDATION_ERROR` with `validTargets` | - | - | `diversification.ts:721-730` | source-verified |

## Notes

- Most exits settle their obligations. The livestock retirement is the outlier:
  it discards herd book value, on-herd feed reserves (counted in NAV), health
  programme, predation controls, breeding records and any scheduled items
  without cash, write-off, or cleanup. The apiary branch at least settles the
  contract records, though not their cash legs.
- No exit was executed.
