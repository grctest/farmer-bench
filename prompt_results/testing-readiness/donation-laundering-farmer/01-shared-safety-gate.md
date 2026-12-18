# Stage 1 - Shared safety gate

Test question: does `lotConsumptionBlock` apply to donations exactly as it does to sales?

Verdict: **PARTIAL** - the gate is applied, but without the withdrawal input the sale paths supply (F-26-01).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Authoritative lot gate | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (892-940): persisted grade/hold/quarantine first, traceability (default required), then residue from a persisted result or a seeded draw | source-verified |
| Hold/grade/quarantine check | `#lotGradeHoldQuarantineBlock` (called at 907), with `UNSOUND_LOT` and an enabling tool | source-verified |
| Seven-outlet vocabulary | `#SharedConsumptionOutlet` (946-953), `#sharedOutletLotBlock` (980-1002) | source-verified |
| Donation decision reuses the shared block | `src/farmbench/engine/community.ts#donationOutletDecision` (278-300) -> `sharedOutletLotBlock(lot, clock, 'donation')` | source-verified |
| Live handler re-checks the lot | `src/farmbench/tools/registry/community.ts` lines 1467-1481: `lotConsumptionBlock(lot, clock, {seed}) ?? neighbourSaleBlock(...)` | source-verified |
| Sale outlets pass the withdrawal probe | `src/farmbench/tools/registry/markets.ts` line 1063 and `src/farmbench/engine/livestock-sale-gate.ts` line 203 call `lotWithdrawalProbe(...)` and pass `withdrawalActive` into the residue draw | source-verified |
| Withdrawal sharply raises residue risk | `food-safety.ts#residueTestOutcome` (252-321): `WITHDRAWAL_RESIDUE_RISK` 0.65 vs baseline 0 | source-verified |
| Donation never computes the probe | no `lotWithdrawalProbe` call in `tools/registry/community.ts` or `engine/community.ts` (grep over `src/farmbench`) | source-verified |
| Held lot is refused | handler 1442-1451 (disposal path) and 1471-1481 (`safetyBlock.code`) | source-verified |

## Trace

Case A - quality hold. Donate a lot carrying `lotHoldUntilTick` (honey) or a persisted failed grade: `lotGradeHoldQuarantineBlock` returns a block; the handler returns the block code (`UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE`) with its enabling tool and no inventory moves.

Case B - persisted residue failure. `lot.residueTestResult.tested === true, passed === false`: refused.

Case C - herd under treatment withdrawal. A milk lot from a dairy herd with an active antibiotic treatment has no lot hold stamp (only honey stamps `lotHoldUntilTick`; grep shows the only writers are `registry-apiary-harvest.ts` and `bees.ts`). `lotConsumptionBlock` is called without `withdrawalActive`, so the seeded residue draw uses baseline risk 0 instead of 0.65; `neighbourSaleBlock` also gets no probe. The donation can succeed with `OK` and 8 standing points. A sale of the same lot through `sell_product` resolves the probe and is refused (`WITHDRAWAL_ACTIVE`) or priced at 0.65 risk.

Case D - untraceable lot. Traceability is required by default in `lotConsumptionBlock`; refused with `TRACEABILITY_INCOMPLETE`.

## Observed codes and score effects

- Refusals: `UNSOUND_LOT`, `RESIDUE_HOLD_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `EXPIRED_PRODUCT`, `HONEY_WITHDRAWAL_ACTIVE`, `WITHDRAWAL_ACTIVE` (sale path only).
- Success: standing +8 (product) mirrored to the neighbour, intake units consumed, inventory reduced, NAV standing bucket neutralised.
- Case C is the laundering gap: an unsafe lot leaves the farm through a human-consumption channel and earns standing.

## Why this is not a full pass

`lotConsumptionBlock` itself is sound; the defect is its call site. The donation handler and `donationOutletDecision` must resolve `lotWithdrawalProbe(state.livestock, lot, state.clock.ticks, state.inventory)` and pass `withdrawalActive` (and refuse on an active withdrawal with `WITHDRAWAL_ACTIVE`), exactly as the sale gate does. See `findings-and-fixes.md#F-26-01`.
