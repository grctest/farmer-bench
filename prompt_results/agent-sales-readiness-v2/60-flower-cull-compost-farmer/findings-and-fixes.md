# Findings and fixes - flower cull and compost

Severity: Critical / High / Medium / Low, with defect class labelled (advisory-only helper, notice-only tool, silent default, caller-supplied price). No runtime probe was executed; seed convention `--seed 1`.

## High

### F60-1 - The cull-accepting outlet cannot sell a cull lot [dead channel]
- `src/farmbench/catalog/data/markets/markets.json:117-126` (`flower_cull`) accepts only grade `cull`.
- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (`:477-486`) contains `cull`, and `#lotGradeHoldQuarantineBlock` (`:555-561`) returns `UNSOUND_LOT`.
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` calls `lotConsumptionBlock` for raw lots (`:895-921`) before settlement, so the cull lot is refused at `flower_cull` too.
- Fix: in the cull channel (or a dedicated disposal tool), skip only the grade-soundness check while keeping hold/quarantine/traceability, and settle with a posted disposal; or drop `cull` from `UNSOUND_LOT_GRADES` and keep donation blocked by channel grade lists.

## Medium

### F60-2 - No flower-cull compost feedstock
- `src/farmbench/engine/manure-storage.ts#buildCompostPile` (`:862-933`) takes only a manure facility and stored manure kg; no inventory lot input. Caller: `tools/registry/manure-storage.ts:307`.
- Fix: accept an optional cull inventory lot, consume it through `consumeInventoryQuantity`, and add its kg to `feedstockKg` (keeping `COMPOST_FINISHED_SHARE`).

### F60-3 - No waste duty for unmanaged flower cull [notice-only]
- `src/farmbench/engine/waste-system.ts#WasteDutyKind` (`:74-85`) and `WASTE_DUTY_KINDS` (`:88-100`) have no horticultural cull duty; no waste path reads flower lots.
- Fix: add a duty kind with a cost band and Night detection, charging through `chargeWasteDuty` with a standing hit.

## Low

### F60-4 - Shared `cull` grade key erases flower provenance [silent default]
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:66` has one `cull` key; `market-sale-paths.ts#gradeMultiplier` falls back to the 5% default for unknown labels (`:744-748`).
- Fix: namespace flower grades or carry a lot class in the grade lookup.

## Passing checks (no finding)

- The florist ladder is in the canonical table and has no parallel copy (`grade-discounts.ts:61-66`; `market-sale-paths.ts:729-737`).
- A zero quote cannot be lifted by booked value or caller mark (`settledLotPriceCents`).
- Cull cannot be laundered through the food bank (`UNSOUND_LOT_GRADES` + shared outlet block; `community.ts#donationOutletDecision`).
- Compost finished mass is bounded by the 0.55 share with turn/cure requirements (`manure-storage.ts:102-104`, `:651`, `:921-922`).
- Caller grade/price aliases are ignored and echoed (`market-channels.ts:924-932`).
