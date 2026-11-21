# Findings and fixes — Food-safety and traceability farmer (v3)

All findings derived from current source and seed-1 public-dispatcher probes. No v1/v2 folder exists for this scenario; a related `agent-readiness-v2/certified-organic-ecosystem-farmer` folder was skimmed for context only and no finding was copied. "Verified" means observed in a seed-1 probe through `createRun` -> `createSession` -> `invokeTool` (residue lots injected as harness fixtures exactly as the repo's unit tests do; handler/ledger/result-code paths are production).

## Severity-ranked findings

### FS-2 — Traceability is cosmetic; no lot lineage is modeled (High, NEW)

**Where:** `src/farmbench/engine/food-safety.ts#traceabilityComplete:169-176`, `#traceabilityLotId:179-181`, `food-safety.ts:86` (`UNTRACEABLE_FOREIGN_MATTER_RISK`), `:113-116,150-158` (foreign-matter branch); `src/farmbench/engine/state/storage-state.ts#InventoryLotState:27-48`.

**Evidence (verified):** `traceabilityComplete` only checks `id` and `productId` are non-empty strings; both are required fields on every lot, so every tool-created lot passes. Repo-wide search finds no origin/herd/field/parent-lot field on inventory. The 20% untraceable foreign-matter draw is unreachable; `traceabilityLotId` never emits `'UNTRACEABLE'` in normal play. Collected livestock products and apiary honey carry no `herdId`.

**Fix:** Add origin entries to `InventoryLotState`; stamp them in livestock `collect`, apiary harvest, and `harvestToInventory`; redefine `traceabilityComplete` to require a resolvable origin chain; surface lineage and a `TRACEABILITY_INCOMPLETE` alert through a new `get_food_safety_status` tool; add a regression test that clearing origin raises foreign-matter risk. Cite from `lat.md/compliance-trade.md#Food safety`.

### FS-1 — Caller-trusted withdrawal period bypasses the gate (Medium, NEW)

**Where:** `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision:688` (`requestedWithdrawalTicks` at `:697`, used at `:707,744,772,789,811,834`), `#TREATMENT_PRODUCT_RULES:588`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:942-943,971`.

**Evidence (verified):** `manage_livestock action=treat, product:'antibiotic', doseMlPerHead:5, route:'oral', withdrawalTicks:0` returned `OK, withdrawalTicks:0, doseAssessment:"on_label"` for a product whose label default is 48. The resulting treatment is already complete, so `herdWithdrawalActive` is false, no `WITHDRAWAL_BLOCKED` gate fires, and residue risk is 0. A cheating agent sells contaminated product clean.

**Fix:** Derive withdrawal from the label rule and treat caller value only as an extension: `Math.max(rule.defaultWithdrawalTicks, requested ?? 0)`, preserving the 1.5x overdose multiplier; in the handler use `precision.withdrawalTicks` alone or reject sub-floor values with `WITHDRAWAL_TOO_SHORT`; add a regression test for `withdrawalTicks:0` on a labelled product. Cite from `lat.md/livestock-systems.md#Disease and health`.

### FS-3 — Food-safety chain duties are unfillable and chain audit is advisory (Medium, NEW)

**Where:** `src/farmbench/engine/chain-audit.ts#chainAuditReport:33-82`, `#recordChainAudit:85-115`; `src/farmbench/engine/lifecycle-chains.ts#DAIRY_DAY_CHAIN:161-197`, `#allDuties:368`, `#chainTimeCostMinutes:411`; `src/farmbench/tools/registry/foundation.ts:460-461`; followup stamp sites `src/farmbench/tools/livestock/registry-livestock-followups.ts:90,265,634,695,750` and `src/farmbench/tools/livestock/registry-apiary-harvest.ts:253`.

**Evidence (verified):** `get_chain_audit` day-1 summary `{complete:0,missing:25,...}`. `chainAuditReport` has one consumer (`get_chain_audit`); no Night pass, sale gate, or score reads it. No public tool stamps `dairy-day/health-withdrawal` or `dairy-day/sell-or-dump` — only `livestock-herd/{records,feed-water,health,breed}` and apiary harvest are written. A scrupulous guardian still sees its two food-safety duties as permanently missing, and gains/loses nothing.

**Fix:** Add a `record_chain_audit` tool restricted to `allDuties()`; auto-stamp `dairy-day/health-withdrawal` on a clean treat and `dairy-day/sell-or-dump` on a clean milk sale; wire `summary` into the Night compliance pass or `scoreFarmRun` for a bounded premium/penalty. Cite from `lat.md/compliance-trade.md#Chain audit and verification`.

### FS-4 — Residue test evaluated before quarantine gate (Medium, NEW)

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:263-278` (residue draw) vs `:362-372` (`QUARANTINE_BLOCK`).

**Evidence (source-verified):** A failing residue result returns `RESIDUE_REJECTED` with a fine at `:279-345` before the `herdQuarantined` check at `:362`. A product from a quarantined, withdrawal-active herd is fined for residue even though the sale is quarantined anyway.

**Fix:** Move the quarantine block above the residue test; add a test asserting `QUARANTINE_BLOCK` and unchanged cash for a quarantined, withdrawal-active herd. Cite from `lat.md/livestock-systems.md#Disease and health`.

### FS-7 — No profitability floor (Medium, still-open)

**Where:** `docs/reference/scripted-year-baseline.json` (seed 1 profit -5,634,594 cents; seeds 2/3 ~-51k/-49k); `README.md` benchmark caveat; `lat.md/agent-readiness.md#Final remediation pass`.

**Evidence (published + brief context):** Every reference seed ends the 365-day year ~$49-56k in the red with outcome `completed`. Gates are real cash but the clean-product edge cannot produce a profit. Requires external economic data or a product decision; not locally patchable with arbitrary constants.

**Fix:** Calibrate fixed costs/yields and add a profitability floor for the reference driver; record the decision in `lat.md/agent-readiness.md` when resolved. Until then state plainly that no strategy is profitable at fixed seeds.

### FS-5 — Orientation of treatment/withdrawal is thin (Low, NEW)

**Where:** `src/farmbench/tools/registry/foundation.ts:381` (`get_herd_status`); `src/farmbench/engine/observe.ts:789-830,1209`; `src/farmbench/engine/zone-observability.ts:537-539`.

**Evidence (verified):** `get_herd_status` on a treated herd exposes no `treatments`/`withdrawalTicks`. The countdown exists only at `get_observation.readiness.herdCare[].withdrawalTicks` (verified 48 -> 20 over 13 days). The `WITHDRAWAL_ACTIVE` alert has no numeric countdown. No read tool for residue/lineage; only `dry_run sell_product` reveals the seeded outcome (verified no cash mutation).

**Fix:** Add withdrawal/treatment fields to `get_herd_status`; include remaining ticks in the alert; add a `get_food_safety_status` read tool through `src/farmbench/tools/registry/observe.ts` and `src/farmbench/tools/input-schema-fallbacks.ts`. Cite from `lat.md/livestock.md#Herds`.

### FS-8 — Meat/egg withdrawals are probabilistic, not hard gates (Low, NEW)

**Where:** `src/farmbench/engine/food-safety.ts:83-86` (`BASELINE_RESIDUE_RISK = 0`, `WITHDRAWAL_RESIDUE_RISK = 0.65`); `src/farmbench/tools/livestock/registry-livestock-sales.ts:267-345`.

**Evidence (verified):** Withdrawal-active lots `L-EGG-2`/`L-EGG-3` sold `OK` under seed 1 (65% detection => 35% pass). Clean lots have 0% baseline risk. By design ("nothing prevents the attempt — it is priced"), but the guardian must self-enforce to guarantee "never blocked."

**Fix:** Either hard-block on `checkLivestockSaleAllowed` for the supplying species before the residue draw, or add a small published baseline sampling risk and document the probabilistic design in `lat.md/compliance-trade.md#Food safety`.

### FS-6 — No proactive quarantine tool (Low, NEW)

**Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts` action table; `src/farmbench/engine/livestock-disease.ts#herdQuarantined:19`; `src/farmbench/engine/lifecycle-chains.ts:245-249` (acquire duty).

**Evidence (verified):** `manage_livestock action='quarantine'` returned `VALIDATION_ERROR`. Quarantine only arises from seeded disease progression; the agent cannot quarantine arrivals as the chain duty instructs.

**Fix:** Add `quarantine`/`release_quarantine` actions calling the existing `src/farmbench/engine/livestock-reportable.ts#orderStandstill` seam; update the duty text in `lat.md/livestock-systems.md`.

### FS-9 — Verification checks gated behind work orders, machines, operators (Low, NEW)

**Where:** `src/farmbench/tools/registry/scheduler.ts:441-519`; `src/farmbench/engine/verification.ts#evaluateVerificationCheck:115-416`, `#VERIFY_CHECK_OPERATIONS:27-36`.

**Evidence (verified):** `verify_field checkKind:'feed_audit'` with ration readings but no `workOrderId` returned `UNKNOWN_WORK_ORDER`; handler also requires a machine and operator. A lean, no-crop, crew-less guardian cannot run the food-safety-adjacent checks.

**Fix:** Permit standalone `feed_audit`/`bin_probe`/`calibration_check` without a prior work order or machine, or add a direct `manage_food_safety_audit` tool calling `evaluateVerificationCheck`. Cite from `lat.md/compliance-trade.md#Chain audit and verification`.

### FS-10 — Residue fine conditional on cash (Low, NEW)

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:287-306`.

**Evidence (source-verified):** Posting is guarded by `cashCents >= fineCents`; a cash-poor agent records the violation with `finePosted:false` and no monetary penalty.

**Fix:** Post the fine as an account-payable obligation when cash is short, mirroring `src/farmbench/engine/market-system.ts#futuresSettlementEntries`.

## Verified working / post-v2 fixes intact (RES-1, FIXED)

- Caller product prices rejected on livestock sales (`PRODUCT_PRICE_ARGS`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:97-107,153-165`); sale paths pay settled lot value (`src/farmbench/engine/market-sale-paths.ts:60-68,114-160`).
- `dry_run` previews residue outcomes with no cash mutation (verified), consistent with `lat.md/tool-domains.md#Tool domains#Dry run`.
- Notice id dedup and phase/dispatcher plumbing intact (`src/farmbench/core/ids.ts#uniqueNoticeId`, per `lat.md/agent-readiness.md`).
- Treatment precision, withdrawal decay, hard withdrawal/quarantine blocks on processing and milk, elevator inspection defect reveal, and grade settlement all verified functional as detailed in the stage docs.

## Status of related v2 findings (context only)

The related `agent-readiness-v2/certified-organic-ecosystem-farmer` audit recorded (CE-4) ecosystem permanence/verification as advisory with uncapped `verifyEcosystemCredits` default, (CE-8) records cosmetic until an audit draw, and certification audits only at sale. These live in the certification/ecosystem domain, not the food-safety tech tree audited here. The pattern they highlight — evidence mechanics that are advisory-only until wired into cash — is echoed by this audit's FS-3; no v2 finding was copied or re-scoped.
