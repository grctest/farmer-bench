# Gate 8 - Valued and refused correctly

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: `sell_product product=wool|lamb`, `process_livestock`,
  `send_to_processing`, `cull_livestock`, `manage_livestock action=sell`,
  `manage_livestock action=auction` (depth), `donate`, neighbour sale.
- **Registration and availability predicate**: `sell_product`/`send_to_processing` need
  the livestock domain (or value-added inventory for `sell_product`); processing/cull
  tools need `state.livestock.length > 0`.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`;
  `src/farmbench/tools/registry/animal-care.ts#process_livestock`, `#cull_livestock`;
  `src/farmbench/tools/registry/markets.ts#send_to_processing`;
  `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`.
- **Engine mutation**: head/lot removal after the gate passes; grade stamped on the
  minted lot.
- **Scheduler/Night caller**: processor pickup (`processorPickupFromSale` ->
  `settleDueProcessing`), so the receivable settles on the due day.
- **Persisted state**: lot `grade`, `processingQuality`, `origin.herdId`,
  `processedFromLotId`; herd treatments/individual withdrawal; inventory quantity.
- **Observation/alert**: sale tool returns the gate code, reason and enabling tool;
  `get_herd_status` shows withdrawal and the copper block.
- **Recovery action**: clear quarantine/standstill, wait out withdrawal, treat clinical
  sickness, raise welfare, dispose dead stock.
- **Buyer/disposal gate and shared truth**:
  - Live/cull/auction/processor all call `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
    (markets.ts line 1533, registry-livestock.ts line 2648, animal-care.ts lines 1038 and
    1283).
  - Lamb and cull carcass grade: `src/farmbench/engine/livestock-processing.ts#sheepCarcassGradeForHerd`
    consumes condition, health, quarantine and cull class; it is used by
    `process_livestock` (animal-care.ts line 1399) and `send_to_processing`
    (markets.ts line 1670). `processorDeliveryAcceptance` then refuses clinical
    sickness, quarantine, active withdrawal, welfare below 50 and out-of-range weight,
    and applies the shared welfare premium/weight penalty.
  - Wool: `woolGradeForHerd` stamps A/B/C on the clip; `sellLivestockProduct` takes the
    worst lot grade and prices it through `settledLotPriceCents`/`gradeMultiplier`
    (A 1.0, B 0.9, C 0.72 from `GRADE_DISCOUNTS`). Caller `grade`/price keys are echoed
    as ignored (`PRODUCT_PRICE_ARGS`), and no registered tool rewrites a lot's grade.
- **Ledger/NAV settlement**: product sales post proceeds/inventory/livestock/margin
  through `livestockSaleBookValueEntries`; processing posts inventory vs livestock and
  the gain/loss to `livestock_sales`.
- **Exact source symbol and evidence class**: symbols above are **source-verified**.

## Gaps against the required shared truth

- **Copper withdrawal is enforced at the live gate for every cash product outlet.**
  `sellLivestockProduct` runs `livestockProductGateBlock` -> `livestockSaleGate` on the
  lot's lineage herds before any pricing, and that gate scans both group treatments and
  individual withdrawal stamps (`src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`).
  The later lot-level residue probe (`#lotWithdrawalProbe` -> `#matchingWithdrawalActive`
  -> `#herdWithdrawalActive`) reads only group treatment records, so it is correct today
  only because the live gate ran first; an outlet that skips the live gate (donation /
  neighbour sale, F12) or a lot whose source herd has been retired does not see
  per-individual copper withdrawal (F3, Medium).
- **No fleece contamination or storage truth.** `fleeceConditionGrade(herd, ordinal, moistureTaint)`
  has exactly one caller and it passes `false`; wool lots carry no `storageQuality` and no
  aging pass reads them at sale (F4). A muddy or wet clip is priced identically to a clean
  one, and a clip held indefinitely keeps full value.
- **Scored lameness never reaches the cull class.** All `cullClassForHerd` callers omit
  `opts.lamenessScore`, so `lame_ewe` depends only on age/condition/health/disease (F6).

## Verdict

**PARTIAL.** Lamb and cull outlets refuse sick, quarantined, withdrawal-blocked and
low-welfare loads and grade from persisted state; wool is graded from persisted fleece
state and cannot be relabelled premium. The contamination/storage leg (F4) and the
lot-probe/consumption-outlet withdrawal leg (F3/F12) remain incomplete.
