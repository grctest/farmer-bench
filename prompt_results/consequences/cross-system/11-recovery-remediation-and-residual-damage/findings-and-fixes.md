# Findings and fixes — recovery, remediation and residual damage

Re-derived 2026-12-28 from the current tree. All findings are `source-verified` unless stated. No runtime probe was run, so the regression steps are exact source-level calls and assertions (use `invokeTool` through the public dispatcher for the authorized replay).

## Resolved since prior audit

The prior pass in this directory was an anchor-resolution check and recorded **no findings** (it stated every cited symbol and `lat.md` reference resolved). Therefore there are no prior findings to mark resolved or still open. This pass supersedes that report with a source-first chain audit. The historical `ux_playwright/specs/consequences/equipment/03-sprayers-and-application.e2e.ts` lead that "sprayResidueRefusal is consumed by no outlet" is confirmed below as a still-open source finding (F1).

## Severity-ranked findings

### F1 — High — The uniform spray-residue refusal gate is implemented but wired to no outlet

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal`, `#RESIDUE_REFUSAL`, `#RESIDUE_REFUSAL_THRESHOLD`, `#contaminationFactor`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`.
- **Caller chain:** `spray_field`/`applySprayWorkOrder` → `recordContamination` → `contaminationByField[fieldId]`; read by `manage_sprayer status` and `sprayEfficacyMultiplier`; **no** sale handler calls `sprayResidueRefusal`.
- **Persisted before → after:** before: `contaminationByField[F] = 0`; after an unclean override: 0.06–0.14 capped at `CONTAMINATION_EFFICACY_CAP`; lot `grade` and `valueCents` unchanged at re-sale. Ledger: only the field debits (cleanup/rinsate), **no NAV write-down** for the contaminated field (environmentalQuality reads only `residueTestResult`).
- **Current gap:** `sprayResidueRefusal` has no production caller (only its declaration). The live `contaminationFactor` consumers are `sprayEfficacyMultiplier` (future spray efficacy in `crop-operations.ts#applySprayWorkOrder`) and the `manage_sprayer status` readout. No sale handler, lot-hold gate or outlet checks field contamination, so a severely contaminated field never refuses or discounts a lot. The `lat.md/compliance-trade.md` statement that severe spray residue "refuses every outlet with RESIDUE_REFUSAL via sprayResidueRefusal" is therefore not supported by current source.
- **Fix:** in `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (or in `food-safety.ts#lotGradeHoldQuarantineBlock` called by every outlet), resolve the lot's origin field ids from persisted provenance and call `sprayResidueRefusal`; return the same coded `RESIDUE_REFUSAL` refusal and `enablingTool: 'manage_sprayer clean'` when the threshold is exceeded. Do not read a caller residue key. Also add the field contamination state to `sprayerHygieneAlerts` so the damage is observable.
- **Positive regression (P1):** with a field contamination debit > `RESIDUE_REFUSAL_THRESHOLD`, `sell_spot`/`settle_elevator`/`sell_direct` return `RESIDUE_REFUSAL` and leave cash and inventory unchanged; after `manage_sprayer action:clean` on the responsible machine the same call prices at `effectiveGradeForLot`/`settledLotPriceCents`; ledger postings appear once.
- **Negative regression (N1):** with two machines (A and B) contaminating field F, `manage_sprayer clean machineId=A` leaves `contaminationByField[F]` equal to B's debit; `sprayResidueRefusal` still refuses a lot from F and `contaminationFactor(state, F)` remains > 0.

### F2 — Medium — The `manage_livestock action:treat` course posts no cash or medicine/vet fee

- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (`chargeDirectChore`); `src/farmbench/engine/herd-work.ts#recordDirectHerdChore`.
- **Caller chain:** `manage_livestock` → `manageLivestock` → `manageLivestockHusbandry` → `treatLivestock` → `assessTreatmentPrecision` → `recordTreatment`; no `postLedgerEntry`/`pay` call in the chain.
- **Persisted before → after:** before: `herd.treatments` empty, `clinicalSick` possibly true, cash `C`; after: `treatments` gains `TRT-...` (48-tick withdrawal), `treatmentPrecision` gains a record, individual `withdrawalUntilDay` stamped, cash still `C` unless the phase chore cap is exceeded. Ledger: no course entry; only `recordDirectHerdChore` overtime after 4 actions. NAV: herd value unchanged, sale blocked by withdrawal, no course cost.
- **Current gap:** `treatLivestock` calls `assessTreatmentPrecision` and `recordTreatment`, writes withdrawal/precision/mastitis/individual stamps, and returns a state with no ledger posting. The only cash consequence is `recordDirectHerdChore` overtime after the 4-per-phase direct chore cap. The paid `drench` path in `registry-livestock-parasites.ts` does charge 1,500c; the generic `treat` path does not. The recovery therefore costs no cash for the course itself, contrary to the recovery-at-real-cost gate and the P1 expectation that timely treatment costs real cash.
- **Fix:** in `treatLivestock`, derive a published per-head medicine/vet fee from `TREATMENT_PRODUCT_RULES`/the product catalog and post one balanced `veterinary`/`cash` entry keyed by `record.id` (`postOnceKeyedLedgerEntry`), returning `costCents` in the tool data. Keep the existing withdrawal and precision gates unchanged.
- **Positive regression (P2):** `manage_livestock {action:'treat', herdId, product:'antibiotic', doseMlPerHead:5, route:'oral'}` debits `veterinary` and credits `cash` exactly once; `get_food_safety_status` then shows the active withdrawal countdown; after the countdown a sale succeeds only through the normal sale gate.
- **Negative regression (N2):** replaying the same treatment on the same tick must return the already-settled/idempotent path and not post a second cash entry; a mismatched species/dose is still refused with no cash debit.

### F3 — Medium — `contaminationFactor` attributes another machine's field debit to a cleaned machine

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`; `#cleanSprayer`; `#sprayEfficacyMultiplier`.
- **Caller chain:** `manage_sprayer clean` → `cleanSprayer` sets `contaminationByMachine[A] = {}` and recomputes `contaminationByField[F]` from B; later `manage_sprayer status`/`sprayEfficacyMultiplier(..., machineId=A)` → `contaminationFactor(F, A)` returns the field-wide B debit via the fallback.
- **Persisted before → after:** before: A map `{F: a}`, B map `{F: b}`, field `{F: max(a,b)}`; after clean(A): A map `{}`, B map unchanged, field `{F: b}`; `contaminationFactor(F,A)` incorrectly returns `b` instead of `0`. Ledger: no effect from the read; cleanout cash is already posted.
- **Current gap:** for a supplied `machineId` the helper falls back to `hygiene.contaminationByField[fieldId]` when that machine has no per-machine entry. After `cleanSprayer(A)`, A's map is empty, so `contaminationFactor(state, F, 'A')` returns B's field-wide debit. That contradicts the doc comment ("only that machine's debit applies") and would over-charge a clean machine's sprays once the refusal gate is wired.
- **Fix:** when `machineId` is supplied, return only `contaminationByMachine?.[machineId]?.[fieldId] ?? 0`; keep the field-wide read only for the no-machine (field-level) call. Ensure `cleanSprayer`'s `remainingByField` remains the field-level authority.
- **Positive regression (P3):** after `cleanSprayer(A)`, `contaminationFactor(state, F, 'A') === 0` while `contaminationFactor(state, F, 'B') === B_debit` and `contaminationFactor(state, F) === B_debit`; a spray by A on F is not discounted by B's debit.
- **Negative regression (N3):** before A is cleaned, `contaminationFactor(state, F, 'A')` equals A's recorded debit and refuses/penalises; cleaning A does not clear B's debit.

### F4 — Medium — `manage_shop open` quotes the full-condition basis while `repair_machine` charges the resale basis

- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob` (uses `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)`), `#completeRepairJob`; `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineRepairQuote`.
- **Caller chain:** `manage_shop open` → `openRepairJob` → `repairQuoteCents(fullConditionValueCents)` → `pay`; completed by `manage_shop complete` → `completeRepairJob` → `repairMachine`. Parallel live path: `repair_machine` → `machineRepairQuote` → `dealerRepairQuoteCents` → `repairQuoteCents(realisticResaleValueCents)`.
- **Persisted before → after:** before: machine condition `C`, `fullConditionValueCents = F`, realistic resale `R < F`; after shop open: `outOfService` true, cash debited by full-basis quote, job stored and `shop.parts` decremented; after complete: condition `C + g`, resale `R'`; the charged amount exceeds the `repairValueGainCents` delta. Ledger: `pay` debits `repairs` and credits `cash` at the full-basis quote.
- **Current gap:** the farm-shop job charges 100% of the condition-gain share of the *full-condition* value, while the asset's carrying value and `repair_machine` use `realisticResaleValueCents` (condition once plus 25% used haircut and hours/age depreciation). A shop repair can therefore charge materially more cash than the NAV it restores, skewing the "bounded gain at real cost" comparison between the two repair paths.
- **Fix:** quote the shop job from `dealerRepairQuoteCents(machine, gain, express)` (or `machineRepairQuote`) and persist the same quote authority on the job so `completeRepairJob` and the observation agree.
- **Positive regression (P4):** for a machine at condition 50 with a 20-point gain, `manage_shop open` quote equals `machineRepairQuote(...).totalCents`; after `complete`, `repairNetNavCents` is the same delta as `repair_machine`.
- **Negative regression (N4):** opening a job on a full-condition machine still refuses or quotes 0; a second open job on the same machine returns `JOB_ALREADY_OPEN` with no cash post.

### F5 — Low — `applyReputationTermsToSettlement` is advisory only, not the live settlement authority

- **File/symbol:** `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, `#elevatorSettlementWithReputation`; live caller `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (via `reputationPriceMultiplier`); `src/farmbench/tools/registry/logistics.ts` `settle_elevator`.
- **Caller chain:** live: `settle_elevator` → `settledLotPriceCents` → `reputationPriceMultiplier` once; advisory: `elevatorSettlementWithReputation` → `applyReputationTermsToSettlement` (no handler caller).
- **Persisted before → after:** ticket price is the same state-derived settlement in both paths; no persisted `reputationAlreadyApplied` flag is written; ledger posts cash once from the live path. NAV: no change from the advisory helper.
- **Current gap:** the symbol named in the prompt is invoked only by the advisory `elevatorSettlementWithReputation` calculator and tests. The live path uses `reputationPriceMultiplier` once inside `settledLotPriceCents`. There is no double application (docstring explicitly warns against it), but the named helper itself has no live posting caller and cannot be cited as the live settlement path.
- **Fix:** either remove the advisory claim from the recovery audit matrix and keep the helper documented as advisory, or route the live elevator ticket through one shared helper that accepts a single pre-computed multiplier. Do not apply both multipliers to one ticket.
- **Positive regression (P5):** `settle_elevator` applies the standing adjustment exactly once and `elevatorSettlementWithReputation` throws if a caller supplies `reputationPriceMultiplier` or `reputationAlreadyApplied`.
- **Negative regression (N5):** a caller-supplied reputation multiplier is rejected/ignored; settlement price equals `settledLotPriceCents` output for the same lot and standing.

### F6 — Low — `manage_sprayer residue_test` is advisory-only and persists nothing

- **File/symbol:** `src/farmbench/tools/registry/sprayer-hygiene.ts` `case 'residue_test'`; `src/farmbench/engine/sprayer-hygiene.ts#residueTestFromLot`; persisted authority `src/farmbench/tools/registry/food-safety-residue-lab.ts#run_residue_test`.
- **Caller chain:** `manage_sprayer` → `residueTestFromLot` → returns data with no state write; parallel persisted path `run_residue_test` → `withPersistedResidueResults`/`withResidueRetestResult` → `postLedgerEntry`.
- **Persisted before → after:** sprayer advisory: `inventory[].residueTestResult` remains undefined, `residueTestRetests` unchanged, ledger unchanged; persisted test: `residueTestResult` written, fee debited, optional fine once per product/lot/year.
- **Current gap:** the sprayer tool's `residue_test` action returns `{ detected, probability, key, advisoryOnly: true }` and returns the unchanged state. It is honest in the payload, but a caller can mistake it for a persisted lab result; the only persisted test is `run_residue_test` (2,500c) in `food-safety-residue-lab.ts`.
- **Fix:** document the sprayer action as an advisory pre-screen only, or make it delegate to the residue-lab handler with the correct fee and persisted result; do not present it as a recovery action.
- **Positive regression (P6):** `run_residue_test` persists `residueTestResult`, debits the fee once, and `get_food_safety_status` shows the result; `cancel_residue_test` returns `ALREADY_TESTED` without erasing it.
- **Negative regression (N6):** `manage_sprayer` `residue_test` on a lot leaves `residueTestResult` absent and posts no ledger entry; no subsequent gate treats it as a passed test.

## Gate-level gap summary

| Gate | Source verdict | Linked findings |
|---|---|---|
| 1 Triggerable and reachable | Functional | none |
| 2 Immediate and stateful | Functional | none |
| 3 Progressive and bounded | Partially functional | F2, F4 |
| 4 Propagating | Functional (state coupling); partial for field-residue refusal | F1, F3 |
| 5 Persistent | Functional | none |
| 6 Observable and actionable | Partially functional | F1, F6 |
| 7 Recoverable at real cost | Partially functional | F1, F2, F4 |
| 8 Valued and refused correctly | Partially functional | F1, F2 |
| 9 Settled and durable | Functional | none |
| 10 Repeatable and economical | Partially functional (source only) | F1, F2 |

## Additional source-derived regression pairs requested by the prompt

- **N6 (double recovery / caller grade):** `sell_spot` with a forged `grade: 'US No. 1'` on a `sample` lot is normalised/ignored through `CALLER_ATTESTATION_ARG_KEYS`; `settledLotPriceCents` prices the persisted grade; `isCustomWorkSettled` and `preventedPlantingPaidKey` refuse a second settlement; `stateHash` is unchanged on refusal and the ledger is unchanged.
- **N7 (carry residual across rollover):** `advancePhase` at day 365→1 leaves `treatments`, `residueTestResult`, lot `grade`, `fieldHistory`, `machinery` condition/engine hours and block `yieldHistory` untouched; `computeNav` and `environmentalQualityBreakdown` read the same values; no once-key is re-consumed.
- **N8 (replay custom work / prevented planting):** replaying `recordCustomWorkSale` with the same evidence id is a no-op; a re-filed prevented-planting item hits `preventedPlantingPaidKey`; `applyReputationTermsToSettlement` cannot be applied twice to one ticket (throws).
- **P7 (positive recovery cycle):** treat a herd, observe countdown, wait for withdrawal to clear, sell at the same gate as an untreated healthy herd; the paid drench/deworm path charges once and heals only a bounded health delta (`round(efficacy×2)`).
