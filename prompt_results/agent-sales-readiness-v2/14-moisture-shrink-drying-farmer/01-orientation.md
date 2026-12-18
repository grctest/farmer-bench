# Stage 1 — Orientation

**Question:** does `buildObservation` surface moisture, shrink and drying terms before the agent markets a lot?

## What the source shows

- `src/farmbench/engine/observe.ts#buildObservation` projects the sales slice through `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` → `src/farmbench/engine/observe-views.ts#SaleableLotObservation`.
- Per saleable lot the observation publishes `moisturePct`, `grade`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `spotQuoteCentsPerUnit`, cracked-grain and bin-mixing dockage, plus `moistureDiscountCents` and `projectedMoisturePct` (`observe-views.ts` ~L1308–1364; shape at `observe.ts` ~L2192–2230).
- `moistureDiscountCents` comes from `src/farmbench/engine/harvest.ts#moistureSettlementPreview` (called at `observe-views.ts` L1311 with no drydown days). It is the 2%-per-point reference discount, **not** a settlement charge.
- `projectedMoisturePct` is `drydownMoisture(moisturePct, 0)` at every caller, so it always equals the current `moisturePct` — a projection that cannot project.
- Scale shrink and the elevator drying fee are **not** in the observation. The agent must call `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts`, order 54.25) or `manage_storage action=estimate` (`src/farmbench/tools/registry/storage.ts#estimateStorage`) to see them.
- `get_storage_status` / `get_elevator_matrix` publish the moisture and receiving capacity facts (lat.md `tool-catalog`, `marketing-channels#Elevator and freight`).

## Fixed-seed probe

Seed `1`, 1,000 bu corn, 20% moisture, `high moisture`, elevator lot:

- `get_elevator_matrix` returned `OK` with `moisturePct: 20` and ranked `coop_contract` first.
- Its ticket showed `gross 469,000c` and `drying_charge -30,000c`; **no shrink line and no high-moisture grade line**.
- The observation-side `moistureDiscountCents` for the same lot would be `460 × (20−15.5) × 0.02 = 41c` (default 15.5% standard), while `settle_elevator` reported `moistureDiscountPreviewCents: 46` (it passes the elevator gate, 15%, as the standard) and charged `shrink 67.5 bu` and `drying 40,000c`. The two previews of the same concept do not even agree with each other.

## Verdict

**Partial.** Moisture and grade are well oriented, and a drying estimate is reachable. But the only moisture "discount" shown is uncharged, the "projected" moisture is a no-op, and the two charged terms (scale shrink, drying fee) are absent from the observation. An agent cannot orient on what the ticket will actually do without a separate tool call, and that separate tool's preview is wrong (stage 6 / F1).

## Evidence

Source-verified: `engine/observe-views.ts#buildSalesObservationSlices`, `engine/observe.ts#SaleableLotObservation`, `engine/harvest.ts#moistureSettlementPreview`, `tools/registry/logistics.ts#logisticsToolEntries`, `tools/registry/storage.ts#estimateStorage`.
Runtime-probed: seed-1 matrix ticket vs `settle_elevator` ticket (see stage 6).
