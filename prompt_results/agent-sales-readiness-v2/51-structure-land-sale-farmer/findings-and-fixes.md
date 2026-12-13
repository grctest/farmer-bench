# Findings and fixes - 51 structure-land-sale farmer

| id | Severity | Title |
|---|---|---|
| FB-51-01 | Low | Structures observation names a read-only enabling tool instead of `sell_structure` |
| FB-51-02 | Low | `sell_structure` measures gain/loss against its own quote, so a gain is impossible and the recorded basis can linger |
| FB-51-03 | Low | Below-basis land sale leaves unabsorbed land basis and books no loss |

---

## FB-51-01 - Low - Structures observation names a read-only enabling tool instead of `sell_structure`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:1438-1444` sets `enablingTool: 'get_structure_status'`; the sale tool is `sell_structure` (`src/farmbench/tools/registry/structures.ts:176`).
- **Why:** the observation slice is explicitly "Resale quotes and cost basis for land, structures and machines" (`src/farmbench/engine/observe.ts:2109`), so its enabling tool should be the sale outlet. An agent that follows it only reads status.
- **Exact fix:** set `enablingTool: 'sell_structure'` (optionally add `statusTool: 'get_structure_status'`).
- **Positive regression scenario:** an agent seeing a structure resale in observation is pointed at a tool that can actually sell it.
- **Negative regression scenario:** the status tool remains available under its own name.

---

## FB-51-02 - Low - `sell_structure` measures gain/loss against its own quote, so a gain is impossible and the recorded basis can linger

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/structures.ts:236-300` (`bookValueCents = grossCents`; entries credit `structures` by the quote).
- **Why:** since `proceeds = gross - commission - transport < gross = book`, `gainCents` is always 0 and `lossCents` is always exactly the fees. A structure whose resale exceeds its recorded cost never books a gain, and if the `structures` account holds the original build cost, the uncredited remainder stays on the books after the asset is gone.
- **Exact fix:** read the recorded structure basis (ledger `structures` balance attributed to the asset, or the persisted basis) for the credit and post the true gain/loss; if the quote is deliberately the book value, then also write off any residual structures basis to `losses` in the same entry.
- **Positive regression scenario:** selling a structure credits the structures account to zero and reports a gain when the quote exceeds basis.
- **Negative regression scenario:** a fully depreciated structure still reports the friction loss.

---

## FB-51-03 - Low - Below-basis land sale leaves unabsorbed land basis and books no loss

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/leases.ts:1166-1170` (`bookBasisCents = min(costBasis, salePrice)`), `1220-1260` (land credit `bookBasisCents`, gain-only `other_income`); `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents` (93-104) floors at zero.
- **Why:** when the engine quote is below the recorded cost basis, the remaining basis is neither credited nor expensed, so the `land` account keeps value for a parcel that no longer exists and the loss never appears in the books.
- **Exact fix:** credit the full `costBasisCents` to `land` and debit the shortfall to a land-disposal loss account (keeping the entry balanced), or explicitly write off the residual in the same transaction.
- **Positive regression scenario:** a sale below basis zeroes the parcel's land basis and reports the loss.
- **Negative regression scenario:** an above-basis sale keeps the current gain posting.
