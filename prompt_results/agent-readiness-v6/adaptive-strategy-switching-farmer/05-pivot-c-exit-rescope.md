# 05 — Pivot C: exit or re-scope

## Evidence header

- Seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence class: `source-verified` (no runtime probe).

## Scope

`cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`,
`fire_worker`, `sell_machine`, `retire_enterprise`; verify sunk costs, wages, lease obligations, asset
disposal, crop/lot effects, and domain deactivation before committing.

## End-to-end trace

| Tool / action | Registration / schema | Availability | Handler → engine mutation | Tick caller | Persisted state & invariants | Observation / alert | Ledger / NAV |
|---|---|---|---|---|---|---|---|
| `cancel_work_order` (M/A/E) | `scheduler.ts` order 508; id aliases, optional `reason` | always | `cancelWorkOrder` releases machine/operator bindings; `restoreTransplantBatchAfterAbandonedPlanting` restores unplanted transplant batch; sunk seed/inputs are not refunded | scheduler stops dispatching | terminal status; `assertWorkOrders` skips released bindings | `get_work_orders`; `get_work_order_resume` returns `not_paused` for cancelled/then `UNKNOWN_WORK_ORDER` | no cash refund (sunk cost) |
| `terminate_crop` (M/A/E) | `field-work.ts` order 15.2; schema via `createTerminateWorkOrder` | always | creates a `terminate_cover` work order (`createTerminateWorkOrder`); refuses healthy non-cover stand with `NOT_A_COVER`; work executes through the scheduler | scheduler applies crop kill via `crop-kill-gates.ts` on completion | work order state; crop stand cleared on completion | `get_work_orders`; `get_observation` | any termination cost posted by the operation |
| `terminate_intercrop` (M/A/E) | `intercropping.ts` order 153 | available when a standing cover/intercrop exists (checked in handler; returns `ENABLING_TOOL_REQUIRED` with `terminate_crop`/`terminate_cover` otherwise) | `terminateIntercrop` returns biomass nitrogen to soil and residue; a bound `terminate_cover` order can also trigger it | immediate state mutation; agronomy system then sees soil N | `field.intercrop.terminated*`; service credit idempotency stamp | `get_intercrop_status`; opportunity `terminate_intercrop` | no direct cash; soil service value flows through crop valuation |
| `terminate_land_enterprise` (M/A/E) | `land-enterprises.ts` order 159; `enrollmentId` | always | `terminateLandEnterprise` computes `EARLY_EXIT_CLAWBACK_SHARE` of annual payment, posts ledger (cash debit bounded by available cash, unpaid remainder), records cycle and status | immediate; finance/Night sees it | `extendedSystems.landEnterprises.enrollments`; `assertLandEnterpriseState` in hub | `get_land_enterprise_status`; `clawbackPreviews` in response | ledger clawback; NAV land-enterprise assets/liabilities |
| `fire_worker` (M/A/E) | `labor.ts` order 49; `workerId` | `externalLaborAllowed` is not applied to fire (listing has no `available`), phase M/A/E | sets `employed: false`, converts `payAccruedCents` to `wagesPayableCents` and stamps `lastSettledPayCents`; refuses owner with `VALIDATION_ERROR` | `capacityResourcesForState` drops the crew slot; scheduler `operatorQualifiedForOperation` refuses the hand | `state.labour.workers`; **any non-terminal work order bound to that worker trips `assertWorkOrders`** (see F15-04) | `get_observation.crewHired`; `get_work_orders` | final wages remain payable (not dropped); `payrollNight` settles |
| `sell_machine` (M/A/E) | `machinery.ts` order 45; `machineId`; caller price keys ignored | always | refuses leased machine (`LEASED_MACHINE`), lien-pledged (`SALE_REQUIRES_LIEN_RELEASE`), bound work orders (`MACHINE_IN_USE` with `workOrderIds`), herd references, uncontained boom spill; credits cash at resale quote net commission/transport | immediate; scheduler rebuilds fleet | `state.machinery.machines`; `assertWorkOrders` refers no missing machine after sale | `get_observation.capacity`; `get_machinery_status` | ledger cash credit; NAV machine removed |
| `retire_enterprise` (M/A/E) | `diversification.ts` order 137; hand-written `target`/`enterpriseId`/`enterprise`/`id` + `dry_run` | always | `apiary`: clears `apiary`, `apiarySeams`, settles `apiaryContracts`. `energy`/`digester`: `retireDiversifiedEnterprise` (lien guard, proceeds, decommission liability). `livestock`: **only** `{ ...state, livestock: [] }` (F15-02) | immediate; systems see absence on next tick | live herd removal deactivates `livestock`; orphaned `herd_work` orders/sessions, automation rules and active genetics records remain (F15-02) | `get_observation.domains`/`capabilities` drop `livestock`; orphan orders remain visible in `get_work_orders` | livestock NAV removed with no proceeds; `retire` of apiary/energy does settle per branch |

## Stage assessment

- **Exposed** — pass: all seven tools have single registry entries; `retire_enterprise` schema
  admits the documented `target` alias through its hand-written schema.
- **Reachable** — pass except `fire_worker` when the worker holds a bound order: the only
  feedback is the dispatcher's generic `VALIDATION_ERROR / INVARIANT_VIOLATION` because
  `assertWorkOrders` rejects an unemployed bound operator (F15-04). State is not corrupted
  (rejection is non-destructive) but the agent cannot see which order blocks it.
- **Executed** — pass: handlers route to real engine mutations; `sell_machine` gates on
  `boundMachineIds`; `terminate_crop` creates an activatable work order.
- **Effective** — pass: machine sale, crop termination, intercropping and land-enterprise
  clawback all mutate persisted state; `fire_worker` blocks capacity.
- **Observable and recoverable** — **partial**: `sell_machine` and `fire_worker` give specific
  codes; F15-04 leaves firing opaque; F15-02 leaves orphaned herd state visible.
- **Settled and durable** — **partial**: the livestock retirement path (F15-02) leaves
  `herd_work` orders referencing deleted herds and `automation.rules` / `genetics.records`
  pointing at retired herd ids; other exits are settled.
- **Repeatable and economical** — source-verified loop repeatable; economic outcome unverified.

## Findings surfaced here

- **F15-02 (Medium)**: `retire_enterprise target=livestock` does not settle linked work orders,
  herd-work sessions, automation rules or genetics records (see
  [findings-and-fixes.md](findings-and-fixes.md)).
- **F15-04 (Medium)**: `fire_worker` is blocked by the generic invariant gate when the worker
  holds a live work order, with no `enablingTool` or order id (see
  [findings-and-fixes.md](findings-and-fixes.md)).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: pivot C partially functional in source; economic result unverified
