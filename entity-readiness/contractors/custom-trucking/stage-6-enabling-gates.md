# Stage 6 — Quality of service and enabling-tool gates

**Claim scope.** The hire must not bypass CDL / 150-mile farm exemption, axle limits, load weight, bin stock or buyer receiving windows; those gates stay on the real delivery path, and a caller-supplied delivery label cannot turn a booking into inventory movement. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Trucking hire moves no grain, so it cannot bypass a delivery gate | `machinery.ts#opMap` `:1224–1235` (`trucking → 'haul'`), no haul effect branch `:1240–1316`; `coop-system.ts#contractorBookingFieldEffect:320–399` returns unchanged state for `trucking` (`:398`) | source-verified | pass |
| CDL / farm exemption enforced for hired operators on real haul work orders | `scheduler/index.ts#operatorQualifiedForOperation:239–307` (haul branch `:293–304`); `task-assignments.ts#FARM_CDL_EXEMPT_MILES:174`, `#haulWithinCdlExemption:262`, `#cdlGateForHaul:274–299` | source-verified | pass (hired hands) |
| Owner bypasses hired-hand certification check on haul | `scheduler/index.ts:245–256` returns before the CDL branch for `W-owner` | source-verified | caveat (pre-existing design) |
| Real delivery path gates bin stock, slot and receiving window | `logistics.ts#haul_load:620–852` — lot/quantity `:633–669`, `SLOT_REQUIRED` `:683–701`, freight/cash `:702–711`, receiving queue `:712–716`, delivery-booking consumption `:717–741`, `activateOperationWorkOrder` `:742–787` | source-verified | pass |
| Axle limits remain enforced on delivery | `calibrated-livestock.ts#axleLimitLb:486` imported by `engine/machinery.ts:4` but **no call site** | source-verified | **fail (CT-17)** |
| Caller-supplied delivery label cannot mint inventory | Future booking handler persists only `contractor_booking` (`machinery.ts:1149–1165`); `boundaryId`/`grade` are echoed strings (`:1017–1032`, `:1172–1173`); Night effect is chosen from persisted `productId` (`coop-system.ts:332–398`), never from those labels | source-verified | pass |
| Next enabling tool named for delivery | `haul_load` response carries `enablingTool: 'activate_work_order'` (`logistics.ts:829`); no contractor response or notice names `schedule_delivery`/`haul_load` | source-verified | **fail (CT-06)** |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (`M/A/E`, schema accepts `service: 'trucking'`, `fieldId`, `acres`, optional `boundaryId`/`grade`/`bookOnly`/`startDay`); real delivery tools `schedule_delivery` (`logistics.ts:853–...`) and `haul_load` (`:617–852`) in the `logistics` domain; `activate_work_order` from the scheduler group. These are separate registry entries; no schema entry aliases `trucking` to a delivery action.
- **Registration/availability predicate.** Hire gated by phase + external labor (stage 1); `haul_load` phase `M/A/E` (`:623`) and requires an existing delivery booking (`SLOT_REQUIRED`, `:689–701`).
- **Handler.** The hire handler never calls `applyHaulWorkOrder`, `sellSpot`, `scheduleHaulBooking` or any inventory mutation. Its only production-like calls are `applyCropWorkOrderCompletion` for mature `harvest` (`:1240–1280`), `applySprayWorkOrder` via Night for spraying (`coop-system.ts:333–363`), and `applyFieldOperationCompletion` for till (`machinery.ts:1283–1309`, `coop-system.ts:389–397`).
- **Engine mutation.** Booking: crew-days via `scheduled[]` only. Real delivery: consumes bushel lot (`logistics.ts:633–669`, `:717–741`), posts `marketing`/`cash` freight (`:788–804`), activates a work order under scheduler qualification (`:742–787`).
- **Scheduler/Night caller.** `labor-system.ts#runNightDomainPasses:606–611` settles bookings with state-derived effect inputs `contractorBookingEffectInput` (`:553–579`) that can supply spray/plant data but no trucking delivery; `scheduler/index.ts#operatorQualifiedForOperation:239–307` gates real haul activation.
- **Persisted state + invariants.** Booking `productId: 'trucking'` distinguishes it from `custom_work` (`custom-job-market.ts:172–179`) and delivery `kind: 'delivery'` (`logistics.ts:725–740`); work-order/field invariants at `invariants.ts:946–959`.
- **Observation/alert.** `haul_load` names `activate_work_order` (`logistics.ts:829`); contractor observation has no next-step hint (`observe-views.ts:2372–2384`).
- **Ledger/NAV settlement.** Hire posts `contractor_expense`; real delivery posts `marketing` freight and later sale revenue. The two are independent; no trucking booking creates a receivable.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

- **Exposed:** pass.
- **Reachable:** pass — delivery gates are reachable through separate tools.
- **Executed:** partial — real haul activation enforces CDL for hired hands, but the axle helper is unwired (CT-17).
- **Effective:** pass for "hire cannot move grain"; partial for compliance completeness (CT-17).
- **Observable+recoverable:** **fail** — no observation, notice or response names the delivery path as the next enabling tool (CT-06).
- **Settled+durable:** pass — no phantom inventory or receivable.
- **Repeatable+economical:** not verifiable; source shows independent, repeatable paths.

Findings: CT-06, CT-17 (CT-05 cross-reference for hidden machine effect).
