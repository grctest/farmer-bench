# Stage 08 — Products and quality grading

## Scope

Pork 75¢/lb, piglet 5,000¢/head, manure, 140 kg endpoint; processor weight
gate; grade derived from persisted state; piglet vs pork separation;
transportWelfare applied at haul.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `send_to_processing`, `sell_product`, `cull_livestock`, `process_livestock` |
| Reachable | Pass | source-verified | pork/piglet catalog products exist; processor requires weighed pen |
| Executed | Pass | source-verified | `send_to_processing` derives grade from `swineCarcassGradeForHerd`; weight bounds 84–196 kg |
| Effective | Pass | source-verified | grade discounts (A=1, B=0.9, C=0.72, processing=0.4); dressing 0.74; welfare multiplier; overweight/underweight penalty |
| Observable | Pass | source-verified | payload publishes grade, weight, reasons, rejected reasons |
| Settled & durable | Pass | source-verified | receivable + head removal + movement; grade minted on lot for re-sale |
| Repeatable | Pass | source-verified | per-lot/per-head math |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Catalog | pork 75¢/lb; piglet 5,000¢/head; swine products `[pork, piglet, manure]` | `catalog/data/products/livestock.json:99-141`; `animals.json:96` | source-verified |
| Weight gate | `processorWeightBounds` fallback 140 kg → min 84, max 196; `processorDeliveryAcceptance` rejects under/overweight | `livestock-processing.ts:293-321,1006-1066` | source-verified |
| Grade | `swineCarcassGradeForHerd` → A/B/C/processing from condition, health, weight, quarantine | `livestock-processing.ts:401-430` | source-verified |
| Payout | `livestockProductLotAmounts` = basePrice × carcass lb × `gradeMultiplier` × (1 − writeDown); dressing 0.74 | `animal-enterprises.ts:202-275`; `livestock-processing.ts:54` | source-verified |
| Transport | `processorTransportSettlement` → `transportWelfare`; condition/hours affects payout and mortality; `TRANSPORT_HOURS_TO_PROCESSOR` not caller | `livestock-processing.ts:1160-1193`; `livestock-welfare.ts:328-373` | source-verified |
| Sale gate | `livestockSaleGate` before processing (standstill/quarantine/withdrawal/clinical/traceability) | `livestock-sale-gate.ts:494-830` | source-verified |
| Piglet separation | `weanedSaleProductId('swine_nursery'|'swine_finish')='piglet'`; sow → null; live sale only matches `CULL_PRODUCT_BY_SPECIES.swine='pork'` | `livestock-growth.ts:269-280`; `registry-livestock-sales.ts:1460-1540` | source-verified |
| Ledger / NAV | `postLedgerEntry` receivable/cash, book-value removal, inventory approval; lot value scaled by grade | `markets.ts:2290-2450` | source-verified |

## Findings

- **SW-03 (High, economic)** — the settled pork gross (≈17,132¢ per 140 kg
  grade-A head) cannot cover the 30,000¢ acquisition.
- **SW-09 (Medium)** — no overweight/late-sale demerit for swine; a 150 kg
  hog grades A and pays no late-sale haircut.
- **SW-02 (High)** — processing FCR/role baselines unwired (sow and nursery
  sale/cull products derived by species only).

## Verdict

**Fully functional** for product identity, grade derivation, dressing yield,
weight gate and transport settlement; late-sale/overweight semantics are
missing (SW-09), and acquisition economics invert the whole outlet (SW-03).

