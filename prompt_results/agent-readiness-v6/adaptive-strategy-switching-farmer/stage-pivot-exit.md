# Stage 5: Pivot C - exit or re-scope

Remove or settle an enterprise without orphaning structures, contracts, inventory or costs.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, `retire_enterprise`. |
| Schema | target/id arguments. |
| Registration/availability | `intercroppingToolEntries`, `landEnterpriseToolEntries`, `diversificationToolEntries`, scheduler/machinery tools. |
| Handler | `retire_enterprise` in `registry/diversification.ts:645`. |
| Engine mutation | livestock branch sets `livestock: []`; apiary branch clears colonies/seams and settles contracts (`diversification.ts:665-697`). |
| Scheduler/Night caller | work orders remain queued unless cancelled. |
| Persisted state/invariants | domain deactivates when presence is gone (`active-domains.ts`); orphaned inventory/orders are not validated. |
| Observation/alert | retirement result code only. |
| Ledger/NAV | no disposal settlement for livestock. |
| Source symbol | `src/farmbench/tools/registry/diversification.ts#retire_enterprise` (645). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: `retire_enterprise` accepts `enterpriseId`/`target`/`enterprise`/`id`.
2. Registration: single.
3. Availability: phase `M/A/E`.
4. Handler: branches on target string.
5. Engine mutation: livestock branch discards herds with **no** inventory, work-order or contract settlement; apiary branch settles contracts (`status: 'settled'`).
6. Scheduler: linked work orders are left behind.
7. Invariants: no check for orphaned lots/orders.
8. Observation: `{target, retired}` only.
9. Ledger: no disposal proceeds or liabilities.
10. Evidence: source-verified.

## Findings

See F15-02 in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

Partially functional: exit is reachable but not non-destructive for livestock.
