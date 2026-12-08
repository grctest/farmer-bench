# Food safety residue lab (`food_safety_residue_lab`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-21-food-safety-residue-lab.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon. Runtime not re-probed.

## Overall verdict

**Fully functional technically; economic result not established.** -> **Partially functional technically (NEW-01/NEW-02/NEW-04); economic result not established.**

The lab service is a real tool group (`src/farmbench/tools/registry/food-safety-residue-lab.ts`): `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`, plus status reads (`get_food_safety_status`, w3-read-tools.ts:400-488; `get_residue_status`, quotes.ts:796-852). The failure economics are engine-owned: `RESIDUE_TEST_FINE_CENTS = 30_000` (`src/farmbench/engine/food-safety.ts:178`) and `RESIDUE_TEST_FEE_CENTS = 1_500` (food-safety.ts:186), and withdrawals gate the sale (injectable/medicated-feed/milk-discard windows shared with the livestock health gate).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service identity | Fully functional | tool entries above; `residueTestRequired`/`residueTestOutcome` are exported authorities (food-safety.ts:47-51, 198-267) |
| 2 | Test requirement/outcome | Fully functional | a residue test produces persisted pass/fail state consumed by sale gates (`withPersistedResidueResults`, food-safety.ts:353-371; `lotConsumptionBlock`, :816-857) |
| 3 | Fine | Fully functional (corrected) | The 30,000c fine comes from the constant, not a caller, but it is posted only for a **failed lab test**, not a missing one, and only when cash covers it (food-safety-residue-lab.ts:168-201; NEW-04) |
| 4 | Withdrawal windows | Fully functional | injectable 18-28 d, medicated feed 5-7 d, milk discard 72-96 h (`ANTIBIOTIC_WITHDRAWAL_DAYS`, calibrated-livestock.ts:493-498) enforced through `herdWithdrawalActive` (food-safety.ts:59-67) and `withdrawalTicksRemaining` (livestock-health.ts:31) |
| 5 | Honey path | Fully functional (recovery hint wrong) | `clear_honey_residue` clears the colony flag only after disposal or a verified re-sample (food-safety.ts:977-997); its `enablingTool` is not a tool (NEW-05) |
| 6 | Observation | Fully functional | `get_food_safety_status` includes countdowns, lot holds and the fine (w3-read-tools.ts:400-488); `get_residue_status` previews the sale-side risk (quotes.ts:796-852) |
| 7 | No caller bypass | Partially functional | result args are echoed, never trusted (food-safety-residue-lab.ts:24-35); but a caller `productId` overrides the lot's product for withdrawal matching (NEW-02) |
| 8 | Profit/invariants | Not established | test cost vs avoided fine/rejection needs a run |

## Enhancement pass

Source-only re-verification of 11 material claims (the tool group, the fine constant, the withdrawal windows and the 8 stage verdicts).
Counts: **8 confirmed / 3 corrected / 0 invalidated / 5 new findings**. Corrected: stage 3 (fine scope), stage 5 (recovery hint) and stage 7 (caller `productId`). New: NEW-01 (High), NEW-02 (Medium), NEW-03 (Low), NEW-04 (Medium), NEW-05 (Low). No runtime probe was performed.

## Findings

No original material finding.

### NEW-01 (High) - A failed residue result is permanent: no re-sample, disposal or clearance path

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/food-safety.ts#withPersistedResidueResults` (food-safety.ts:353-371), `#lotConsumptionBlock` (food-safety.ts:816-857), `#disposeRefusedLot` (food-safety.ts:660-720); `src/farmbench/tools/registry/food-safety-residue-lab.ts` (`run_residue_test` :109-127, `cancel_residue_test` :281-295).
- Why: `withPersistedResidueResults` never overwrites an existing `residueTestResult`, and `lotConsumptionBlock` blocks any lot whose persisted result failed. Once a failure is persisted (by the lab tool or by the sale-side re-roll in `markets.ts:963-983`), `run_residue_test` returns `alreadyTested` with fee 0 and the same failed result, `cancel_residue_test` returns `ALREADY_TESTED`, and `disposeRefusedLot` refuses because `lotGradeHoldQuarantineBlock` does not consider `residueTestResult`. The lot is stuck out of lawful human-consumption channels for the rest of the run.
- Fix: expose a lawful recovery path - a paid re-sample that can replace a failed result (`run_residue_test` with a fresh sample id), and/or a disposal outlet that treats a failed persisted residue as a refusal (`lotGradeHoldQuarantineBlock` -> `LOT_REFUSED` with the posted disposal cost).
- Positive regression scenario: a failed milk lot can be either re-sampled after the withdrawal clears (new result replaces the old) or disposed of at `LOT_DISPOSAL_COST_CENTS`, and the sale gate then reflects the new state.
- Negative regression scenario: a passed result is never re-rolled or overwritten by a re-sample, and a failed lot cannot be sold by any outlet before recovery.

### NEW-02 (Medium) - `run_residue_test` trusts a caller `productId` over the lot's own product

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` (food-safety-residue-lab.ts:93, 103-108, 128-135); `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (food-safety.ts:75-100).
- Why: `const productId = stringArg(input, 'productId') || lot.productId;` lets a caller name any residue-tested product for a lot. `matchingWithdrawalActive` and `residueTestOutcome` then use that product's species map and persisted result key, so naming a product from an untreated species can hide a live withdrawal on the lot's real source herd.
- Fix: derive `productId` from `lot.productId` only, and echo a caller value back in `ignoredArgs` instead of applying it.
- Positive regression scenario: a pork lot from a treated swine herd fails the screen even when the caller passes `productId: 'milk'`.
- Negative regression scenario: passing the lot's own product id changes nothing, and the ignored caller value is reported without affecting the result.

### NEW-03 (Low) - `testKind` never reaches the outcome

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` (schema :67-70, outcome :128-135); `src/farmbench/engine/food-safety.ts#residueTestOutcome` (food-safety.ts:198-267).
- Why: `antibiotic-screen` and `foreign-matter` are accepted and echoed, but `residueTestOutcome` takes no test kind; both kinds return the identical seeded residue/foreign-matter draw for a lot.
- Fix: pass `testKind` into `residueTestOutcome` and branch the risk (withdrawal residue for antibiotic-screen, traceability/foreign matter for foreign-matter), or reduce the schema to one kind.
- Positive regression scenario: an untraceable lot fails a `foreign-matter` screen while a withdrawal-active lot fails an `antibiotic-screen`.
- Negative regression scenario: a clean, traceable lot with no withdrawal passes both kinds.

### NEW-04 (Medium) - The residue fine is posted only when cash covers it and is never accrued

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` (food-safety-residue-lab.ts:168-201); also `src/farmbench/tools/livestock/registry-livestock-sales.ts` (registry-livestock-sales.ts:714-757).
- Why: `fineLedger` is posted only if `violationState.finance.cashCents >= fineCents`. With less cash the 30,000c fine simply disappears: no payable is accrued, and the `residueFinePosted` marker is not written. Because the lot keeps its persisted result, it cannot be re-tested to collect the fine later - the penalty is permanently forgiven. This is the cash-capped fine pattern already confirmed elsewhere in the corpus, in its most forgiving form.
- Fix: accrue the unpaid remainder to `accounts_payable` (a `payOrAccrue` helper), as lease clawbacks and insurance night already do, and stamp the fine marker regardless of how much cash was available.
- Positive regression scenario: zero cash + a failed test leaves cash unchanged and an `accounts_payable` balance equal to the fine; a later sale or settlement clears it.
- Negative regression scenario: with sufficient cash the fine is debited once and no payable remains; a second run does not double-post.

### NEW-05 (Low) - `clear_honey_residue` names a function as `enablingTool`

- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (food-safety-residue-lab.ts:352); `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked` (registry-apiary-harvest.ts:36).
- Why: `enablingTool: 'honeyTradeBlocked'` is an internal function name, not a registered tool, so the agent-facing recovery hint points at nothing invocable.
- Fix: name a registered tool (e.g. `get_food_safety_status`, or the apiary harvest/sale tool) in `enablingTool`.
- Positive regression scenario: a consumer can resolve the reported `enablingTool` in `TOOL_REGISTRY` and the hint leads to the honey status/read path.
- Negative regression scenario: the residue flag still clears only after disposal or a verified re-sample; changing the label must not weaken the gate.

Method: [verification.md](verification.md).
