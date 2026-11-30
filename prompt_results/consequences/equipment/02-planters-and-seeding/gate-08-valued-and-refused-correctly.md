# Gate 8 — Valued and refused correctly (planters/seeding)

Crop lots and planter sale/collateral use the same population, stand, safety and condition truth; no caller label upgrades them — except where the truth itself is missing.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Planter `sell_machine`/auction/collateral; crop-lot sale/processing/donation/collateral outlets | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` |
| Registration/availability predicate | Damaged, leased, liened and in-use planters gated or discounted from live state | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Handler | `machineSaleQuoteCents` -> `auctionSettlement`; lot grade/price from settled stand truth (seed error, emergence, frost, crusting, void) | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Repair/reseed then resell prices the recovered state with history — no compounding, no lien bypass | `src/farmbench/engine/machinery.ts#repairNetNavCents` |
| Scheduler/Night caller | In-use planters cannot be sold from under an active order | `src/farmbench/engine/machinery.ts#machineGrounded` (gating seam family) |
| Persisted state | Thin/failed stands persist into lot grade; planter wear/debt persists into quotes | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Observation/alert | Quotes and grade previews disclose discounts pre-commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Recovery action | Ownership transfer, seed return/relicense, lot split, custom planting, donation, forced sale move the same truth — none upgrades it | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Buyer/disposal gate | Same condition/safety gate at every outlet incl. collateral and `forcedLiquidationNav` | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | No caller-supplied price enters settlement; revenue derives from settled grade/quantity | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |

MISSING — contaminated seed/output has no buyer/refusal gate because contamination has
no persisted identity (gap F-P1): an unsaleable lot cannot be refused, downgraded or
lawfully disposed, it simply does not exist as a category. Fire/spill likewise (F-P2).

Verdict: **Partially functional**

Evidence class: source-verified
