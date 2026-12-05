# Stage 4 — Mechanical control

Tools: `start_work_order operation=weed tool=weeder|hoe` (scheduler.ts:337-364 → registry-work-orders.ts#createOperationWorkOrder) + `activate_work_order` (registry-work-order-activation.ts:863-951) → completion crop-operations.ts:1581-1681 → Night charge weedCompletionCharges (agronomy.ts:734-771).

| Element | Evidence (source-verified) |
|---|---|
| Schema/registration | start_work_order M/A/E, schemaWithExtraArgs requiredAttachmentId etc. (scheduler.ts:343-348); `tool` key admitted via fallback JSON |
| Tool selection | createOperationWorkOrder weed branch (registry-work-orders.ts:1001-1011): rawTool accepted as configuredAttachmentId **only if it matches an owned machineId/equipmentId**, else ignoredToolArg=true (echoed in ignoredArgs). Literal `weeder`/`hoe` match only if fleet equipmentId is exactly that. weedToolForOrder (application-constraints.ts:997-1022) then resolves hoe only if equipmentId includes 'hoe' and not 'weeder', else 'weeder' |
| Activation gates | Hoe non-rowcrop, row spacing <0.3, CANOPY_CLOSED, seedbank<MIN_WEED_SEEDBANK_FOR_PASS, large stage (activation:863-951) — all derived from *bound machine's* resolved tool, not requested tool |
| Completion | weedToolDecision (application-constraints.ts:911-966): herbicide always allowed eff1; hoe non-rowcrop rejected; large mechanical rejected; weeder+small eff1, hoe+medium eff1 (row), weeder+medium 0.55, else 0.7. Failed (!allowed) → mechanicalSeedbankAfter(…,0,true) spreads seed + sprayDamage. Allowed → seedbank cut by efficacy×timing×(1−stamp.factor×share) |
| Charges | Night weedCompletionCharges: only orders with lastProgressTick===completedClock.ticks, deduped by structured tag ledgerRecordsWeedOrder (agronomy.ts:702-710,742). Tool for charge re-resolved via weedToolForOrder / herbicide-attachment heuristic (:745-752); price = pestTreatmentChargeCents(profile,acres) if settled weed profile else weedPassChargeCents(tool,acres) from WEED_TOOL_ECONOMICS weeder800/hoe1400/herbicide2800 c/ac (application-constraints.ts:1620-1630). settleAgronomyCharges posts combined weed+b payout (agronomy-charges.ts:68-87); withWeedOrderTags tags postings from beforeCount (agronomy.ts:712-727) |
| Persisted | seedbank, sprayDamage, weedResistance stamp; order complete |
| Observation | WEED_RESISTANCE_STAMPED notice; activation codes specific |
| file:symbol | registry-work-orders.ts#createOperationWorkOrder; application-constraints.ts#weedToolForOrder/#weedToolDecision/#WEED_TOOL_ECONOMICS; agronomy.ts#weedCompletionCharges/#ledgerRecordsWeedOrder/#withWeedOrderTags; agronomy-charges.ts#settleAgronomyCharges |
| Evidence | source-verified |
| **Gate verdict** | **Fail (Reachable/Effective for requested tool)** — H-41-2: agent requesting hoe on a weeder-bound fleet silently gets weeder efficacy/price (800 vs 1400 c/ac) with only ignoredArgs disclosure; M-41-1 transformed: exact-tick charge window + burst-posting tagging |
