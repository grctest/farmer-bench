# Stage 6 — Quality of service and enabling-tool gates

**Stage verdict: Not functional.** The normal `spray_field` path enforces label/legal gates, but the booked contractor spray never goes through it. Night settlement applies a synthetic, ungated spray using the first spray work order found anywhere in state; a hired crew also does not substitute for the owned sprayer/operator requirement on `spray_field`.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `spray_field` enforces scouting threshold | `field-work.ts:126-134` `sprayThresholdBlock` → `field-work-resistance.ts:90` | source-verified |
| Label rate/crop-stage/buffer/PHI/REI/pollinator gates on normal spray | `registry-work-orders.ts:1076-1127` `checkStandardSprayBlocks`, `:1130-1145` `applySprayLabelChecks` (non-legal cuts logged), `work-order-label-checks.ts:86,425` | source-verified |
| Certified operator required at activation | `registry-work-orders.ts:1067-1068` comment + `maybeActivateCropWorkOrder(..., {requireRunnable:true})` `:1170-1173` | source-verified |
| Booked contractor spray bypasses all of the above | `coop-system.ts:342-362` builds synthetic order and calls `applySprayWorkOrder` directly; no `createSprayWorkOrder` / block checks in `coop-system.ts` | source-verified |
| Cross-field/cross-chemical misapplication possible | `labor-system.ts:558-570` first `spray_field` work order in state supplies `productId`/`rateLPerAcre`; `coop-system.ts:328-352` applies it to the booked field | source-verified |
| Pollinator/bee-hazard gate applies only as efficacy factor at Night, not a refusal | `crop-operations.ts:620-635` `bloomWithoutNotice ? 0.9 : 1`; no block in `coop-system.ts` | source-verified |
| Hired crew waives operator requirement | **No** (advertised contract says it does not): `field-work.ts:125` and `registry-work-orders.ts:1170-1173` require a runnable owned machine/operator | source-verified |
| Rejection leaves booking recoverable | Booking remains in `state.scheduled` until cancelled or settled; `cancel_contractor_booking` removes it (`machinery.ts:1485-1487`) | source-verified |
| Caller label cannot bypass chemical gate at booking | Booking stores no chemical label at all (CS-01); the gate is simply absent on the auto-apply path | source-verified |

## Full trace

**Public tool/action + exact schema.** `spray_field` (`field-work.ts:120-136`) with required `fieldId|field_id`, `productId|product_id`, `rateLPerAcre|rate_l_ac` (`registry.ts:267-271`); optional ticket/setup fields at `registry-work-orders.ts:970-1037`. `hire_contractor` books capacity (CS-03 schema gap). `manage_sprayer` / `notify_pollinators` are separate tools; the Night contractor path does not consult them as gates.

**Registration/availability predicate.** `spray_field` phase M/A/E (`field-work.ts:123`), no domain prerequisite. `hire_contractor` phase M/A/E + external labour (stage 1). No enabling-tool dependency is registered on either side.

**Handler.** `field-work.ts:126-135` → `createSprayWorkOrder` (`registry-work-orders.ts:893-1207`). Night handler: `coop-system.ts:321-399`.

**Engine mutation.** Normal spray: inventory reservation, work order creation, activation, completion (`registry-work-orders.ts:1038-1052,1148-1173`; `crop-operations.ts:867-905`). Night contractor: `applySprayWorkOrder` on synthetic order (`coop-system.ts:353-362`) consumes chemistry inventory (`crop-operations.ts:474-529`) and moves pest/disease/residue/quality (`:530-690`).

**Scheduler/Night caller.** Normal spray completes via scheduler work-order system (`scheduler/index.ts`, `createStandardSystems`); contractor spray via `labor-system.ts:606-611` → `coop-system.ts:479`. The two paths are independent, so a single field can receive both a scheduler spray and a Night contractor spray (double application is source-possible, not runtime-probed).

**Persisted state + invariants.** Normal spray stores `effectData.kind='spray_field'` with product/rate/setup on the work order (`registry-work-orders.ts:1152-1167`). Booking stores only service/week/crew-days/cost (`contractor-capacity.ts:191-199`; `machinery.ts:1149-1159`). No invariant couples them.

**Observation/alert.** `withRecordedSprayMode` (`field-work.ts:134`) records mode; `pollinatorNoticeActive` is reported in `createSprayWorkOrder` output (`registry-work-orders.ts:1186-1190`). `hire_contractor` immediate rejection names `spray_field` but is not a state alert (stage 11). No alert names the gate that closed on the Night path.

**Ledger/NAV settlement.** Normal spray prices chemistry via `crop_protection` / `inventory` ledger (`crop-operations.ts:510-529`); contractor spray charges the locked cost once at Night (`coop-system.ts:480-492`) and also consumes chemistry inventory without a separate cash posting for chemistry (inventory value is credited at `:510-529` using synthetic order id).

**Findings:** CS-01 (Critical), CS-04 (High), CS-08 (Medium).
