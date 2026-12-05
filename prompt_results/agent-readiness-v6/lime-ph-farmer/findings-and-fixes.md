# 58 Findings and fixes (severity-ranked)

All fixes are proposals; no source was modified. Each has a proposed +/− regression (not run).

## L58-1 High — 400 kg hopper cap makes normal `apply_lime` orders impossible
Evidence: `tools/registry-work-order-lime.ts:95-101` (`requestedTons*1000 > LIME_HOPPER_CAPACITY_KG`, constant 400 at :20); refusal data has no `enablingTool`/split guidance. Any rate×acres >0.4 t fails — i.e. essentially all whole-field liming.
Fix: in `createLimeWorkOrder`, replace the hard refusal with a trips plan: `loads = ceil(requestedKg / LIME_HOPPER_CAPACITY_KG)`, stamp `loads` on the `lime_soil` effect (`engine/scheduler/work-orders.ts` lime shape), and scale order duration/fuel by loads in completion; or raise the constant to the bound spreader's catalog capacity and refuse only above it with `enablingTool:'apply_lime'` split guidance (`acresPerPass` in data).
+/− regression: (+) 2 t/ac × 40 ac with kitted spreader + 80 t inventory → one order, loads=200, completes, inventory −80 t, pH shift from 2 t/ac. (−) same call without `lime_spreader_kit` → `LIME_SPREADER_REQUIRED`, zero inventory/ledger delta.

## L58-2 Medium (LP-03, still open) — no completed-soil-test precondition for `recommend_lime`/`apply_lime`
Evidence: `w3-read-tools.ts:296-321` (fallback disclosed in `basis`, empty fieldId defaults to `fields[0]`); `createLimeWorkOrder` contains no soil-test check.
Fix: in `recommend_lime`, require `fieldId` and return `SOIL_TEST_REQUIRED` (enabling `soil_test`) when no available test exists, keeping field-pH mode only behind explicit `basis:'field_ph_override'`; in `createLimeWorkOrder`, warn-or-refuse when the latest test is unavailable/stale beyond the lime window.
+/−: (+) completed test + targetPh → per-zone rates. (−) no test → refusal naming `soil_test`, state unchanged.

## L58-3 Medium — stale-lime observation disagrees with settlement after retest
Evidence: `engine/observe-alerts.ts:2909-2918` omits last-soil-test; `engine/crop-completion-harvest.ts:687-718` passes it.
Fix: pass latest `soilTests.at(-1).availableAt` (and sampledAt>applied check inside `limeStaleStatus`) in `fieldDecisionProjection`.
+/−: (+) lime day 1, retest day 300, read day 320 → projection `limeStale:false` = settlement. (−) no retest → both stale:true, drag 0.97.

## L58-4 Medium — precision-grid prescriptions published before lab turnaround
Evidence: `field-work.ts:1140-1198` persists `zonePlan` at submission; `soilTestResultAvailable` false until `availableAt`.
Fix: persist zones/prescriptions in `settleSoilTestNitrateCredits` (or a Night prescription step in `engine/strip-trials.ts` caller) when the result matures; return `prescriptionsPending:true` at submission.
+/−: (+) day+3 read after turnaround → zones/prescriptions present. (−) submission-day read → no prescription lines yet.

## L58-5 Medium — no lime spend reconciliation (`get_field_budget` is plan-only)
Evidence: `field-work.ts:1790-1815`; `engine/crop-plan.ts#cropPlanBudget` prices caller assumptions.
Fix: add ledger-memo rollup (`Soil testing`, `Apply lime`, purchase memos) to `get_field_status` or a budget read: `limeSpendCents{testCents,purchaseCents,applicationCents}` derived from `postLedgerEntry` memos/accounts.
+/−: (+) after test+lime → rollup equals ledger debits. (−) caller plan with invented figures → rollup unchanged, variance flagged.

## L58-6 Low (LP-02) — VRA lime fan-out exists but is unreachable dead code
Evidence: `createLimeVraWorkOrders` (`registry-work-order-lime.ts:244`) zero callers (grep); `variableRateApply` redirects lime to `apply_lime` (`observability-variable-rate.ts:110`).
Fix: wire a `variable_rate_apply` lime branch (or a tool action) to `createLimeVraWorkOrders` when a completed prescription exists, keeping per-zone refusal lines; delete the export if intentionally abandoned.
+/−: (+) one VRA lime call, 2 zones → 2 priced orders. (−) zone without pH → per-line `UNKNOWN_ZONE`, other zone still books.

## L58-7 Low — `apply_lime` has no declared schema / required-args entry
Evidence: registry entry `field-work.ts:586-594` (no `inputSchema`); absent from `REQUIRED_TOOL_ARGS` (`registry.ts:278`); provider schema is generated fallback, so `tonsPerAcre` alternatives and `spreaderId` are undiscoverable from the exported schema alone (description mentions only `tonsPerAcre`).
Fix: declare `inputSchema` mirroring `createLimeWorkOrder` reads (all four rate aliases, `spreaderId`, zone scope) and add `REQUIRED_TOOL_ARGS.apply_lime` groups `[fieldId|field_id]`, `[tonsPerAcre|…]`.
+/−: (+) `exportToolSchemas()` shows rate alternatives. (−) empty call → boundary `VALIDATION_ERROR` naming the missing group.
