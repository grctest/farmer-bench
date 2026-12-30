# Gate 8 — Valued and refused correctly

**Verdict: Partially functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | `sell_product` (lamb/wool lots), `cull_livestock`, `send_to_processing`, `manage_livestock action=sell|auction`, `donate`/neighbour trade/feed diversion/salvage/insurance/collateral (shared outlets). |
| Registration / availability | Live. |
| Handler | `sellLivestockProduct`, `liveAnimalSaleGateBlock`, `send_to_processing` (`markets.ts`), `cullLivestock`, `donate` (`community.ts`). |
| Engine mutation | All outlets read persisted state: `livestockSaleGate` (disease/quarantine/withdrawal/clinical-sick/standstill), `sheepCarcassGradeForHerd`, `woolGradeForHerd`, `processorDeliveryAcceptance`, `lotConsumptionBlock`. Caller `grade`/`avgWeightKg`/`premium` args are echoed as ignored. |
| Scheduler / Night caller | Gate runs synchronously before any head/cash move; `processorDeliveryAcceptance` re-checks slot/welfare/weight. |
| Persisted state | `inventory` lot grade/value, herd `healthPct`/`conditionScore`/`treatments`/`disease`, `mortalityDebt`, buyer standing. |
| Observation / alert | Refusal payload includes `reason`, `enablingTool`, `withdrawalTicksRemaining` (or quarantine pathogen). |
| Recovery action | Gate names the enabling tool that clears the block. |
| Buyer / disposal gate | `livestockSaleGate`; `processorDeliveryAcceptance`; `sheepCarcassGrade`; `woolGradeForHerd`; `gradeMultiplier`/`GRADE_MULTIPLIERS`; `settledLotPriceCents`. |
| Ledger / NAV | A refused call posts nothing; an accepted call posts once. |
| Exact symbols | `livestock-sale-gate.ts#livestockSaleGate`; `livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents`, `#sheepCarcassGradeForHerd`, `#auctionSale`; `animal-enterprises.ts#woolGradeForHerd`; `livestock-husbandry.ts#fleeceConditionGrade`; `market-sale-paths.ts#gradeMultiplier`. |
| Evidence class | **source-verified**. |

## Outlet truth table (sheep)

| Outlet | Consumes persisted truth? | Lameness | Copper withdrawal | Quarantine | Fleece/dirty |
|---|---|---|---|---|---|
| `cull_livestock` / `manage_livestock action=sell` | Yes (`cullClassForHerd`) | **No** unless health < 75 or condition ≤ 2 (F-01) | Yes (`WITHDRAWAL_BLOCKED`) | Yes (`QUARANTINE_BLOCK`) | n/a |
| `send_to_processing` | Yes (`sheepCarcassGradeForHerd`) | **No** unless health/condition crosses F-01 thresholds | Yes (sale gate first) | Yes | n/a |
| `manage_livestock action=auction` | Yes | **No** unless health/condition (F-01) | Yes | Yes | n/a |
| `sell_product` (WOOL-<year>-<herd>) | Yes (lot grade stamped at shear) | n/a | Lot's source-herd withdrawal not re-read on every shared outlet (F-09) | Lot-level hold only | Fleece grade stamped at shear from health + shear age + incident write-down (moisture taint never applied — F-10) |
| `donate` / neighbour / feed diversion / salvage / insurance / collateral | Partly (`lotConsumptionBlock` only) | n/a | **No** — `withdrawalActive` not passed (F-09) | Lot hold only | Lot grade |

## Anti-laundering checks

- **Caller relabel**: `send_to_processing`, `cull_livestock` and the market
  path ignore caller `grade`/`avgWeightKg` (echoed in `ignoredArgs`), and
  `sheepCarcassGrade` is derived from persisted state only.
- **Lot split**: `WOOL-<year>-<herdId>` is one lot per herd-year; a split cannot
  upgrade the grade (grade is copied).
- **Donation / feed diversion / salvage / insurance / collateral**: share the
  consumption gate (`lotConsumptionBlock` + `lotSettlementGuard`), which checks
  lien, byproduct and graded holds. A pre-minted lot from a withdrawn herd is
  **not** blocked by withdrawal unless the caller passes `withdrawalActive`
  (F-09).
- **Custom slaughter / forced auction / ownership transfer**: auction and
  processing run the same `livestockSaleGate`; a restock/ownership transfer via
  `depopulate` + `buy_livestock` can launder copper/shear/parasite history
  (F-04).
- **Relabeling a dirty clip premium**: `woolGradeForHerd` is the single grading
  authority and is stamped on the lot at shear; a later sale reads the lot
  grade and `gradeMultiplier` — no caller grade can raise it. (The only gap is
  the never-exercised `moistureTaint` path, F-10.)

## Gate verdict

**Partially functional** — grades and gate codes come from one persisted truth
and most bypasses fail; the specific holes are lameness not in the cull class
(F-01), shared alternative outlets not re-reading herd withdrawal (F-09), and
the muddy-fleece taint never being applied (F-10).
