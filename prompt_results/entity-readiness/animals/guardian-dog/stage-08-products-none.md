# Stage 8 — Products and grading (none by design)

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding (key identity check passes).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| No saleable product/grade for `guardian_dog` | `catalog/data/animals/animals.json`, `livestock-processing.ts:738` | source-verified |
| `livestockSaleGate` exposes no dog output | `livestock-sale-gate.ts:274` | source-verified |
| No processor lot minted from a dog | `livestock-processing.ts:738`, `markets.ts` | source-verified |
| 40000¢ value never appears as sale receivable/NAV asset | `registry-livestock-sales.ts` ledger path, `scoring.ts` | source-verified |

## Full trace

- **Public tool/schema:** no `sell_product`/`processor_delivery` species mapping for dog; no grade.
- **Registration/availability:** no sale path reachable for a dog herd.
- **Handler:** `livestockSaleGate` and product paths refuse dog; no lot creation.
- **Engine mutation:** none — no minted inventory.
- **Scheduler/Night:** no sale settlement for dogs.
- **Persisted state/invariants:** no dog lot; `state/invariants.ts:104`.
- **Observation/alert:** none specific.
- **Ledger/NAV:** no cash post; capital cost only.
- **Exact symbols:** `livestockSaleGate` `livestock-sale-gate.ts:274`; `processorDeliveryAcceptance` `livestock-processing.ts:738`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

No product path accepts the species (pass). A dog sale would be a money-mint finding; none exists at source (pass). This is the decisive identity check and it passes.
