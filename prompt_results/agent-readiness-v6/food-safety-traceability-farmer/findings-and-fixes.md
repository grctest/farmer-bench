# Findings and fixes - food-safety and traceability

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material friction), **Low** (localized schema/document/helper drift).

## FS-01 - High - Withdrawal probe fails open for raw products with no species mapping and no lineage

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (`food-safety.ts:77-102`), reading `PRODUCT_RESIDUE_SPECIES` (`food-safety.ts:34`).
- **Why:** with no `sourceHerdIds`, a raw product scans only herds whose species is in `PRODUCT_RESIDUE_SPECIES[productId] ?? []`; an unmapped id yields an empty set and `false` even while a treated animal's withdrawal runs. `processed_*` with no lineage also returns `false` at `:90`. Callers that pass no lineage: the aggregate in `livestockResidueTest` (`livestock-sale-gate.ts:197-201`), `get_food_safety_status` (`w3-read-tools.ts:466-472`), `sell_product` aggregate (`registry-livestock-sales.ts:787`) and `sell_spot` aggregate (`markets.ts:1021`). This is H-37-1 re-derived at its current owner.
- **Fix:** in `matchingWithdrawalActive`, treat an empty species mapping for an animal-derived product as a traceability failure rather than a pass (fail closed), and derive candidate herds from the lot's origin chain (`lotSourceHerdIds`) at every sale outlet; keep crop-only products exempt.
- **Positive regression:** treat a dairy cow (`mastitis-antibiotic`, 96 ticks), sell a raw product whose id is absent from `PRODUCT_RESIDUE_SPECIES` from a lot with no lineage, assert the sale is rejected (`WITHDRAWAL_ACTIVE`/`TRACEABILITY_INCOMPLETE`).
- **Negative regression:** a crop-only product with no herds is not blocked by the cattle treatment.

## FS-02 - Medium - Alternate consumption outlets pass no withdrawal truth to the shared lot gate

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/community.ts` donation (`community.ts:1449-1452`) and neighbour-sale path via `src/farmbench/engine/community.ts#sharedOutletLotBlock` (`community.ts:424-436`); `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (`food-safety.ts:882-904`).
- **Why:** `lotConsumptionBlock` prices treatment withdrawal only when the caller supplies `withdrawalActive`; the donation/neighbour callers do not, so the residue draw is computed with `withdrawalActive: false`. A milk or egg lot from a herd inside withdrawal can be donated or neighbour-sold while every cash outlet refuses it. Grade/hold/quarantine parity still holds.
- **Fix:** in `sharedOutletLotBlock`, derive `withdrawalActive` per lot with `lotWithdrawalProbe(state.livestock, lot, clock.ticks, state.inventory)` (falling back to `matchingWithdrawalActive`) and pass it into `lotConsumptionBlock`; do the same in the donation handler.
- **Positive regression:** treat a cow, donate its milk lot, expect `RESIDUE_HOLD_ACTIVE` (or a withdrawal block) and no donation receipt.
- **Negative regression:** after the withdrawal expires, the same donation succeeds and grants standing once.

## FS-03 - Medium - Residue fine is silently skipped when cash is short (no payable)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:847-867`; mirrored in `src/farmbench/tools/registry/food-safety-residue-lab.ts:196-210`.
- **Why:** the fine posts only when `cashCents >= fineCents`. A farm that keeps cash below 30,000 cents takes the residue rejection (and the violation) but pays nothing; the penalty is avoidable by spending, and no `accounts_payable` obligation is created. `postEvasionFine` (`livestock-sale-gate.ts:391-412`) shows the intended shape: cash up to available, payable for the rest.
- **Fix:** post `fines` debit for the full `fineCents` with `cash` credit `min(fineCents, cash)` and `accounts_payable` credit for the remainder, under the same once-key.
- **Positive regression:** cash 10,000, failed residue (30,000): expect fines debit 30,000, cash credit 10,000, payable credit 20,000, once.
- **Negative regression:** cash 40,000: fines debit 30,000, cash credit 30,000, no payable; a retry posts nothing.

## FS-04 - Low - Treatment ids collide within one tick

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-health.ts#recordTreatment` (`livestock-health.ts:165`), called without an id suffix by `treatLivestock` (`registry-livestock-husbandry.ts:1096-1102`).
- **Why:** the id is `TRT-<groupId>-<startedTick>`. Ticks advance per phase, not per tool call, so two treatments of one herd in one phase (different products or animals) produce duplicate ids; `treatmentPrecision` keeps only the last while `treatments` retains duplicates, making `blockingTreatmentId` ambiguous.
- **Fix:** pass `idSuffix` from `treatLivestock` (for example the count of existing treatments + 1) or make `recordTreatment` allocate a unique id against the herd's existing records.
- **Positive regression:** two `treat` calls in one phase yield two distinct treatment ids and both appear in `get_food_safety_status`.
- **Negative regression:** one treatment keeps the legacy `TRT-<group>-<tick>` shape.

## FS-05 - Low - Unlisted treatment product accepts a caller-chosen zero withdrawal

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` (`livestock-husbandry.ts:1238-1247`) with `treatLivestock`'s label floor (`registry-livestock-husbandry.ts:1044-1064`).
- **Why:** an unlisted product returns `withdrawalTicks = requested ?? 48`, and `labelWithdrawalTicks` is 0 when no rule matches, so `withdrawalTicks: 0` is accepted. A treatment can be recorded with no withdrawal clock by naming a product the table does not know.
- **Fix:** floor unlisted products at the published default (48 ticks) and reject a requested withdrawal below it with `WITHDRAWAL_TOO_SHORT`.
- **Positive regression:** `treat` with product `mystery-antibiotic`, `withdrawalTicks: 0` is rejected or recorded at 48.
- **Negative regression:** `withdrawalTicks: 60` is accepted and the sale stays blocked for 60 ticks.

## FS-06 - Low - `residueTestOutcome` accepts an unused `clock`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/food-safety.ts#residueTestOutcome` (`food-safety.ts:200-269`).
- **Why:** `clock` is part of the input type but never read, suggesting a time-dependent draw that does not exist.
- **Fix:** remove `clock` from the input type and every call site, or use it in the draw coordinate if time-dependence was intended.
- **Positive regression:** typecheck after removal; outcomes for a fixed lot are unchanged.
- **Negative regression:** a test asserting the stable coordinate still returns the same result across phases.

## FS-07 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Why:** stale navigation makes an agent assume a current remediation map that is no longer published.
- **Fix:** restore the maps or update the scenario prompts to point at `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md` and `lat.md/tool-catalog.md`.
- **Positive regression:** every `lat.md/...` path in the prompt resolves on disk.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## FS-08 - Low - Raw-product residue outcomes are not persisted to the lot

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:809-826` (no `withPersistedResidueResults`) versus `src/farmbench/tools/registry/markets.ts:1046` and `src/farmbench/tools/registry/food-safety-residue-lab.ts:146`.
- **Why:** the same seeded test is persisted at two outlets and not at the main livestock-product outlet, so the `residueComplianceCents` NAV bucket (`scoring.ts:590-596`) and later readouts do not see it. The draw is deterministic, so no re-roll occurs.
- **Fix:** apply `withPersistedResidueResults(state, residueOutcome)` before settlement in `sellLivestockProduct`, as the spot path does.
- **Positive regression:** a failing test on a milk lot leaves `residueTestResult` on the lot and the NAV bucket reflects the write-down.
- **Negative regression:** a passing test adds the bounded credit once; a retry does not duplicate it.

## Notes

- No Critical finding: no money mint or state corruption was established. The fine-evasion gap (FS-03) loses revenue to the treasury, it does not mint cash.
- M-37-3 and L-37-4 are treated as resolved per the brief and re-checked by source (see README).
- All runtime behaviour is marked not re-probed: this unattended batch ran no app, dispatcher probe or model provider.
