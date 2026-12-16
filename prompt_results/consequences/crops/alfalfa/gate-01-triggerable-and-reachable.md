# Gate 1 — Triggerable and reachable (alfalfa)

Verdict: **Pass (source-derived; not re-probed).**

- Seed outside window: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking; final planting day 250 via `FINAL_PLANTING_DAYS`.
- Skipped/late cut: cutting work orders are agent-initiated; cuts are gated by month windows (`alfalfa.json#harvest.months`) and per-cut GDD.
- Rain on windrow / wet bale: harvest moisture `estimateFieldHarvestMoisturePct` (`src/farmbench/engine/harvest-moisture.ts`), bale moisture in the hay handling profile (`safe 15–18`, severe 22), `siloHeatingRisk` (`src/farmbench/engine/storage-logistics.ts`).
- Stand thinning: repeated cuts advance stand age (`alfalfaStandAgeFactor`, `src/farmbench/engine/crop-quality.ts:595`).
- Machine misuse: `forage_cutter` scope via `headerCoversCrop`/`checkMachineConfigure` (`src/farmbench/engine/machinery.ts`).
- Termination: `COVER_TERMINATION_CROP_IDS` covers `alfalfa` (`src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`).

Persisted state: stand age/quality, hay lots, follower rotation. Observation: field/hay alerts. Recovery: re-seed, re-cut, re-condition, divert, terminate. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
