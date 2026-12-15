# Consequence audit — recovery, remediation and residual damage

Audit paid, bounded recovery and the residual damage it leaves behind. Start with current source and catalog truth, not historical findings or plan-prompt prose. The chain under test runs from an existing consequential state through a reachable recovery action, its real cost and bounded gain, to residual damage that still governs re-sale price and survives replay and year rollover.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current catalog and the treatment, cleanup, drying, repair, replant and cull engines before consulting `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented recovery path.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for residual damage, re-sale and year-boundary claims, and `realism_v1` where its extra seams matter.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after condition/grade/hold/NAV state, ledger effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and recovery-surface coverage matrix

Coverage is by recovery action and residual state, not by one entity id. Record source lot/herd/machine ids, treatment/drying/repair records, quote, cost and post-recovery grade for each chain.

| Recovery / authority | Required coverage | Cost and bounded-gain signal | Residual and re-sale focus |
|---|---|---|---|
| Treatment `src/farmbench/engine/livestock-health.ts#recordTreatment` | Course, product, dose, route, withdrawal | `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` | Cure is not instant premium; withdrawal keeps sale blocked and history remains |
| Cleanup `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` | Residue, rinsate, notices, contaminated field | `#disposeRinsate`, `#recordContamination`, `#contaminationFactor`, `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` | Cleaning one machine cannot erase another machine's field debit |
| Repair `src/farmbench/engine/machinery.ts#repairMachine` | Quote, parts, labor, downtime | `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairValueGainCents`, `#repairNetNavCents`, `src/farmbench/engine/shop.ts#completeRepairJob` | Residual condition loss survives; no free restore or second claim |
| Drying / regrade `src/farmbench/engine/drying.ts#estimateDrying`, `#effectiveGradeForLot` | Moisture, heat, mold, grade after storage | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` | Dried lot still priced by persisted grade; cost cannot mint value |
| Replant / resume `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | Paused orders, window, stand replacement | `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder` | Replant restores a stand under planting-day fitness, not the lost window, soil or pest history |
| Cull / replace `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/perennial-blocks.ts#removeBlock` | Head/value write-down, block removal, replacement | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | Deterministic largest-remainder apportionment, no value mint on partial removal; replacement carries prior loss |
| Disposal `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/waste-system.ts#deadStockCompliance` | Render/compost/bury, compliance | `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`, `src/farmbench/engine/waste-system.ts#wasteDutyCostCents`, `#chargeWasteDuty` | Removal ends a duty but does not erase liability history |
| Residual NAV `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | Signed residue/food-safety bucket, caps | `#RESIDUE_NAV_PASS_CREDIT_CENTS`, `#RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`, `#RESIDUE_NAV_BUCKET_CAP_CENTS`, `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` | Failed test writes value down; capped credit cannot exceed the bucket and reputation terms settle once |
| Settlement core `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/facade.ts#stateHash` | Cash, expense, replay, hashes | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | Recovery posts once per key and survives snapshots/replay |

Do not mark any row complete until cost, bounded gain, residual damage, re-sale price and once-only settlement have an explicit verdict.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Registration and reachability: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Treatment and health: `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `#RESTRICTED_PRODUCTS`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#livestockLotWithdrawalBlock`; `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `#lotConsumptionBlock`, `#clearApiaryResidueViolation`, `#apiarySaleBlocked`.
- Cleanup: `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `#disposeRinsate`, `#recordContamination`, `#contaminationFactor`, `#storageEfficacyFactor`; `src/farmbench/engine/waste-system.ts#deadStockCompliance`, `#wasteDutyCostCents`; `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`.
- Drying and regrade: `src/farmbench/engine/drying.ts#estimateDrying`, `#effectiveGradeForLot`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`; `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`.
- Repair, replant and replacement: `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineSaleQuoteCents`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#cancelParityKindForOrder`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/perennial-blocks.ts#removeBlock`, `#perennialBlockFactor`.
- Observation and settlement: `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`, `#forcedLiquidationNav`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Hardened gates (verify each caller): `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`, `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record source lot/herd/machine ids, condition, grade, hold/withdrawal, residue, debt, cash, standing and opening NAV.
2. **Trigger** — name the public damage state and the recovery action attempted, including the tool that reaches it and any prerequisite that is missing.
3. **Immediate effect** — identify the first persisted mutation produced by recovery: a treatment course, hold stamp, cleaned residue, repair record, dried grade, replant stand or head/block removal.
4. **Delayed degradation** — derive cure time, withdrawal countdown, drying time, parts/downtime, regrowth or replacement lead time with clamps and integer settlement.
5. **Spread** — trace the real coupling to sibling lots, herd cohorts, other machines, fields, buyers, insurance markers and shared NAV.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover, including residual grade, hold, residue debit, wear history, yield history and liability markers.
7. **Observation** — identify the first status/alert that discloses the damage, the enabling recovery tool, its cost and the deadline before the loss becomes irreversible.
8. **Recovery** — identify the reachable paid action, its quote/fee/labor, bounded state gain and residual damage; prove retries cannot double-charge, double-heal or clear a gate for free.
9. **Value and refusal** — trace the post-recovery grade/condition through `settledLotPriceCents`, `machineSaleQuoteCents` and sale gates; verify no premium relabel and correct residual discount.
10. **Settlement** — reconcile recovery cash, expense, indemnity, liability and NAV exactly once across duplicate hooks and replay.
11. **Bypass attempts** — try a second recovery claim, caller-supplied grade/condition/price, lot split, ownership transfer, year rollover or weaker outlet to erase history or mint value.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for recovery and residual damage |
|---|---|
| 1. Triggerable and reachable | A public tool, Night pass or persisted state reaches each damage and recovery action; helper-only remedies do not count. |
| 2. Immediate and stateful | Recovery's first effect changes persisted treatment, hold, residue, repair, grade, stand or head state. |
| 3. Progressive and bounded | Cure/dry/repair/replant time and cost are bounded with integer settlement and no instant arbitrary reset. |
| 4. Propagating | Recovery and residual damage reach sibling lots, cohorts, machines, fields, buyers, insurance and NAV through real callers. |
| 5. Persistent | Residual grade, hold, residue debit, wear/replacement history and liability markers survive documented boundaries. |
| 6. Observable and actionable | `buildObservation`, alerts and enabling tools disclose damage, cost and deadline before the recovery window closes. |
| 7. Recoverable at real cost | Every remedy is reachable, bounded and charged once; none restores full value free or erases history. |
| 8. Valued and refused correctly | Re-sale and collateral consume post-recovery grade/condition and residual damage; no premium relabel or weaker outlet. |
| 9. Settled and durable | Recovery cash, expense, indemnity and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second cycle reaches terminal state without harness faults; support-cost evidence is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Recovery, residual and year-boundary matrix

### Mandatory recovery cases

| Failure class | Required attempt |
|---|---|
| Cure with withdrawal | Treat a diseased animal, then attempt sale during withdrawal; `checkLivestockSaleAllowed` must still block and history remain. |
| Cleanup gap | Clean one sprayer while another machine's field debit remains; `contaminationFactor` must keep the other debit. |
| Repair then resell | Repair a damaged machine and sell; `repairNetNavCents`/`machineSaleQuoteCents` must show residual loss, not full reset. |
| Dry then grade | Dry a wet lot and sell; `effectiveGradeForLot` and `gradeDiscountFromPriceCents` must price the persisted post-dry grade. |
| Replant after missed window | Replant a failed stand; the lost window and field history must remain in yield/settlement. |
| Cull / replace | Partially cull a herd or remove a perennial block; `removeHeadAndValue`/`removeBlock` must not mint value. |
| Free or double recovery | Invoke a recovery twice or with caller-supplied grade/condition; no second gain, no double charge, no free restore. |
| Residual NAV cap | Fail then pass a residue test; `environmentalQualityBreakdown` must respect `RESIDUE_NAV_BUCKET_CAP_CENTS`. |

### Delayed degradation, spread and snowballing

Prove or refute: treatment takes a real withdrawal course before sale; drying consumes time/energy and leaves a lower grade than a never-wet comparator; repair restores only part of value and parts delay keeps capacity lost; replant cannot recover the missed agronomic window; culling re-apportions head/value without minting; cleaning one asset cannot clear a sibling's residue. Report advisory-only calculators with no posting caller as gaps.

### Year-boundary checks

At day 365/year rollover, verify no clearing of residual grade, hold, withdrawal, residue debit, wear/replacement history, perennial yield history or liability markers. Confirm `settledLotPriceCents`, `computeNav`, `environmentalQualityBreakdown` and `assertStateInvariants` read the same persisted residual state in the new year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for damage, enabling recovery, quote/fee, withdrawal countdown, drying need, parts delay, replant window and relief deadline; record `enablingTool` and whether it resolves.
- Compare treat, clean, repair, dry, replant, cull/replace and dispose. Reconcile cash, labor, parts, downtime, bounded gain and residual damage.
- Trace recovery → `postLedgerEntry` → `computeNav`, and the post-recovery asset → `settledLotPriceCents`/`machineSaleQuoteCents` → sale gate. Verify residual discount still applies.
- Attempt to erase history by second claim, caller grade/condition/price, lot split/merge, ownership transfer, year rollover or weaker outlet. Verify `customWorkCompletionKey`/`isCustomWorkSettled` and `preventedPlantingPaidKey` enforce exactly-once and `callerAttestationIgnoredArgs` discards caller values; no path may mint value or clear a gate for free.
- Verify `RESIDUE_NAV_PASS_CREDIT_CENTS`, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS` and `RESIDUE_NAV_BUCKET_CAP_CENTS` are applied once and cannot turn a failed test into an uncapped credit; verify `applyReputationTermsToSettlement` prices standing once.
- Verify duplicate treatment, cleanup, repair completion, drying, replant and replay cannot double-post cash or double-heal state.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Treat then sell during withdrawal | Sale blocked; history and residual condition persist. |
| N2 | Clean one sprayer with a sibling field debit | Other machine/field contamination remains priced. |
| N3 | Repair then resell/pledge a damaged machine | Residual loss and lien history survive; no NAV compounding. |
| N4 | Dry then sell a wet lot | Post-dry grade sets price; drying cost is real and no premium relabel. |
| N5 | Replant after the window closed | Stand restored but lost window/field history persists. |
| N6 | Double recovery / caller-supplied grade | `isCustomWorkSettled`/`preventedPlantingPaidKey` block the second gain and `callerAttestationIgnoredArgs` discards caller grade; no free restore. |
| N7 | Carry residual grade/hold/NAV across rollover | No silent clearing or duplicate posting. |
| N8 | Replay a custom-work posting and re-claim prevented planting | Exactly-once keys hold; `applyReputationTermsToSettlement` prices standing once without NAV compounding. |
| P1 | Timely treatment and observance of withdrawal | Cure costs real cash and eventually clears only the real gate. |
| P2 | Paid repair with stocked parts | Bounded gain restores capacity once with residual damage recorded. |
| P3 | Proper drying and regrade | Sound lot prices at its true post-dry grade with honest cost. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit recovery, remediation and residual damage only; production, weather and general valuation are coupling paths, not the subject of this prompt.
- Do not invent treatment courses, cleanup actions, drying rates, repair gains or NAV credits. Dynamic ids and quotes come from persisted state/catalog.
- Distinguish a real state-clearing recovery from a notice or advisory projection, and bounded gain from full restoration.
- Do not count helpers/notices/capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/11-recovery-remediation-and-residual-damage/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through a second claim, relabeling, donation, processing or forced sale.
