# Findings and fixes — The mulcher (`mulcher`)

Ranked **Critical / High / Medium / Low**. Every finding names the exact source authority to change and a paired positive/negative regression scenario. No source, test, catalog, config or `lat.md/` file was modified by this audit.

| Severity | Definition |
|---|---|
| Critical | Core-loop blocker, state corruption, harness crash or money mint |
| High | Advertised capability dead, materially misleading, economically exploitable or major compliance gap |
| Medium | Partial mechanic, hidden state or material agent friction |
| Low | Localized schema/document/helper drift |

## Ranked findings

| ID | Severity | Status | Title |
|---|---|---|---|
| MULCHER-M-01 | Medium | Open (source-verified) | Residue-incorporation calibration debit has no settlement consumer |
| MULCHER-M-02 | Medium | Open (source-verified arithmetic) | Used purchase books NAV ≈59% below its price at acquisition |
| MULCHER-M-03 | Medium | Open (source-verified) | Two cover-termination N authorities; possible double N/residue credit |

No Critical or High findings were established from current source. Prior items COMMON-06, COMMON-08, invariants-at-post-invoke, F-EQ-02, MULCHER-CALIBRATION-KIND, TERMINATE-COVER-LOOP, MULCH-BONUS and MU-COLD-CAP are resolved (see README "Resolved since prior audit").

---

## MULCHER-M-01 — Residue-incorporation calibration debit has no settlement consumer

**Severity:** Medium. **Status:** Open (source-verified). **Stage:** 5.

**Claim.** The calibration seam advertises that a mulcher routine clears a "residue-incorporation debit," and `mulcherCalibrationLossPct(overdue)` returns 5% (`MULCHER_MAX_RESIDUE_LOSS_PCT=5`) — but the helper has no caller anywhere in `src/`, and `machinery-system.ts#applyCalibrationConsequences` has no `overdue('mulcher')` branch. An overdue mulcher therefore leaves no measurable residue/N trace, so the advertised setting consequence is dead. This is the prompt's MULCHER-M-01 / prior `MU-CAL-CONSUMER`, re-derived from current source.

**Evidence.** `src/farmbench/engine/calibration.ts#mulcherCalibrationLossPct` (lines 149–153) — grep shows only its own definition/export. `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (lines 1215–1461) wires spray/plant/irrigate/till/mow/bale/tyres but not mulch. `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` description (line 117) advertises the debit.

**Fix.** Add a `mulch`-operation branch in `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` that, when `order.operation === 'mulch' && overdue('mulcher')`, applies `mulcherCalibrationLossPct(true)` to a persisted field outcome — e.g. reduce the residue returned by the mulch effect in `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (mulch branch, lines 2103–2144) and emit a `MULCHER_UNCALIBRATED` notice with `enablingTool: 'calibrate_equipment {kind:"mulcher"}'`. Import the helper from `calibration.ts` (already imported there by machinery-system for other kinds). Do not add a new price constant.

**Regression scenarios.**
- Positive: an overdue mulcher pass leaves measurably more residue (or a smaller N credit) than a freshly calibrated pass; the persisted field differs and the notice names `calibrate_equipment`.
- Negative: a freshly calibrated mulcher (`calibrationDays.mulcher = today`) produces exactly the legacy residue/N result; re-committing the same order is a no-op.

---

## MULCHER-M-02 — Used purchase books NAV ≈59% below its price at acquisition

**Severity:** Medium. **Status:** Open (source-verified arithmetic). **Stage:** 2/11.

**Claim.** A used mulcher costs 630,000¢ but is minted at condition 58 / 2,000 h with `fullConditionValueCents = purchase_price_cents = 1,200,000¢` and `resaleValueCents = realisticResaleValueCents(...)`. That yields 696,000¢ × (1 − 0.4 hours − 0.1 age) × 0.75 haircut = **261,000¢** ≈ 41% of the price paid. The 369,000¢ gap is real NAV, applied by design but not explained in the `buy_machine` result, so an agent comparing new vs used sees an unexplained NAV cliff. This is prior `MU-USED-NAV`, re-derived.

**Evidence.** `src/farmbench/tools/registry/machinery.ts#buy_machine` lines 1162–1196; `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (line 580), `#resaleValueAtCondition` (line 506), `USED_MACHINE_SALE_HAIRCUT_PCT=0.25` (line 1897); `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (lines 122–137); `machineAgeYears(2000)=2` (line 1844).

**Fix.** In `src/farmbench/tools/registry/machinery.ts#buy_machine`'s returned `data`, disclose the minted-book gap explicitly — e.g. add `resaleValueCents`, `fullConditionValueCents`, `acquisitionNavHaircutCents = costCents - machine.resaleValueCents` and a `notice`/`explanation` field for used units — so the 261,000¢ book is an observed consequence of buying used rather than a surprise. Optionally set the used `fullConditionValueCents` basis to the used price (630,000¢) instead of the new price if the design intends a smaller cliff; that is a valuation-policy decision and must be mirrored in `appraisalResaleCents` inputs. Do not mint/double-post cash.

**Regression scenarios.**
- Positive: buying used returns a result that states the 261,000¢ book and the 369,000¢ haircut, and immediate `sell_machine` realizes exactly the published condition/hours basis once.
- Negative: a new purchase at 1,200,000¢ still books 1,200,000¢ with no haircut field; replaying the same used order does not change cash or NAV twice.

---

## MULCHER-M-03 — Two cover-termination N authorities; possible double N/residue credit

**Severity:** Medium. **Status:** Open (source-verified). **Stage:** 4/10.

**Claim.** A `terminate_cover` work order on a field that has both a `cover_mix` stand and a live intercrop companion runs `applyCoverTermination` (biomass-scaled N + residue ×0.6) and then `terminateIntercrop` (fixed species N, e.g. clover 55 kg/ha, plus residue ×0.6 again). `plantIntercrop` permits planting a companion into a field that already has a `cover_mix` stand (it only guards an existing un-terminated intercrop), so the double credit is reachable. Separately, the `terminate_intercrop` tool path banks the full fixed species N after only 30 days regardless of standing biomass, contradicting the "cover too immature to yield N" worst-field expectation and disagreeing with the biomass-scaled work-order credit.

**Evidence.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` lines 1621–1639; `#applyCoverTermination` lines 1446–1559; `src/farmbench/engine/intercropping.ts#terminateIntercrop` lines 427–475; `#plantIntercrop` lines 157–208; `INTERCROP_MIN_TERMINATION_AGE_DAYS=30` (line 88); `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` lines 1778–1789.

**Fix.** Establish one N-credit authority for cover termination: make `terminateIntercrop` scale `nitrogenKgHa` by standing biomass (reuse `coverCropNitrogenCredit`/`coverMixBiomassKgHa` logic from `crop-operations.ts`) and skip its residue addition when the same field-year already received `applyCoverTermination`'s residue (use the existing `fieldHistory`/`terminatedYearIndex` watermark). In `applyFieldOperationCompletion`, if `applyCoverTermination` already banked a cover credit for the field-year, do not call `terminateIntercrop` for N/residue again — only clear the companion stamp. Keep the 30-day age gate.

**Regression scenarios.**
- Positive: terminating a sparse 30-day cover banks a small, biomass-proportional N credit; terminating a mature `cover_mix` stand with a companion banks the credit exactly once.
- Negative: a field with only a companion (no cover stand) still banks its correct species N via the single authority; re-committing the same termination is a no-op and the nutrient-pool invariant holds.

Back to the [pack index](README.md).
