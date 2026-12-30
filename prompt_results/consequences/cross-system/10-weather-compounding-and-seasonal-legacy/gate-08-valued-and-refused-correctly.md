# Gate 8 — Valued and refused correctly

- **Verdict: Functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** do downgraded grade, stressed herd and damaged structures price through the same sale/insurance gates, with no caller-authored relief?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `harvest_crop`, `sell_product`, `report_crop_loss`, `claim_prevented_planting`, `claim_non_crop_loss`, `appeal_insurance_denial`, `get_insurance_status`, `get_nav_breakdown`. |
| Registration / availability predicate | Sale/claim tools are phase-gated per registry; claims require an open policy and persisted loss record. |
| Handler | `tools/registry/insurance.ts#insuranceToolEntries`; `tools/registry/market*.ts`; `tools/registry/field-work.ts`. |
| Engine mutation | `crop-completion-harvest.ts` computes harvest grade/value; `crop-quality.ts#harvestGradeForCrop` (2922) resolves grade from moisture/test weight/ceiling; `scoring.ts#computeNav` (1141) and `#forcedLiquidationNav` (1358). |
| Scheduler / Night caller | `advanceStoredCropQuality` in `agronomy.ts` nightly; insurance claim settles when filed. |
| Persisted state | `inventory[]` lot `grade`, `valueCentsPerUnit`, `quantity`, `storageQuality`; herd `health`; `structures[].condition`; `state.insurance`/claims. |
| Observation / alert | `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_CLAIM_DENIED` (mapped to `appeal_insurance_denial`); lot quality readouts. |
| Recovery action | `appeal_insurance_denial`; `manage_storage` drying; `configure_root_store`; `sell_product` at the realized grade. |
| Buyer / disposal gate | `market-sale-paths.ts` lot gates (unsafe feed, fish lot consumption block, residue hold). |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav` reads `inventory[]`/herd/structure values; `forcedLiquidationNav` marks at liquidation basis. |
| Exact source symbols | `crop-quality.ts#harvestGradeForCrop` (2922), `#rootFrostExposureLossPct` (496), `#applyRootFrostExposure` (505); `crop-completion-harvest.ts` grade fold (1530–1570); `scoring.ts#computeNav` (1141), `#forcedLiquidationNav` (1358); `runner/tool-validation.ts#callerAttestationIgnoredArgs` (102); `runner/tool-validation.ts#validateToolArgs` (255). |
| Evidence class | **source-verified**. |

## Valuation and refusal checks

| Input damage | Valuation/refusal path | Caller override blocked? | Verdict |
|---|---|---|---|
| Hail / frost / heat / flood quality loss | `cropStand.cumulativeQuality` folds into `harvestReport`/`gradeCeilingPct`; `harvestGradeForCrop` resolves final grade; `settledValueFactor` prices the lot at the realized grade. | Caller `grade`/`gradeLabel`/`priceCents`/`moisturePct`/`healthPct` echoed in `ignoredArgs`, never settled (`callerAttestationIgnoredArgs`). | **Correct** |
| Root frost loss | `applyRootFrostExposure` reduces lot `quantity` and `valueCents` by `rootFrostExposureLossPct` (0–5%/night); `protectedClamp` = 0 loss. | Caller cannot set loss; function reads engine `tMinC` and lot storage quality. | **Correct** |
| Damaged/unsafe lots | `market-sale-paths.ts`/`animal-enterprises.ts#fishLotConsumptionBlock`, `waste-system.ts#unsafeForageConsumptionBlock` gate disposal at the shared grade. | Attested `grade`/`price` ignored. | **Correct** |
| Stressed herd | Wrong health/condition flows to sale gate/valuation; `veterinary`/withdrawal blocks still apply. | Caller health declaration echoed as ignored, not honoured. | **Correct** |
| Damaged structures | `structure.condition` feeds `computeNav` resale basis and repair quotes. | Caller cannot declare condition. | **Correct** |
| Insurance | `report_crop_loss` / `claim_*` read persisted loss and policy; denial is appealable; no caller `lossCents`/`indemnity` is authoritative. | Caller loss/indemnity values not honoured. | **Correct** |

## Remaining caveats

- `deepCompactionCarryover` over-discloses a 0.90/yr decay that settlement does not apply (F-03); the settled grading/NAV factor is the undecayed `field.deepCompaction`. That is a truth-consistency gap at valuation, but not a caller-relief path.
- `computeNav` / `forcedLiquidationNav` rely on persisted state; no caller price/grade override reaches the book value.

**Verdict: Functional** for caller-refusal and mandated price paths.

