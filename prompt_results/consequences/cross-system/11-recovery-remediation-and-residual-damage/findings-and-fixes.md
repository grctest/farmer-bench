# Findings and fixes

Severity-ranked. All **source-verified**; none runtime-probed. Ids are state-derived (`M-*`, `L-*`, `H-*`).

Counts: **1 High, 1 Medium, 1 Low.**

## F11-01 (High) Repair is priced from the pre-repair resale basis, so a near-worthless machine is restored to full value for one cent

- Exact source: `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (1098-1108) → `#repairQuoteCents` (1078-1090) with `resaleValueAtCondition(machine, machine.condition)` (541-553, `max(1, ...)` floor); `#machineRepairQuote` (1180-1229); posted by `src/farmbench/tools/registry/machinery-repair.ts:307-439`. The same gain is priced from `fullConditionValueCents` in `src/farmbench/engine/shop.ts:325-328`.
- Caller chain: `repair_machine(machineId:'M-<n>', conditionGain:100)` → `machineRepairQuote` → `dealerRepairQuoteCents` → at condition 0 the basis is 0 → `labourCents = 1` → `repairs` 1 c / `cash` 1 c → `repairMachine` writes condition 100 → `withRecomputedResale` revalues the machine at the full-condition basis (less hours/age/haircut).
- Persisted before/after: before `condition = 0`, `resaleValueCents ≈ 0`, machinery NAV near zero; after `condition = 100`, `resaleValueCents = realisticResaleValueCents(...)`, NAV up by the restored value, cash down 1 cent.
- Ledger effect: repairs debit 1 cent / cash credit 1 cent.
- Why it matters: this is the "full reset for free" the recovery contract forbids; `repairNetNavCents` publishes the windfall, and the shop path on the same machine charges orders of magnitude more.
- Exact fix: price the gain from the basis it restores. Charge `repairQuoteCents(fullConditionValueCents(machine), conditionGainApplied, express)` (already computed as `publishedQuoteCents` at `machinery-repair.ts:335`) or floor the current-basis quote at a published share of `repairValueGainCents(machine, gain)`; use one authority for direct and shop repairs.
- Positive regression: two machines with the same condition and gain pay the same repair price regardless of purchase history.
- Negative regression: a condition-0 machine repaired to 100 does not cost 1 cent; `repairNetNavCents` is not a near-total windfall; a replay returns `ALREADY_SETTLED` with no second charge.

## F11-02 (Medium) The documented uniform sale-side spray-residue refusal has no caller

- Exact source: `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal` (411-440), `#RESIDUE_REFUSAL` (367), `#RESIDUE_REFUSAL_THRESHOLD` (374). A content search over `src/farmbench` finds no caller outside the defining module. Its doc says "every outlet (sale, donation, feed, slaughter, salvage, insurance, collateral) refuses with this code".
- Caller chain today: `contaminationFactor` is read only by the sprayer-hygiene status tool and by `sprayEfficacyMultiplier` (886-900), which reduces spray efficacy. No sale, donation, insurance or collateral handler calls `sprayResidueRefusal`.
- Persisted before/after: a field/machine contamination debit above 0.1 persists in `extendedSystems.sprayerHygiene`, but a lot from that field sells at the ordinary quote; nothing changes at the outlet.
- Ledger effect: none from the refusal (it never runs); the cleanout cost is optional.
- Why it matters: a documented food-safety refusal is advisory-only, so contaminated output can leave through every outlet; the only consequence is a future spray-efficacy discount.
- Exact fix: call `sprayResidueRefusal({ fieldId, machineId, productId, overrides })` from the shared lot gate used by the outlets (or add it to `lotConsumptionBlock`'s inputs where field/machine identity is known), returning the code with the original state when non-null; register `RESIDUE_REFUSAL` in the domain-rejection set.
- Positive regression: a clean field/machine with no contamination sells normally.
- Negative regression: with a contamination debit above the threshold, the sale and donation both return `RESIDUE_REFUSAL` with `manage_sprayer clean` as the enabling tool and no cash movement; after the paid cleanout the sale succeeds.

## F11-03 (Low) A failed lot residue test has no verified re-sample path, unlike honey

- Exact source: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (858-906) returns the persisted `residueTestResult` forever; `residueTestOutcome` (200-269) returns `input.persisted` when tested, so a retry cannot re-roll. Honey has a clearance path: `#clearApiaryResidueViolation` (1031-1051) clears a colony flag after disposal or a verified re-sample.
- Persisted before/after: lot result `{tested:true, passed:false}` stays; every shared outlet refuses; only lot removal (2,500–50,000 c) ends it.
- Ledger effect: disposal loss, no cash.
- Why it matters: a seeded false positive condemns a lot with no second-chance evidence, while the sibling honey seam explicitly supports verified re-sampling; the "fail then pass" NAV-cap scenario is unreachable.
- Exact fix: add a paid verified re-sample action (new lab round with a distinct once key, e.g. `residue-resample:<lotId>:<n>`) that can replace a failed result only when the sample is fresh and the lot is still on farm; or document explicitly that a failed test is terminal and remove the pass-credit framing for it.
- Positive regression: a passing first test still yields the +100 NAV credit.
- Negative regression: after a paid verified re-sample that passes, the lot is saleable and the NAV bucket moves from −500 to +100 without a second disposal charge; a replayed re-sample does not re-roll.

## Resolved since prior audit

The previous run's report files in this folder were replaced without being carried forward as truth (batch rule). No prior finding is claimed resolved or still-open here; each finding was re-derived from current source. Symbol-level guards confirmed live in this pass: `customWorkCompletionKey`/`isCustomWorkSettled` (`finance.ts:228-243`), `preventedPlantingPaidKey` (`insurance-engine.ts:574-585`), `cleanSprayer`/`contaminationFactor` (`sprayer-hygiene.ts`), and `removeHeadAndValue` (`livestock-value.ts:142`).
