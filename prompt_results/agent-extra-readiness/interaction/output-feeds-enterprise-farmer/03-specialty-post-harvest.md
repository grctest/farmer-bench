# Stage 3 — Specialty post-harvest

## Question

Does `processHarvestLot` mint one sellable graded lot and properly clear its source without a phantom residue or unposted premium?

## Intended contract (docs)

`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` says `processHarvestLot` charges labour and energy, trims loss and upgrades the lot grade within daily capacity, and openly records a remaining gap: "`processHarvestLot` still leaves a zero-quantity graded lot that no sale tool accepts." `lat.md/crop-operations.md#Hauling and storage` ties inventory quantities to downstream settlement; `lat.md/agent-readiness.md#Post-v2 remediation pass (current implemented state)` instead claims "`processHarvestLot` minting a graded saleable lot" is closed.

## What works

- Live caller chain: `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` imports `buildPostharvestLine` and `processHarvestLot` (lines 22, 25) and invokes them at lines 73 and 99. `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:14` publishes wash/pack, cooling and grading profiles.
- `--seed 1` probe: `build_postharvest_line {kind:'wash_pack'}` → `OK POST-0-1`, capital 1,200,000c and a NAV-bearing structure; `process_harvest_lot {lotId:'LOT-CROP-1', lineId:'POST-0-1'}` → `OK`, `costCents 12500`, `premiumCents 34920`, `lotId LOT-CROP-1-GRADED`. One graded lot was minted with `quantity 485`, `grade A` from a 500 kg grade-B potato lot, matching the 3% trim and 18% premium profile.
- Capacity is per line per day (`processedKg[dayKey][lineId]`), and the graded lot keeps the source `productId`, so the ordinary crop sale tools can select and settle it.
- The graded lot is real inventory: `src/farmbench/tools/registry/observe.ts#get_inventory:333` returned both the zero-qty source and the 485 kg graded lot, and `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` covers the emitted grade.

## What is broken or missing for an AI agent

- **Source residue:** the raw lot becomes `quantity: Math.max(0, lot.quantity - consumedKg)` at `postharvest.ts#processHarvestLot:238-242`, i.e. quantity 0 on a full batch. The probe confirmed `sourceLotQuantity 0` and `zeroQuantityLots ['LOT-CROP-1']`. The doc's "zero-quantity graded lot" is actually the zeroed *source*; the graded lot is sellable, so that specific doc claim is wrong while the underlying residue is real.
- **Unposted premium mint:** `postharvest.ts#processHarvestLot:218-228` computes `processedValue = valuePerKg * keptKg * 1.18` and returns it as `revenueCents`, but the only ledger entry (lines 249-258) debits labour/utilities and credits cash for the cost. Inventory value rose from 200,000c (500 kg) to 228,920c (485 kg) = **+28,920c** with no ledger posting; cash only fell by 12,500c. `src/farmbench/engine/scoring.ts#computeDetailedNav:1067` counts the graded value in NAV.
- **Documentation contradiction:** `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` calls the zero-quantity lot an open gap while `lat.md/agent-readiness.md#Post-v2 remediation pass` calls the mint closed. An agent reading docs cannot tell which invariant to expect.

## Fix

1. In `processHarvestLot`, splice the source out when `consumedKg === lot.quantity` (`inventory = [...state.inventory.slice(0,index), gradedLot, ...state.inventory.slice(index+1)]`) instead of retaining a zero-qty row; update the crop-operations doc and mark the agent-readiness "closed" note as applying only to the graded-lot mint.
2. Post a balanced ledger entry for `premiumCents` (inventory debit / an income or revaluation account credit), or derive `processedValue` from the source's pro-rated value so no unmatched NAV appears.
3. Add a `tests/unit/engine/postharvest.test.ts` assertion that a full-batch process leaves no zero-quantity lot and that inventory value delta equals the posted ledger delta.

## Evidence citations

`src/farmbench/engine/postharvest.ts#processHarvestLot:177-285` (graded lot 229-237, raw lot 238-242, ledger 249-258); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:99`; `src/farmbench/engine/scoring.ts#computeDetailedNav:1067`; `--seed 1` probe fields `specialty.process`, `specialty.sourceLotQuantity`, `specialty.gradedLot`, `specialty.zeroQuantityLots`, `specialty.cashBefore/cashAfter`.
