# Stage 2 — What the hire actually does versus what it only records

Stage 2 asks whether paying for `combine_harvest` produces a real mature-crop harvest through a synthetic `WO-CONTRACTOR-HARVEST` reaching `applyCropWorkOrderCompletion`, rather than a ledger line/notice. Verdict: **partially functional** — the immediate-use branch does settle real grain, but the documented future-window booking branch charges in full and harvests nothing, and a non-mature immediate hire is silently charged instead of refused (CCH-01, CCH-04). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `hire_contractor` single entry, phase `M/A/E`, complete fallback schema |
| Reachable | Pass | `fieldId` resolved from state; mature stand required only for real effect |
| Executed | Partial | Immediate branch reaches `applyCropWorkOrderCompletion`; future branch reaches Night settlement only |
| Effective | Fail for future bookings | `combine_harvest` → `haul` → no field effect (`coop-system.ts:287-295`, `:398`) |
| Observable + recoverable | Fail | Non-mature immediate hire returns `effect: 'recorded'` with no enabling tool (CCH-04) |
| Settled + durable | Partial | Cash posts once on both paths; grain only on immediate mature path |
| Repeatable + economical | Fail for future bookings | Full cost debited with zero tonnage |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Immediate hire builds `WO-CONTRACTOR-HARVEST` with `harvest_crop` effect | `machinery.ts:1239-1270` | source-verified | pass |
| E2 | Synthetic order reaches `applyCropWorkOrderCompletion` only when `cropStand.stage === 'mature'` | `machinery.ts:1240-1243`, `:1271-1278` | source-verified | pass (immediate only) |
| E3 | Maturity gate inside completion throws for non-mature stand | `crop-completion.ts#applyCropWorkOrderCompletion:788-792` | source-verified | pass |
| E4 | Completion clears stand, mints graded lot, posts harvest log | `crop-completion.ts:1348-1375`, `#harvestToInventory:1152` | source-verified | pass |
| E5 | Non-mature immediate hire still charges, adds a `complete` work order and +2 reputation | `machinery.ts:1280`, `:1317-1329`, `:1370-1406` | source-verified | fail (CCH-04) |
| E6 | Future booking builds an effect order | `coop-system.ts#contractorBookingWorkOrder:280-318` | source-verified | partial |
| E7 | `combine_harvest` mapped to `haul` on the future path | `coop-system.ts:287-295` | source-verified | fail (CCH-01) |
| E8 | Night field effect has no `haul`/harvest branch | `coop-system.ts#contractorBookingFieldEffect:321-399` (fall-through `:398`) | source-verified | fail (CCH-01) |
| E9 | Night settlement posts full locked cost and emits `CONTRACTOR_BOOKING_SETTLED` | `coop-system.ts#settleDueContractorBookings:479-512` | source-verified | fail (CCH-01) |
| E10 | Night caller is live | `labor-system.ts#runNightDomainPasses:583-614` (call at `:606`); `systems.ts:195-197` passes crops | source-verified | pass |
| E11 | No `combine_harvest` harvest branch anywhere else | repo-wide search: only `contractor-capacity.ts:15,27,40,56`, `custom-job-market.ts:105`, `advanced-systems.ts:114`, `machinery.ts:93,954,1225` | source-verified | confirms E8 |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (`action: hire_contractor`, phase `M/A/E`) with `service: 'combine_harvest'`, `fieldId`, `acres`, and either no window (immediate use) or `startDay`/`bookOnly` (future window). Keys admitted by `input-schema-fallbacks.json → tools.hire_contractor`; dispatcher validation selects `validationInputSchema` (broad) at `tool-validation.ts#validateToolArgs:54`.
- **Registration / availability predicate.** `registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:510` (external labour), `#findTool:471`; dispatcher external-labour gate `dispatcher.ts:966-979`.
- **Handler.** Immediate: `machinery.ts:1192-1425`. Future: `machinery.ts:1016-1191` creates a `scheduled` item of `kind: 'contractor_booking'` with `productId: service`, `supplierId: fieldId`, `quantity: crewDays`, `amountCents: lockedCostCents` (`:1149-1159`).
- **Engine mutation.** Immediate mature: `applyCropWorkOrderCompletion` (field stand cleared, `inventory` lot, `harvestLog`, ledger, machinery wear). Future: only `scheduled` item at booking; at Night `settleDueContractorBookings` posts ledger and removes the item without field effect.
- **Scheduler / Night caller.** `runTick` (`tick.ts:80-106`) runs `labor` in canonical order; `createLaborSystem` calls `runNightDomainPasses` only at night (`labor-system.ts:658-665` for owner-only, `:676-679` onward for hired crew); helper passes `crops` catalog (`:552-580`, `systems.ts:195-197`).
- **Persisted state + invariants.** `state.scheduled` item uniqueness asserted by `assertUniqueIds` (`invariants.ts:789`, `:829-831`); `assertScheduledItems` validates only `input_delivery` (`invariants-extra.ts:613-641`), so contractor booking amount/quantity are unvalidated. No invariant requires a harvested crop to accompany a settled contractor expense.
- **Observation / alert.** Settled future booking emits `CONTRACTOR_BOOKING_SETTLED` notice (`coop-system.ts:501-510`) — a success label for a no-harvest outcome. Immediate non-mature returns `effect: 'recorded'` with no `enablingTool` (`machinery.ts:1415`).
- **Ledger / NAV settlement.** Immediate posts `contractor_expense`/cash once (`machinery.ts:1317-1328`) plus optional fuel (`1355-1367`); future posts `contractor_expense`/cash at Night (`coop-system.ts:480-492`). NAV reads cash and inventory through `scoring.ts#computeNav:635-640` / `#scoreFarmRun:813-852`; no tonnage is minted on the future path.
- **Exact source symbols.** `tools/registry/machinery.ts#hire_contractor`; `engine/contractor-capacity.ts#bookContractor`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/coop-system.ts#contractorBookingWorkOrder#contractorBookingFieldEffect#settleDueContractorBookings`; `engine/labor-system.ts#runNightDomainPasses`; `engine/scheduler/index.ts#runScheduler`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/machinery-labor.md:43-47`, `lat.md/scheduler.md:31-35`, `lat.md/crop-operations.md:43-45`, `lat.md/v6-remediation.md:31-35`. Runtime behavior **not re-probed**.

## Findings

CCH-01 (Critical), CCH-04 (High). Fixes and regression scenarios are in `findings-and-fixes.md`.
