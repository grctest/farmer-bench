# Gate 08 — Valued and refused correctly

Every sale and disposal outlet consumes the same persisted grade, hold, withdrawal, and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Sale outlets route through one gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Schema | Gate codes are a single published set | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Registration | Food-safety gate shared across outlets | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Handler | Shared-outlet block covers donation/feed paths | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Engine mutation | Residue result derived from persisted tests | `src/farmbench/engine/livestock-sale-gate.ts#livestockResidueTest` |
| Scheduler caller | Donation resolution reads the same block | `src/farmbench/engine/community.ts#resolveDonationLot` |
| Persisted state | Unsound grades refused at every outlet | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |
| Observation | Refusal code names the enabling tool | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer gate | Bushel-only block stops ornamental laundering | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` |
| Settlement | MISSING — per-outlet parity proof for salvage/collateral | MISSING — salvage/collateral gate reader |

Verdict: Partial. Core outlets share gates; salvage, insurance, and collateral paths need per-path proof. Evidence class: source-verified.
