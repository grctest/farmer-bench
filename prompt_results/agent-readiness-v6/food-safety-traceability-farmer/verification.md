# Verification - food-safety and traceability farmer

## What was done

- Read the full prompt and the existing top-level `lat.md/*.md` design docs
  (`compliance-trade`, `livestock-systems`, `livestock`, `marketing-channels`,
  `crop-operations`, `tool-catalog`, `tool-plumbing`, `tools`, `scheduler`,
  `scoring`, `finance`, `finance-night`, `land-water`, and others as needed).
- Traced `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` ->
  `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` ->
  `invokeTool` -> handlers -> engine -> Night/scheduler -> observation ->
  ledger/NAV -> invariants.
- Grep-verified every symbol named in prompt §4 (table below).
- No tests, lint, check chain, script, provider or runtime probe was run. Runtime
  behaviour is **not re-probed**; seed/ruleset/opening scenario/horizon were not
  executed (the persona horizon is 365 days).

## Symbol existence check (prompt §4)

| Symbol | Found at | Export |
| --- | --- | --- |
| `registry.ts#TOOL_REGISTRY` | `tools/registry.ts:584` | exported |
| `registry.ts#providerVisibleTools` | `tools/registry.ts:771` | exported |
| `registry.ts#availableToolsForState` | `tools/registry.ts:745` | exported |
| `registry.ts#exportToolSchemas` | `tools/registry.ts:837` | exported |
| `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | `tools/input-schema-fallbacks.ts:280` | exported |
| `input-schema-fallbacks.ts#fallbackArgKeysFor` | `tools/input-schema-fallbacks.ts:966` | exported |
| `tool-validation.ts#validateToolArgs` | `runner/tool-validation.ts:106` | exported |
| `registry-types.ts#normalizeToolArgKeys` | `tools/registry-types.ts:358` | exported |
| `dispatcher.ts#invokeTool` | `runner/dispatcher.ts:967` | exported |
| `w3-read-tools.ts#foodSafetyStatusTool` | `tools/registry/w3-read-tools.ts:398` | module-local const, registered at `:657` |
| `foundation.ts#herdStatus` | `tools/registry/foundation.ts:253` | module-local, dispatched at `:1048` |
| `observe.ts#buildObservation` | `engine/observe.ts:2965` | exported |
| `registry-livestock-husbandry.ts#treatLivestock` | `tools/livestock/registry-livestock-husbandry.ts:964` | module-local, dispatched at `:1568` |
| `livestock-health.ts#recordTreatment` | `engine/livestock-health.ts:142` | exported |
| `livestock-health.ts#checkLivestockSaleAllowed` | `engine/livestock-health.ts:199` | exported |
| `livestock-health.ts#withdrawalTicksRemaining` | `engine/livestock-health.ts:173` | exported |
| `food-safety.ts#residueTestOutcome` | `engine/food-safety.ts:198` | exported |
| `food-safety.ts#matchingWithdrawalActive` | `engine/food-safety.ts:75` | exported |
| `food-safety.ts#traceabilityComplete` | `engine/food-safety.ts:382` | exported |
| `food-safety.ts#finishedGoodSaleBlock` | `engine/food-safety.ts:414` | exported |
| `registry-livestock-sales.ts#sellLivestockProduct` | `tools/livestock/registry-livestock-sales.ts:410` | exported |
| `registry-livestock.ts#sellLivestock` | `tools/livestock/registry-livestock.ts:2572` | module-local, dispatched at `:3298` |
| `markets.ts#marketsToolEntries` | `tools/registry/markets.ts:243` | exported |
| `livestock-sale-gate.ts#livestockSaleGate` | `engine/livestock-sale-gate.ts:405` | exported |
| `value-added-processing.ts#processValueAddedBatch` | `engine/value-added-processing.ts:618` | exported |
| `value-added-processing.ts#finishedGoodSaleGate` | `engine/value-added-processing.ts:433` | exported |
| `markets.ts#sellFinishedGoodLot` | `tools/registry/markets.ts:138` | module-local, called at `:749` |
| `postharvest.ts#processHarvestLot` | `engine/postharvest.ts:425` | exported |
| `elevator.ts#inspectionDefectReveal` | `engine/elevator.ts:775` | exported |
| `logistics.ts#logisticsToolEntries` | `tools/registry/logistics.ts:932` | exported |
| `market-system.ts#applyDeliveryWindowMisses` | `engine/market-system.ts:881` | exported |
| `market-system.ts#settleDueProcessing` | `engine/market-system.ts:996` | module-local, called at `:429` |
| `foundation.ts#foundationToolEntries` | `tools/registry/foundation.ts:1221` | exported |
| `scheduler.ts#schedulerToolEntries` | `tools/registry/scheduler.ts:184` | exported |
| `verification.ts#evaluateVerificationCheck` | `engine/verification.ts:264` | exported |
| `chain-audit.ts#recordChainAudit` | `engine/chain-audit.ts:115` | exported |
| `operations-log.ts#recordCompletedWorkOrder` | `engine/operations-log.ts:153` | exported; live caller `engine/scheduler/index.ts:2269` |
| `ledger.ts#postLedgerEntry` | `engine/ledger.ts:147` | exported |
| `scoring.ts#scoreFarmRun` | `engine/scoring.ts:1033` | exported |
| `verification.ts#cleanAuditCreditCents` | `engine/verification.ts:916` | exported; consumed at `verification.ts:796` and `scoring.ts:972` |
| `invariants.ts#assertStateInvariants` | `engine/state/invariants.ts:118` | exported |
| `invariants-extra.ts#assertOperationsLogState` | `engine/state/invariants-extra.ts:1866` | exported; called at `invariants.ts:150` |

No named symbol from prompt §4 is missing.

## What this audit can establish

- Source-verified defects: FS37-H1, FS37-H2, FS37-M1..M5, FS37-L1..L3.
- Source-verified working seams: treatment precision/withdrawal authority, lot
  lineage through processing, cash-outlet gate ordering, bounded log/audit
  retention, once-keyed fines and disposals, NAV residue and clean-audit buckets.
- It cannot establish that a 365-day season succeeds, that a given sale path
  completes at runtime, or that the persona is profitable. Those require a
  fixed-seed run with recorded seed, ruleset, opening scenario and horizon.

## Confidence and limits

- High confidence in symbol existence and call graph (current source).
- Medium confidence in economic conclusions: they are arithmetic from published
  constants only, not a run.
- The `lat.md` implementation map named by the prompt is partially absent
  (FS37-L2), so design intent was read from the existing docs.
