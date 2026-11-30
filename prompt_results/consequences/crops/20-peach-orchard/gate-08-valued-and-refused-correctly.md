# Gate 08 — Valued and refused correctly (peach orchard block)

Fruit lots and block salvage consume the same quality/grade/lien truth; no caller label upgrades a lot and no weak outlet launders it.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sale settles the recorded quality-adjusted book value, no caller price | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (book value authoritative; no market quote exists for fruit ids) |
| Registration/availability | Refused `sample` grade mints no revenue anywhere | `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`; `#FRUIT_QUALITY_REFUSAL_CODE` |
| Handler | Refusal shared by sale, donation, processing, and forced sale | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`; disposal shims in community, value-added-processing, and market-channels registries |
| Engine mutation | Liened lots blocked until release | `src/farmbench/engine/lender.ts#lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`) |
| Scheduler/Night caller | No Night path regrades or sells lots | No lot-mutating Night caller found (source-verified absence) |
| Persisted state | Bunch/flower lots refused at the fruit outlet | `src/farmbench/engine/perennial-blocks.ts#FRUIT_FLOWER_LOT_CODE`; `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` |
| Observation/alert | Refusal carries the outlet that can still take the lot or the disposal exit | `QUALITY_REFUSED` semantics; `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` |
| Recovery action | Paid disposal is the single exit for refused lots across outlets | `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` (losses debit, no sale booked) |
| Buyer/disposal gate | Cold chain: no cooler seam — fruit settles as instant sale at book value | Documented design in `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`; see F-PE-03 (Low) |
| Ledger/NAV settlement | Invalid (zero/non-integer value, missing lot) sales rejected pre-posting | `INVALID_SALE`, `NO_SUCH_LOT` guards |

Verdict: Pass with a documented exclusion (no cold-chain seam by design).

Evidence class: source-verified.
