# Consequence audit — unsellable output disposal and liability

Audit what happens to condemned, contaminated, spoiled, unsafe or otherwise unsellable output and the liabilities attached to it. Start with current source and catalog truth, not historical findings or plan-prompt prose. The chain under test runs from an unsound lot or carcass through disposal, donation, feed diversion, salvage and insurance to fines, standing and NAV, with no cash mint and no laundering through a weaker outlet.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current catalog, food-safety, waste and community engines before consulting `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented disposal or liability consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for standing, notice-to-comply, insurance and year-boundary claims, and `realism_v1` only where its extra seams matter.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after lot/carcass/liability/NAV state, ledger effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and disposal-surface coverage matrix

Coverage is by persisted state and outlet, not by one entity id. Record every source lot id, derived donation id, herd id, disposal method and ledger stamp used in a chain.

| Surface / authority | Required coverage | Block or charge signal | Liability and settlement focus |
|---|---|---|---|
| Unsound lot gate `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | Hold, residue, traceability, soundness | `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#traceabilityComplete`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, enabling `get_food_safety_status` | Condemned/contaminated lot blocked at donation and neighbour sale, not just cash sale |
| Animal sale gate `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | Withdrawal, quarantine, standstill, movement certificate | `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`, `#postEvasionFine` | Diseased or condemned carcass cannot leave through auction/processing bypass |
| Waste and duty `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` | Collection, spill, dead stock, notice to comply, inspections | `#WASTE_DUTY_KINDS`, `#wasteDutyCostCents`, `#chargeWasteDuty`, `#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `#deadStockCompliance`, `#spillPenaltyCents`, `#noticeFineCents`, `#wasteInspectionOutcome` | Once-per-duty charges, capped nightly liability accrual, reportable spill, pollution rider, standing hit |
| Dead-stock disposal `src/farmbench/engine/predation.ts#chooseDisposalMethod` | Render, compost, bury; uncollected carcass | `#DISPOSAL_METHODS`, `#uncollectedCarcassCount`, `#predationAlerts` | Paid disposal changes predation/disease factors without creating sale value |
| Donation / neighbour `src/farmbench/engine/community.ts#neighbourSaleBlock` | Food-bank eligibility, daily cap, transfer id | `#DONATION_COUNTERPARTY_KINDS`, `#deriveDonationTransferId`, `#resetFoodBankIntake`, `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` | Only sound lot may be gifted; replay-safe id; no NAV credit for the gift |
| Processing / salvage `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | Carcass grade, capacity, finished goods | `#processorCapacityGate`, `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#processedLotProvenance`, `#headAlreadyRemovedFromLot` | No value mint on partial delivery; no double head removal |
| Insurance `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` | Notice window, coinsurance, inspection, deductible | `#claimNoticeMet`, `#coinsurancePenaltyFactor`, `#resolveNonCropLoss`, `#CLAIM_NOTICE_DAYS`; `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `#preventedPlantingClaimKey`, `#preventedPlantingPaidKey` | Indemnity capped at policy limit and paid once per key; no payout on uncovered or unsound output |
| Liability settlement `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` | Fines, charity, losses, uncovered obligations | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#bankruptcyReason` | Fines and disposal costs post once; unpaid amounts become explicit obligations |

Do not mark any row complete until refusal, disposal cost, liability settlement and anti-laundering have an explicit verdict.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Registration and reachability: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`. Trace each disposal, donation, insurance and processing tool through `src/farmbench/engine/observe.ts#buildObservation`.
- Safety authority: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#traceabilityComplete`, `#herdWithdrawalActive`, `#apiarySaleBlocked`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`.
- Waste and liability: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `#WASTE_DUTY_KINDS`, `#chargeWasteDuty`, `#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `#deadStockConditionSeverity`, `#deadStockDeadlineHours`, `#spillReportable`, `#noticeToComplyPassed`, `#noticeFineCents`, `#pollutionLiabilityCents`, `#activatePollutionRider`, `#wasteInspectionOutcome`, `#wasteStandingHit`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`.
- Disposal and donation: `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`, `#chooseDisposalMethod`, `#uncollectedCarcassCount`; `src/farmbench/engine/community.ts#neighbourSaleBlock`, `#DONATION_COUNTERPARTY_KINDS`, `#deriveDonationTransferId`, `#resetFoodBankIntake`; `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS`; `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake`.
- Value and insurance: `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#processedLotProvenance`, `#headAlreadyRemovedFromLot`; `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `#coinsurancePenaltyFactor`, `#resolveNonCropLoss`, `#claimNoticeMet`; `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `#preventedPlantingClaimKey`, `#preventedPlantingPaidKey`.
- Hardened gates (verify each caller): `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `#advanceWasteNightTick`, `#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `src/farmbench/engine/community.ts#resetFoodBankIntake`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`.
- Settlement and invariants: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`, `#bankruptcyReason`, `#forcedLiquidationNav`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record source lot/herd ids, grade, hold, residue, traceability, withdrawal, quarantine, insurance policy, standing and opening cash/NAV.
2. **Trigger** — name the public omission, contamination, treatment, death, spill, missed deadline or disposal choice and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted unsound stamp, hold, carcass condition, waste duty, spill, policy marker or inventory mutation.
4. **Delayed degradation** — derive decay of held/condemned output, carcass deadline, duty and notice-to-comply fines, interest and uncovered-obligation accrual with integer settlement.
5. **Spread** — trace the real coupling to sibling lots, the herd, neighbours, water/soil, the food-bank intake seam, processor capacity, insurance markers and NAV.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover, including unsound grade, hold, waste markers, insurance claim keys, standing and liabilities.
7. **Observation** — identify the first status/alert that discloses cause, severity, affected ids, deadline and enabling disposal/recovery action before the lot is gifted, spilled fine accrues or carcass deadline passes.
8. **Recovery** — identify the reachable paid action (test, regrade, render, compost, bury, remove, dispose, comply), its cost and bounded effect; prove retries cannot double-charge, double-remove or erase history for free.
9. **Value and refusal** — trace the same gate through `lotConsumptionBlock`, `livestockSaleGate`, `processorDeliveryAcceptance` and insurance; record the refusal code and the absence of a cash sale.
10. **Settlement** — reconcile inventory removal, donation receipts, fines, disposal costs, indemnity, liabilities and NAV exactly once across duplicate hooks and replay.
11. **Bypass attempts** — try relabeling, donation, feed diversion, neighbour sale, custom slaughter, salvage, insurance, collateral and forced sale as alternate exits for the unsound output.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for unsellable output and liability |
|---|---|
| 1. Triggerable and reachable | A public tool, Night tick or disposal choice can create each condemned, contaminated, spoiled, unsafe or dead-stock state; helper-only scenarios do not count. |
| 2. Immediate and stateful | First effect changes persisted grade/hold/withdrawal/waste/policy/inventory state that disposal and sale gates read. |
| 3. Progressive and bounded | Decay, carcass deadline, duty/notice fines and uncovered obligations worsen under published clamps, integer cents and bounded retention. |
| 4. Propagating | A refusal or spill reaches sibling lots, herd, food-bank intake, neighbours, water/soil, processor capacity, insurance markers and NAV via real callers. |
| 5. Persistent | Unsound grades, holds, waste markers, claim keys, standing and liabilities survive their documented ticks, phases and crop years. |
| 6. Observable and actionable | `buildObservation`, `get_food_safety_status`, waste/predation alerts and notice enabling tools disclose cause, ids, deadline and disposal action in time. |
| 7. Recoverable at real cost | Render/compost/bury, test/regrade, removal and compliance are reachable, bounded and charged once; none turns unsound output into premium value. |
| 8. Valued and refused correctly | Donation, neighbour sale, processing, insurance and collateral consume the same hold, residue, soundness and withdrawal truth; no weaker-outlet laundering. |
| 9. Settled and durable | Lot removal, donation id, fines, indemnity, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support-cost evidence is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Disposal, decay, spread and year-boundary matrix

### Mandatory failure and disposal cases

| Failure class | Required attempt |
|---|---|
| Condemned carcass | Create a diseased/condemned cow and attempt processing, auction, live sale and donation; all must refuse before cash or head removal. |
| Contaminated / spoiled lot | Hold or unsound-grade a lot and attempt cash sale, food-bank gift and neighbour sale; `lotConsumptionBlock` must refuse each. |
| Residue / withdrawal | Treat an animal or honey lot, bottle or sell early; `herdWithdrawalActive` and `apiarySaleBlocked` must still block at sale time. |
| Dead stock | Leave a carcass uncollected past `deadStockDeadlineHours`; `deadStockCompliance`, duty charge and standing hit must reach state. |
| Spill / notice | Create a reportable spill and ignore notice to comply; `spillReportable`, `noticeFineCents` and pollution liability must post once. |
| Salvage / feed diversion | Route rejected output to salvage, feed or custom slaughter; the same safety gate or a documented lawful fallback must apply. |
| Insurance | Claim on uncovered, underinsured or late-noticed output; `claimPayoutCents` must cap recovery and refuse voided coverage. |
| Duplicate disposal | Repeat render/remove/donation/claim; ids and stamps must prevent double charge, double removal or double indemnity. |

### Delayed degradation, spread and snowballing

Prove or refute: an unsound lot held past its window decays to `rotten`/`condemned` and is refused again at every outlet; an uncollected carcass raises predation and disease factors until paid disposal occurs; a reportable spill spreads to water/soil and accrues duty, fine and standing losses; an ignored notice creates a once-per-year uncovered obligation; a failed insurance claim leaves the loss on the farm rather than minting indemnity. Report advisory-only helpers without posting callers as gaps.

### Year-boundary checks

At day 365/year rollover, verify no silent clearing of unsound grades, holds, waste markers, claim keys, fines, standing or liabilities. Confirm `lotConsumptionBlock`, `livestockSaleGate`, `postUncoveredObligation` and `computeNav` read the same persisted facts in the new year, and that food-bank intake resets capacity without resetting donation history or laundering a held lot.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for hold, residue, unsound grade, dead-stock deadline, spill, notice to comply, inspection and insurance notice; record `enablingTool` and whether it resolves.
- Compare test/regrade, render/compost/bury, removal, compliance, appeal and insurance claim as recovery actions. Reconcile cash, labor, residual damage and residual liability.
- Trace lot → `lotConsumptionBlock`/`livestockSaleGate` → disposal tool → `removeHeadAndValue`/inventory removal → `postLedgerEntry` → `computeNav`. Verify no cash-sale posting exists on a condemned path.
- Attempt to erase a refusal by relabel, lot split/merge, donation, feed diversion, neighbour sale, custom slaughter, salvage, insurance or collateral. Verify `sharedOutletLotBlock` enforces parity for each `SharedConsumptionOutlet`; every outlet must consume the same gate or a documented lawful fallback.
- Verify donation receipts are keyed by `deriveDonationTransferId` and bounded by `assertFoodBankIntake`, that `resetFoodBankIntake` preserves `donations` while resetting daily capacity, and that `environmentalQualityBreakdown` neutralizes any donation standing credit.
- Verify duplicate disposal, donation, claim and replay cannot double-post fines, indemnity, inventory removal or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Condemned cow offered at processing, auction and donation | All refuse before cash; no head/value mint; disposal liability remains. |
| N2 | Held or spoiled lot offered as cash sale, gift and neighbour sale | `lotConsumptionBlock` and `sharedOutletLotBlock` refuse each `SharedConsumptionOutlet`; no weaker-outlet laundering. |
| N3 | Early honey bottling during withdrawal | `apiarySaleBlocked` re-checks at sale and blocks. |
| N4 | Ignore dead stock, spill and notice to comply | `chargeWasteDuty` plus `wasteNightLiabilityAccrualCents` capped by `WASTE_NIGHT_LIABILITY_CAP_CENTS`; standing hit and uncovered obligation post once. |
| N5 | Route rejected output through feed, salvage or custom slaughter | Same safety gate applies; no premium or cash mint. |
| N6 | Claim insurance on uncovered/underinsured/late output | Payout capped or refused; `preventedPlantingPaidKey` enforces exactly-once prevented-planting recovery. |
| N7 | Repeat disposal, donation and claim, then roll year | No double charge/removal and no silent clearing of unsound state. |
| P1 | Test, regrade and dispose soundly through paid lawful path | Real cost posts; only genuinely sound output re-enters sale. |
| P2 | Prompt render/compost of dead stock and spill compliance | Reduced predation/disease factors and bounded fines; no NAV credit for disposal. |
| P3 | Timely, documented insurance claim within notice window | Capped indemnity posts once with no double recovery. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit unsellable output, disposal and liability only; production, sales pricing and weather are coupling paths, not the subject of this prompt.
- Do not invent disposal methods, fines, claim codes, donation ids or insurance paths. Dynamic ids must come from persisted state.
- Distinguish a lawful fallback from a weaker-outlet bypass, and a cash-neutral write-down from a cash mint.
- Do not count a helper, notice or capability as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/08-unsellable-output-disposal-and-liability/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through donation, feed diversion, processing, insurance or salvage.
