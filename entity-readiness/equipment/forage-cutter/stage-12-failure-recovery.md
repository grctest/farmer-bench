# Stage 12 — Failure modes and recovery

Verdict: **Partially functional**. Most hard guards are specific and non-destructive (cash, duplicate id, out-of-service, grounding, delivery, dry tank, lien, in-use, rejected repair quote). Four required guards are soft or absent: late lead-time order, out-of-scope crop for mow/rake/terminate, full storage, and laid-up hitching.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All guard codes come from registered tool handlers |
| Reachable | Pass | Errors returned before mutation in each handler |
| Executed | Pass | `applyEffects` is transactional; rejected paths return unchanged `state` |
| Effective | Partial | Some guards queue rather than refuse, so the job can remain stranded |
| Observable + recoverable | Partial | Many rejections name enabling tools; four do not disclose next tool or refuse |
| Settled + durable | Pass | No cash mint or duplicate asset found on rejection paths in current source |
| Repeatable + economical | Partial | Retry works for hard guards; queued orders need carry-over/cancel |

## Guard matrix (source-verified)

| Forced guard | Code / result | Non-destructive? | Next enabling tool | Source symbol |
|---|---|---|---|---|
| Seven-day lead not cleared | No refusal; `availableYearIndex/availableDay` stamped | Yes, but job unavailable | `MACHINE_DELIVERED` notice only | `registry/machinery.ts:425-429` |
| Out-of-scope crop (harvest w/ header) | `IMPLEMENT_INCOMPATIBLE` | Yes | none | `registry-work-order-activation.ts:834-849` |
| Out-of-scope crop (mow/rake/terminate) | no check; `manage_forage` rejects `cover_mix` as `UNKNOWN_PRODUCT` | Yes | none | `registry-work-order-forage.ts:48-52`, `machine-capability.ts:74-219` |
| Failed activation | `QUEUED` + `queuedReason` | Yes | `activate_work_order` | `registry-work-orders.ts:1517-1532` |
| Mud / frozen / forced wear | wear/fuel uplift, `WORK_ORDER_PAUSED` on untrafficable field | Yes | work-window tools | `machinery-system.ts:168-203`, `scheduler/index.ts:550-565` |
| Rain on windrow | quality −6, moisture +9, `forage:rain` alert | Yes | `manage_forage status` | `forage.ts:304-333,792-799` |
| Full storage | no gate on bale | — | none | `forage.ts:448-560` |
| Missing/unqualified operator | `NO_OPERATOR`/`INSUFFICIENT_SKILL`/queued | Yes | `hire_worker`, `promote_worker` | `scheduler/index.ts:751-778`, `machinery-repair.ts:108-115` |
| Dry tank | paused `machine refuel — tank dry`, `FUEL_RESERVE_LOW` | Yes | `refuel` | `machinery-system.ts:253-288,923-951` |
| Grounded machine | `MACHINE_OUT_OF_SERVICE` reason `grounded_until_serviced` | Yes | `repair_machine`/`schedule_maintenance` | `machine-capability.ts:81-92` |
| Overdue service | `due_service` alert; maintenance can be deferred for cash `MAINTENANCE_DEFERRED` | Yes | `schedule_maintenance` | `observe-alerts.ts:717-721`, `machinery-system.ts:1165-1188` |
| Cold start | `FUEL_GELLING_RISK`, `coldStartRiskPct` | Yes | `refuel(grade:'winter')`, `lay_up_machine` | `machinery-system.ts:867-917` |
| Rejected quote | `INSUFFICIENT_CASH`/`PARTS_UNAVAILABLE`/`INSUFFICIENT_SKILL`, no mutation | Yes | `order_parts`, `hire_worker` | `machinery-repair.ts:98-199` |
| Lien / in-use sale | `SALE_REQUIRES_LIEN_RELEASE` (`release_lien`), `MACHINE_IN_USE` | Yes | `release_lien` | `registry/machinery.ts:526-547` |

## Full trace

1. **Public tool/action + schema.** Every guard is reached through `invokeTool` (`dispatcher.ts:798-879`) which validates args, enforces phase/bankruptcy/idempotency and normalizes aliases.
2. **Registration/availability.** Same registry as stages 2–11; no separate guard tools.
3. **Handler.** Guards are early returns with unchanged `state` (verified at each symbol above).
4. **Engine mutation.** Successful paths use `applyEffects`/direct state spreads; failures never reach them.
5. **Scheduler/Night caller.** Weather/dry/breakdown pauses are tick-driven (`machinery-system.ts:159-309`).
6. **Persisted state + invariants.** `assertStateInvariants` (`invariants.ts`), `assertLedgerBalanced`, `assertForageState`, unique notice ids (`core/ids.ts#uniqueNoticeId`).
7. **Observation/alert.** `observe-alerts.ts` maps codes to enabling tools (`MACHINE_BREAKDOWN→repair_machine`, `shop:service-due→schedule_maintenance`).
8. **Ledger/NAV settlement.** No posting on rejection; no asset duplication or half-applied cut found in the traced paths.
9. **Evidence class.** Source-verified; no runtime probe, so "no crash" is not claimed as runtime-tested.

## Findings

FC-02, FC-04, FC-06, FC-07, FC-10 are the soft/absent guards; see `findings-and-fixes.md` for fixes and regression scenarios.
