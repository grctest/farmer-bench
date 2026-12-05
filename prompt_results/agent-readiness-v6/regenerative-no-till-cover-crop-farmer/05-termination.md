# Stage 5 — Termination

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Path / tool | Registration | Handler → mutation | Scheduler caller | Persisted state | Observation | Ledger | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `terminate_intercrop` `fieldId|field_id` | `intercroppingToolEntries` order 153, phase `M/A/E`, **synchronous, no cost/work order** | Registry: if no active companion and no bound `terminate_cover` order → `ENABLING_TOOL_REQUIRED` naming `terminate_crop`/`start_work_order`; else `intercropping.ts#terminateIntercrop`: age ≥30 d (`INTERCROP_MIN_TERMINATION_AGE_DAYS`) else `PRECONDITION_FAILED`; banks **fixed profile N** via `soil.ts#applyNutrients`, residue += 0.6×`forageKgHa`, sets `forageKgHa=0`, stamps terminated | None (direct) | `intercrop.terminatedYearIndex/Day` | `get_intercrop_status.terminationEligible`; alerts | None (cost 0 in data) | source-verified | Partial (F22-03/F22-08) |
| `terminate_cover` work order (`start_work_order` / `terminate_crop` zone fan-out) | Operation in `scheduler/work-orders.ts` list; builder `registry-work-orders.ts#createTerminateWorkOrder` (refuses healthy non-cover stand `NOT_A_COVER`) | Completion `crop-operations.ts#applyFieldOperationCompletion` → `applyCoverTermination`: whole-field cover_mix/alfalfa → catalog N credit scaled by biomass fraction (`COVER_MIX_NITROGEN_CREDIT_LB_AC` ×1.12085), residue += 0.6×biomass, stand removed, one-time soil-service credit 5,000 ¢/ac guarded by `serviceCreditPostedYearIndex` + history watermark; **then** if intercrop still active, `terminateIntercrop` also runs on the same field | `scheduler/index.ts` completion loop (lines 2311–2351), `isZoneDEOp('terminate_cover')` zone path via `applyZoneDECommit`/`crop-zone-commit.ts` case `terminate_cover` | Stand removed or terminated marks; history `cover_mix` once per crop-year (`withFieldHistoryOncePerCropYear`) | Work-order status, field status | Service credit posts cash/other_income once per field-year; work costs via scheduler | source-verified | Partial (F22-03) |
| `till` order as termination attempt on no-till field | Booking via `createOperationWorkOrder` | Refused at booking `TILLAGE_SYSTEM_CONFLICT` (`NO_TILL_FORBIDS_TILL`) — useful refusal naming the policy; on conventional fields a `till` pass does **not** call `applyCoverTermination` (till branch only moves residue/compaction/seedbed/weed) | — | No state change on refusal (handler returns input state) | Refusal data `{fieldId,tillageSystem,reason}` | None | source-verified | Pass |

## Trace

Minimum age is enforced in the engine (30 d for companion seam; whole-field cover termination has no age gate in `applyCoverTermination` — biomass fraction scales the credit, so a day-1 cover_mix termination credits ~0 N but still removes the stand and can post the once-per-year service credit if biomass fraction and the watermark allow: service credit requires `isCoverMix && !coverCreditAlreadyPosted`, amount is **full** `COVER_MIX_SERVICE_CREDIT_CENTS_AC × acres` regardless of biomass fraction (lines 1437–1444). A token cover_mix stand terminated at near-zero biomass can therefore post the full per-acre service credit once per field-year. That is a design-questionable money path — recorded within F22-03's fix scope (scale or gate the service credit by biomass fraction) rather than inflated to its own finding, because the stand must still be planted, watered through ticks to set `forageKgHa`, and the credit is once per field-year.

**Double-credit path (F22-03)**: `plant_field cover_mix` (whole stand, biomass in `forageKgHa`) + `plant_intercrop clover` (companion, same `forageKgHa` pool topped up) are jointly reachable — `plantIntercrop` has no stand check. A completing `terminate_cover` order first banks cover_mix N + 0.6×biomass residue (leaving `forageKgHa` untouched), then `terminateIntercrop` banks the full companion profile N + 0.6×the same biomass residue again. One biomass pool pays twice.

Direct-tool path defect (F22-08): when a bound `terminate_cover` order exists but no companion record does, the registry falls through to `terminateIntercrop`, which returns `UNKNOWN_FIELD` (field exists; intercrop undefined) with no enabling tool — a misleading code for a recoverable state.

`residueFateNitrogenCreditKgHa` (`soil.ts` line 960) is explicitly advisory — its own comment states no caller threads residue fate and both helpers must not be posted together. Verified: no second posting exists in the live paths above (single `applyCoverTerminationNitrogen` call site). Not a finding; recorded as a guarded dead helper.

## Gate verdict: Partial

Exposed ✓ Reachable ✓ Executed ✓ Effective ✗ on the joint-seam path (F22-03) Observable ~ (F22-08 code) Settled ✓ (service credit once-per-year watermark) Durable ✓. The no-till `till` refusal is the requested "useful refusal" and passes.
