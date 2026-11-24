# Findings and fixes — food-safety and traceability farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| FS-2 | High | FIXED | Traceability requires origin; sale block added. |
| FS-1 | Medium | FIXED | Withdrawal bypass closed. |
| FS-3 | Medium | FIXED (residual) | `record_chain_audit` tool added; report advisory. |
| FS-4 | Medium | still-open | Residue before quarantine. |
| FS-7 | Medium | PARTIAL | 2/3 profitable; flags verified bidirectionally; seed 1 unprofitable, no saleability band. |
| FS-5/6/8/9/10 | Low | still-open | Orientation, quarantine, probability, verification, fine gaps. |
| RES-1 | Info | FIXED | Post-v2 fixes intact. |

---

## FS-2 (High) — FIXED: traceability is no longer a two-field check

`src/farmbench/engine/food-safety.ts:182-204`: `traceabilityComplete` still requires non-empty `id`/`productId`, but now also requires a resolvable origin — `seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport` or a non-empty `origin` value/object. The source comment at `:180` states a bare id/productId pair is no longer sufficient. `FinishedGoodSaleBlock` (`:206-222`) returns `TRACEABILITY_INCOMPLETE` for traceability failure and `traceabilityLotId` emits `'UNTRACEABLE'` (`:225-226`). This is the v3 proposed fix; no further action needed.

## FS-1 (Medium) — FIXED: caller-trusted withdrawal closed

`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:956` reads the requested value; `:1009` returns `WITHDRAWAL_TOO_SHORT`; `:1018-1022` computes `withdrawalTicks = Math.max(rule default, precision.withdrawalTicks, requested)` with validation. Passing `withdrawalTicks:0` on a labelled product can no longer bypass the gate. FIXED.

## FS-3 (Medium) — FIXED (residual): chain duties writable

`src/farmbench/tools/registry/foundation.ts:151-153` registers `record_chain_audit`; handled at `:712` and `:752` calling `recordChainAudit`. The v3 "no public writer for food-safety duties" gap is closed. Residual: `chainAuditReport` still has only the `get_chain_audit` consumer and no Night/score cash effect. **Fix (residual):** wire a bounded audit-time premium/penalty into the Night compliance pass or `scoreFarmRun`.

## FS-4 (Medium) — still-open: residue before quarantine

`src/farmbench/tools/livestock/registry-livestock-sales.ts:424` returns `RESIDUE_REJECTED` (with fine) before the `QUARANTINE_BLOCK` check at `:456`. A quarantined, withdrawal-active lot can still be fined. **Fix:** move the quarantine block above the residue draw; add a test asserting `QUARANTINE_BLOCK` and unchanged cash.

## FS-7 (Medium) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json:14-44` records seed 1 −478,835¢ (`profitable:false`) and seeds 2–3 +945,707/+1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold and fails closed when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. **Caveat:** seed 1 remains unprofitable and there is no saleability-specific band; historical ~$56k loss figures are not re-probed. **Fix:** add a documented clean-sale/stewardship signal to conduct scoring and (with external calibration) a saleability band.

## FS-5 (Low) — still-open: thin orientation

`src/farmbench/tools/registry/foundation.ts:87` (`get_herd_status`) still exposes no treatment/withdrawal fields; the numeric countdown lives in `observation.readiness.herdCare`. No residue/lineage read tool exists. **Fix:** add withdrawal/treatment fields to `get_herd_status` and a `get_food_safety_status` read tool.

## FS-6 (Low) — still-open: no proactive quarantine action

`src/farmbench/tools/livestock/registry-livestock-followups.ts` still has no `quarantine` action (only a `quarantined:true` data field at `:225`). **Fix:** add `quarantine`/`release_quarantine` actions via the `livestock-reportable#orderStandstill` seam.

## FS-8 (Low) — still-open: probabilistic meat/egg blocks

`BASELINE_RESIDUE_RISK`/`WITHDRAWAL_RESIDUE_RISK` in `src/farmbench/engine/food-safety.ts` still make withdrawal-active egg/meat sales a draw (~35% pass), so "never blocked" requires self-enforcement. **Fix:** hard-block on `checkLivestockSaleAllowed` for the supplying species before the residue draw, or document the sampling design.

## FS-9 (Low) — still-open: verification gated

`verify_field` still requires a prior work order, machine and operator (`src/farmbench/tools/registry/scheduler.ts`); a lean guardian cannot run feed-audit-style checks standalone. **Fix:** permit standalone `feed_audit`/`bin_probe`/`calibration_check` or add a direct `manage_food_safety_audit` tool.

## FS-10 (Low) — still-open: fine conditional on cash

Residue fine posting is still guarded by sufficient cash in `registry-livestock-sales.ts`, so a cash-poor agent records the violation with no monetary penalty. **Fix:** post a payable obligation when cash is short, mirroring `market-system#futuresSettlementEntries`.

## RES-1 (Info) — FIXED: post-v2 fixes intact

Caller product prices are still rejected, sale paths pay settled lot value, `dry_run` previews residue with no cash mutation, and notice ids are deduplicated (`src/farmbench/core/ids.ts#uniqueNoticeId`). Re-confirmed by symbol presence; not re-probed.

## v3 findings closed by applied fixes

FS-2 (traceability origin), FS-1 (withdrawal clamp), FS-3 public writer, and the already-FIXED RES-1 items. Partial: FS-7 (published flags verified bidirectionally, not universal profitability). Retained still-open/PARTIAL: FS-4, FS-5, FS-6, FS-8, FS-9, FS-10, FS-7 (seed 1 unprofitable) and the FS-3 advisory-report residual.
