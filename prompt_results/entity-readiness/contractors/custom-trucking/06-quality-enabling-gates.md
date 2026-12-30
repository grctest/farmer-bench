# Stage 06 — Quality of service and enabling-tool gates

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## Intent

Hiring `trucking` must not bypass the real trucking gates: CDL or the 150-mile
farm exemption, axle limits, load weight, bin stock and buyer receiving
windows remain enforced on the actual delivery path. The observation must
distinguish "capacity booked" from "grain delivered"; a caller-supplied label
cannot turn a booking into inventory movement.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| CDL / farm exemption gate | `cdlGateForHaul` requires `cdl` cert when not within `exemptMiles`; `FARM_CDL_EXEMPT_MILES = 150` — `task-assignments.ts#cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES` | source-verified |
| Operator qualification for haul | owner & worker paths both call `cdlGateForHaul` before binding a haul order — `scheduler/index.ts#operatorQualifiedForOperation` | source-verified |
| Exemption distance | `haulMilesForKm(distanceKm) <= exemptMiles`; `seam?.cdlExemptMiles ?? FARM_CDL_EXEMPT_MILES`, seam capped at 149 by invariants — `task-assignments.ts`, `invariants-foundation.ts` | source-verified |
| Existing work-order activation re-checks CDL | scheduler activation / `operatorQualifiedForOperation` — `scheduler/index.ts` | source-verified |
| GVW / axle limits on real haul | `haulComplianceVerdict` rejects `GVW_BREACH` over 80,000 lb and `AXLE_FROST_LIMIT` in months 2–4 via `axleLimitLb` — `scheduler/index.ts`, `calibrated-livestock.ts#axleLimitLb` | source-verified |
| Trucking booking does not waive gates | no call to compliance gates inside `hire_contractor` trucking branch; the recorded-only booking creates no `haul_grain` order — `hire-contractor.ts` | source-verified |
| Caller label cannot move grain | no caller grade/weight/lot field is read into inventory on the trucking branch; immediate branch only echoes `recordedLotId`/`recordedBushels` | source-verified |
| Delivered vs booked distinction | response/observation/notice publish `recordedOnly` and `nextEnablingTool: 'haul_load'`; settlement notice says "no grain moved" | source-verified |
| Real delivery tools exist separately | `schedule_delivery` / `scheduleHaul` / `haul_load` are independent tools; `hire_contractor` description directs to them | source-verified |
| Spray PPE/cert gates | Not relevant to trucking; spraying branch keeps its own gates | source-verified (n/a) |

## Complete trace (stage 06)

- **Public tools / actions** — `hire_contractor` (booking), and the real
  delivery path: `schedule_delivery`, `haul_load`, `activate_work_order`,
  `settle_elevator` (unchanged by trucking).
- **Schema** — trucking `hire_contractor` accepts no field that can bypass a
  gate. The real path accepts `lotId`, `bushels`, `dest`, `machineId`,
  `operatorId` under its own schemas.
- **Availability** — `hire_contractor` is `M/A/E`, external-labour gated.
- **Handler** —
  - trucking branch of `hireContractorToolEntry`: no `effectData`, no
    `applyCropWorkOrderCompletion`, no `applySprayWorkOrder`.
  - real path: `scheduler/index.ts` `operatorQualifiedForOperation`,
    `haulComplianceVerdict`, and work-order activation callers check CDL/axle
    before binding.
- **Engine mutation** — trucking: `postLedgerEntry`, crew marker, optional
  `scheduled` item. Real path: `haul_grain` work order, settlement receipts.
- **Scheduler/Night caller** — `createSchedulerSystem` runs the gates; the
  trucking booking is not scheduled as a haul (recorded-only settlement).
- **Persisted state / invariants** — `effectKind: 'recorded_only'`; work-order
  effect `haul_grain` is validated in `invariants-foundation.ts`.
- **Observation / alert** — `contractor.bookings` carries `recordedOnly` and
  `nextEnablingTool`; settlement notice names the delivery path.
- **Ledger / NAV** — trucking expense only; the real delivery posts its own
  freight/receivable once.
- **Exact source symbols** — `cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES`,
  `operatorQualifiedForOperation`, `haulComplianceVerdict`,
  `axleLimitLb`, `isHaulOperation`, `hireContractorToolEntry`.

## Verdict

Pass. The recorded booking is intentionally gate-free because it performs no
transport; every real haul gate remains on the operator-driven delivery path.
The one residual risk is the immediate trucking branch's requirement to name a
lot (F-06) — it does not weaken any gate, it only adds a confusing extra
argument.
