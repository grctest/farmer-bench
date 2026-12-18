# Gate 8 - Valued and refused correctly

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe.

## Trace tuple

- **Public tool/action**: `process_livestock`, `send_to_processing`,
  `manage_livestock action=sell`, `manage_livestock action=processor_delivery` (hidden),
  `cull_livestock`, `sell_product` (pork, piglet), `sell_bulk_lot` (manure).
- **Schema**: see gate 1.
- **Availability**: livestock domain; `sell_product` also for processed goods.
- **Handler**: `animal-care.ts#animalCareEntries` (`process_livestock`, `cull_livestock`),
  `markets.ts#marketsToolEntries` (`send_to_processing`),
  `registry-livestock.ts#sellLivestock`, `registry-livestock-depth.ts#manageLivestockDepth`,
  `registry-livestock-sales.ts#sellLivestockProduct`.
- **Engine mutation**: head/value removal (`livestock-value.ts#removeHeadAndValue`), inventory lot
  creation with `grade` + `processingQuality`, receivable or cash posting.
- **Scheduler/Night caller**: processing pickups settle in the markets Night pass
  (`market-system.ts#settleDueProcessing`).
- **Persisted state**: inventory `grade`/`processingQuality`, `scheduled` processing rows,
  `processorSlotLedger`, `livestock` head/value, ledger.
- **Observation**: grade in the processing result, pickup risk in `get_herd_status`,
  sale refusal codes.
- **Recovery action**: improve weight/condition/health, treat, clean, weigh, sell later.
- **Buyer/disposal gate**: `swineCarcassGradeForHerd` -> `gradeMultiplier`;
  `livestockSaleGate`; `processorDeliveryAcceptance`; `lotFoodSafetyBlock`.
- **Ledger/NAV settlement**: `postLedgerEntry`; NAV reads the lot and herd book values.

## Swine grade trace (source-verified)

`livestock-processing.ts#swineCarcassGrade` derives `A|B|C|processing` from persisted
`avgWeightKg`, `conditionScore`, `healthPct` and quarantine. `gradeMultiplier`
(`market-sale-paths.ts`) maps them to the canonical haircuts A 0, B 0.1, C 0.28, processing 0.6
(`grade-discounts.ts#GRADE_DISCOUNTS`).

- `process_livestock product=pork` - grades via `swineCarcassGradeForHerd`, writes the grade and
  `processingQuality {grade, welfareScore, avgWeightKg, healthPct, diseaseActive}` on the lot.
- `send_to_processing` (markets) - grades via `swineCarcassGradeForHerd` and pays
  `weightLb x 0.74 x pork price x gradeMultiplier`, then welfare/standing/transport multipliers.
- `manage_livestock action=processor_delivery` - same grade via
  `swineCarcassGradeForHerd` times `gradeMultiplier(auctionBookValue)`.
- `sell_product product=pork` - reads the persisted lot grade through `worstGrade`.
- `cull_livestock` and `manage_livestock action=sell` - live-head cull value; no swine grade
  (see findings).

## Gate verdict

**PARTIAL.**

Correct (source-verified):
- Sick/out-of-condition pigs are downgraded at both processor outlets by the same pure grader;
  caller `grade`/`weightKg` arguments are ignored and echoed.
- Quarantined pigs return grade `processing` (0.6) in the grader, though the sale gate normally
  refuses them before a lot exists.
- Withdrawal, quarantine, clinical sickness and deadstock refuse before cash or head move at
  every live outlet.
- A pork lot cannot be relabelled: no tool writes `lot.grade` after processing, and
  `worstGrade` applies the worst stored lot grade across the product.

Gaps (source-verified):
- **Pork loses its carried welfare at product sale.** `sellLivestockProduct` reads
  `lot.processingQuality.welfareScore` only for `meat-chicken`; for pork, when the source herd
  is gone, `welfareScore` is null and `welfareMultiplier` is 1. A low-welfare pork lot sells as
  if welfare were neutral. When another swine herd exists, that herd's welfare prices the lot
  instead of the lot's own snapshot (SW-03).
- **Two live-head cull outlets disagree.** `manage_livestock action=sell` applies
  `welfarePremiumMultiplier` and `procedureSaleMultiplier`; `cull_livestock` applies neither.
  A low-welfare herd can be culled through the weaker outlet at a higher price (SW-06).
- **Unweighed swine disagree between processor outlets.** `send_to_processing` refuses with
  "carcass weight is unknown"; `processor_delivery` accepts 0/0 weight bounds and pays from the
  100 kg default (SW-07).
- **Piglet lots are not tied to a real litter.** `process_livestock product=piglet` gates on
  age/weight only; any swine herd past 21 days can mint piglet lots, and the sow role never
  suppresses it (SW-08).
