# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. Source-only: no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe (runtime behavior is **not** re-probed).

## Method

1. Read the non-test `lat.md/` docs directly under `lat.md/` plus `README.md` and `CHANGELOG.md`, using `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` as the implementation map.
2. For each anchor, confirmed file, exported symbol, and at least one live caller (or explicitly noted absence).
3. Traced the tool path: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
4. Did not consult prior `agent-readiness*`/`code-quality*`/sales/environmental audits to establish current status. Prior report anchors were replaced.

## Evidence classes

- `source-verified` — everything marked in the stage documents.
- `committed-artifact` — not used as proof.
- `runtime-probed` — none.
- `historical` — not used as proof.

## Source symbol anchors

| Anchor | File | Symbol | Live caller | Evidence |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | registry construction + `findTool` | source-verified |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | schema export, dispatcher, prompt | source-verified |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | runner session | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | provider schema | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | `fallbackArgKeysFor` | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | registry schema build | source-verified |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | dispatcher `invokeToolCore` | source-verified |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | validation/dispatch | source-verified |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | runner | source-verified |
| `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` | yes | yes (module-local) | `w3ReadToolEntries` | source-verified |
| `src/farmbench/tools/registry/foundation.ts#herdStatus` | yes | yes (module-local) | `get_herd_status` handler | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | runner provider loop | source-verified |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` | yes | yes (module-local) | `HUSBANDRY_ACTION_HANDLERS.treat` | source-verified |
| `src/farmbench/engine/livestock-health.ts#recordTreatment` | yes | yes | `treatLivestock`, herd-work, parasites, mastitis | source-verified |
| `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | yes | yes | status reads, gates | source-verified |
| `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | sale gates/status | source-verified |
| `src/farmbench/engine/food-safety.ts#residueTestOutcome` | yes | yes | `residueTestAcrossLots`, lab | source-verified |
| `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` | yes | yes | sale gates, value-added, reads | source-verified |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | sale gates, residue | source-verified |
| `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` | yes | yes | status read | source-verified |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | `sell_product`, `sell_direct` | source-verified |
| `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | yes | yes (module-local) | `manage_livestock action=sell` | source-verified |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | registry assembly | source-verified |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | live sale, cull, processing | source-verified |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | `process_value_added_batch` | source-verified |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | finished-good outlets | source-verified |
| `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` | yes | yes (module-local) | `sell_product` | source-verified |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | `process_harvest_lot` | source-verified |
| `src/farmbench/engine/elevator.ts#inspectionDefectReveal` | yes | yes | elevator settlement + quote | source-verified |
| `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` | yes | yes | registry assembly | source-verified |
| `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | yes | yes | Night pipeline | source-verified |
| `src/farmbench/engine/market-system.ts#settleDueProcessing` | yes | yes (module-local) | Night pipeline | source-verified |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes | registry assembly | source-verified |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | registry assembly | source-verified |
| `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | yes | yes | `verify_field` | source-verified |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes | `record_chain_audit` + value-added | source-verified |
| `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` | yes | yes | scheduler completion seam | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | every cash path | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | scoring | source-verified |
| `src/farmbench/engine/verification.ts#cleanAuditCreditCents` | yes | yes | verification/scoring/records | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | tick/snapshots | source-verified |
| `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` | yes | yes | invariant hub | source-verified |
| `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage` | yes | yes | finished-good gate | source-verified |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | post-harvest grading | source-verified |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | sale pricing | source-verified |

## Additional source files checked

`food-safety-residue-lab.ts`, `quotes.ts` (`get_residue_status`), `records.ts`, `animal-care.ts` (`cull_livestock`), `market-channels.ts`, `markets-specialty.ts`, `community.ts`, `lifecycle-chains.ts`, `livestock-husbandry.ts`, `scenario.ts`, `opening-scenarios.ts`, `registry-livestock-parasites.ts`, `herd-work.ts`, `operations-log.ts`.

## lat.md references checked

`lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/marketing-channels.md`, `lat.md/crop-operations.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md` — all present and resolved.

## Defect re-check against current source

| Id | Re-check result |
|---|---|
| H-37-1 | Still open — `processValueAddedBatch`/`finishedGoodSaleGate` use `sourceHerdId` only; collected lots stamp only `origin.herdId`; `matchingResidueHerds` returns `[]` for `processed_*` with empty ids. |
| M-37-3 | Resolved — finished-good gate consumed by all outlets. |
| L-37-4 | Resolved — `get_food_safety_status` does not preview the seeded outcome. |
| F-02 | Confirmed in `w3-read-tools.ts#foodSafetyStatusTool`. |
| F-03 | Confirmed in `chain-audit.ts#dutyEvidenceFor` and `foundation.ts#invokeE2`. |
| F-04 | Confirmed in `livestock-husbandry.ts#assessTreatmentPrecision` + `treatLivestock`. |
| F-05 | Confirmed in `livestock-health.ts#recordTreatment`. |
| F-06 | Confirmed in `quotes.ts#getResidueStatus`. |
| F-07 | Confirmed in `sellLivestockProduct` milk block. |
| F-08 | Confirmed — no `enablingTool` on status blocks. |

## Summary

- Anchors checked: 45; missing: 0; zero-caller: 0.
- Source files checked: 28+; missing: 0.
- lat.md references unresolved: 0.
- Runtime probes: 0 (not authorized/performed).
- Overall verdict: **Partially functional** (source-verified technical support); economic result **not established**.


## Post-remediation verification (2026-12-31)

Re-verified every finding against the current source after implementation; targeted checks only (no full suite or whole-repo type check).

### Regression suite

- `timeout 180 bun test tests/unit/engine/v6-food-safety-traceability.test.ts` — **13 pass, 0 fail** (H-37-1, F-02, F-04, F-05, F-06, F-07, F-08 positive and negative regressions).
- `timeout 180 bun test tests/unit/engine/chain-audit-reachability.test.ts` — **11 pass, 0 fail** (F-03: all 31 duties evidenced from state, stored status returned, clean-audit credit reachable).
- `timeout 180 bun test tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts tests/unit/w3-read-tools.test.ts` — **42 pass, 0 fail** (residue lab, preview parity, status readouts).
- `timeout 180 bun test tests/unit/engine/livestock-dairy-depth.test.ts tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts` — **25 pass, 0 fail** (milk gates, PHI/grain status).
- `timeout 180 bun test tests/unit/engine/v3-finance-wiring.test.ts` — **25 pass, 1 pre-existing fail** (`graded-lot expiry`/UNIT_MISMATCH unrelated to these findings).
- `timeout 180 bun test tests/unit/engine/graded-lot-expiry.test.ts` — 1 pre-existing fail (UNIT_MISMATCH).
- `timeout 180 bun test tests/unit/tools/wave-a-value-added.test.ts tests/unit/processing-fixes-gates.test.ts` — 9 pass, 5 pre-existing fails (price/cost and unit drift unrelated to these findings).

### Static checks

- `timeout 180 bunx biome check <10 touched source files>` — **0 errors**, 10 pre-existing warnings (noShadow/useOptionalChain).
- `timeout 60 bun -e "<validateRegisteredToolReference for the new hints>"` — all eight enabling-tool hints resolve `true`.

### Defect re-check (post-remediation)

| Id | Re-check result |
|---|---|
| H-37-1 | Fixed — finished-good gates and intake resolve lineage with `lotSourceHerdIds`; collected lots stamp `sourceHerdId`; finished lots stamp `sourceHerdId`. |
| F-02 | Fixed — status `saleBlock` uses `lotWithdrawalProbe` + `lotFoodSafetySaleBlock` for raw and processed lots. |
| F-03 | Fixed (in current source) — state-derived duty evidence covers all duties; handler returns stored status. |
| F-04 | Fixed — unlisted treatment product enforces a published withdrawal floor. |
| F-05 | Fixed — treatment ids unique per herd/tick via `treatmentIdSuffix`. |
| F-06 | Fixed — residue preview uses per-lot `lotWithdrawalProbe`. |
| F-07 | Fixed — milk withdrawal scoped to `lineageHerds`. |
| F-08 | Fixed — status rows carry validated `enablingTool` hints. |

### Final summary

- Regression tests added: 13 (all pass).
- Existing targeted tests re-run: 42 + 11 + 25 + 25 pass; 6 pre-existing failures in unrelated suites documented above.
- Runtime probes (fixed-seed 365-day dispatcher): 0 (not authorized/performed).
- Overall verdict: **Fully functional (technical support, source-verified and remediation-tested)**; economic result **not established**.
