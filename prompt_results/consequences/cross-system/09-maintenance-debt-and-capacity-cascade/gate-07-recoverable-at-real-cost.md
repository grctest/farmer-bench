# Gate 7 — Recoverable at real cost

Service, repair, parts and replacement are reachable, bounded and charged once; repair does not erase wear history or restore full value free. Evidence class: **source-verified**.

| Recovery | Tool | Quote | Bounded gain | Residual | Once-only |
|---|---|---|---|---|---|
| Routine service | `schedule_maintenance` then Night pass | 2% of purchase/resale + 12,000 c | condition to 100 (see F09-02) | engine hours kept | `maintenanceScheduled` cleared, per-machine notice id |
| Direct repair | `repair_machine` | resale-at-condition × gain / 100 | gain points | hours/history kept | `repairLedgerOnceKey` + pending guard |
| Shop repair | `manage_shop open_job` / `complete_job` | full-basis × gain / 100 + 4 bay hours + one part | 20 points | job history | job `complete` flag, bay cap |
| Parts | `manage_shop order` | catalog part cost | enables the job | none | arrival day per line |
| Yard repair | `repair_machine vendor: yard` | half labour + stocked part | gain points | consumes one `spare-parts` unit | settlement key |
| Calibration | `calibrate_equipment` | published fee | restores calibration factor | calibration interval restarts | catalog-applicable kind required |
| Lay-up | `lay_up_machine` | 8,500 c | avoids cold exposure | year-scoped | `layUpYearIndex` |
| Replacement cover | `book_custom_hire_replacement` | fee × days + per-acre | contractor capacity for the window | recorded-only booking | pool and bay checks |
| Sale / auction | `sell_machine`, `list_machine_auction` | state quote; auction reserve | cash recovery | listing history | listing status `sold`, machine removed |
| Lien release | `pay_off_lien` → `release_lien` | payoff | unblocks sale | pledge history | idempotent |

## Where the cost/gain contract breaks

- F09-01: `dealerRepairQuoteCents` prices from `resaleValueAtCondition(machine, machine.condition)`. At condition 0 that basis is 0, so the quote floors at 1 cent for up to 100 condition points, while `withRecomputedResale` immediately revalues the asset at the restored condition. The shop path prices the same gain from `fullConditionValueCents` instead (`shop.ts:325-328`), so two repair authorities disagree.
- F09-02: `runScheduledMaintenance` calls `repairMachine(machine, 100 - machine.condition, 0)` and charges only the flat routine-service fee, so a heavily worn machine is fully healed for a fee unrelated to the condition restored.

Both are paid actions with real cash, but the paid amount is not proportional to the value restored, which is the "free restore" failure this gate tests.

## Verdict

Gate 7 does **not** fully pass: recovery is reachable and once-only, but the repair price is degenerate at low condition (F09-01) and the maintenance pass restores full condition for a flat fee (F09-02).
