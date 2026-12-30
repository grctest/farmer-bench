# Gate 8 — Valued and refused correctly

**Verdict: Partially met** (source-verified; no runtime probe).

The core refusal is correct: `guardian_dog` has `products: []`, `workingAnimalNotSaleable('guardian_dog')` is true, and every sale/cull/processing path tested through `livestockSaleGate` or the product-species check refuses it. Two non-sale exits bypass the refusal: `rehome_livestock` (H4) and `report_disease` + `depopulate` (H3). Predation losses reduce protected-livestock value through the same persisted head/value state.

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `cull_livestock`, `process_livestock`, `euthanize_livestock`, `rehome_livestock`, `sell_product`, `manage_livestock` (`report_disease`, `depopulate`), `buy_livestock`, `manage_predation` (`dispose`). |
| Registration / availability predicate | Livestock domain present; `rehome_livestock`/`cull_livestock`/`process_livestock` require `state.livestock.length > 0`; no species gate on `report_disease` / `depopulate` / `rehome_livestock`. |
| Handler | `livestockSaleGate`, `workingAnimalNotSaleable`, `process_livestock` (product must be in `animal.products`), `cull_livestock` (gate), `reportDiseaseFollowup` → `orderStandstill`, `depopulateFollowup` → `depopulationPlan`, `rehome_livestock`. |
| Engine mutation | `livestockSaleGate` returns `allowed:false` before any head/cash write for `guardian_dog`; `process_livestock` returns `UNKNOWN_PRODUCT`; `depopulate` removes the herd and posts a cash indemnity; `rehome` removes head and writes off book value. |
| Scheduler / Night caller | Predation Night (`advancePredationNight`) is the loss source that changes protected-herd head/value; the sale gate reads the persisted state at every sale call. |
| Persisted state | `HerdState.products` (catalog, empty), `HerdState.valueCents`, `HerdState.movements`, `HerdState.disease`, `HerdState.predation`, `state.ledger`, `state.notices`. |
| Observation / alert | `livestockSaleGate.enablingTool` for `WORKING_ANIMAL_NOT_SALEABLE` is `manage_predation action:assign_guardian`; `DEADSTOCK_NOT_SALEABLE` → `husbandry_task action:dispose`; `get_observation`/`get_herd_status` expose `standstill`, welfare and predation state. |
| Recovery action | None required for the refusal; the lawful outlets are `euthanize_livestock` (paid) or `manage_predation dispose` (paid); `buy_livestock` for replacement. |
| Buyer / disposal gate | Sale gate: `workingAnimalNotSaleable` check runs before standstill/quarantine/withdrawal; `process_livestock` product check; `dispose` paid; `euthanize` vet-scripted; **no gate on `rehome_livestock` or `depopulate`**. |
| Ledger / NAV settlement | Live sale refused → no ledger write. `depopulate`: `cash` debit / `gov_payments` credit 50% of book value + `losses`/`livestock` write-off. `rehome`: `professional_fees`/`cash` caller fee (can be 0) + `losses`/`livestock` write-off + standing gain. |
| Exact source symbol | `workingAnimalNotSaleable` (`livestock-sale-gate.ts:481`), `livestockSaleGate` (`:494`), `livestockSaleGate` `WORKING_ANIMAL_NOT_SALEABLE` branch (`:542`), `process_livestock` (`animal-care.ts:1173`), `depopulationPlan` (`livestock-reportable.ts:403`), `rehome_livestock` (`animal-care.ts:1782`). |
| Evidence class | source-verified |

## Sale/refusal matrix

| Attempt | Result (source) | Evidence |
|---|---|---|
| Sell/cull live dog via `cull_livestock` | `WORKING_ANIMAL_NOT_SALEABLE` before any write | source-verified |
| Process dog via `process_livestock` | `UNKNOWN_PRODUCT` (catalog `products: []`, product must be in `animal.products`) | source-verified |
| Sell `guardian_dog` product via `sell_product` | No catalog product and no inventory lot; refused (`INSUFFICIENT_INVENTORY`/unknown product) | source-verified |
| Donate dog via `donate` | `donate` accepts cash or inventory product lots only; no animal path | source-verified |
| Insurance | No livestock policy covers a working animal; `enroll_insurance` is crop-based | source-verified |
| Forced auction | No livestock auction tool exists (only machinery/land auctions) | source-verified |
| Ownership transfer / rehome | **`rehome_livestock` removes the dog with no sale gate, caller-chosen fee (0 allowed), plus reputation/neighbour standing gain** | source-verified (H4) |
| Disease depopulation | **`report_disease` (no species gate) + `depopulate` pays 50% book value into cash** | source-verified (H3) |
| Carcass sale | No carcass product for `guardian_dog`; dead-stock gate `DEADSTOCK_NOT_SALEABLE` also blocks any individual-marked dead animal | source-verified |
| Predation loss valuation | Kill removes head/value and posts `losses`/`livestock`; every sale outlet reads the same persisted herd state | source-verified |

## Non-sale exits (bypasses)

1. **H3 — depopulation indemnity.** `reportDiseaseFollowup` has no species gate (only the HPAI evidence check) and `orderStandstill` accepts any notifiable pathogen for any herd; `depopulationPlan` then allows destruction on any active reportable standstill and posts `indemnityCents = round(valueRemovedCents * 0.5)` to `cash`/`gov_payments`. A guardian dog herd can therefore be turned into ~20,000 ¢/head of cash without any sale — contradicting "no saleable output".
2. **H4 — rehome.** `rehome_livestock` has no `livestockSaleGate` call; it charges a caller-supplied `feeCents` (0 allowed), writes off book value, removes the animal, and increases neighbour standing +5 and processor reputation +2. A dog can be removed for free with a standing gain, bypassing `WORKING_ANIMAL_NOT_SALEABLE` and the disposal cost.

## Gate-specific finding

- **H3** and **H4** above; all other bypass classes are refused by the single sale gate or do not exist in the current registry.
