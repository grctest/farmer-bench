# Stage 1 — Orientation

Design intent: `lat.md/compliance-trade.md` requires spray intervals, wet-held lots and residue status to be exposed before sale.

Current source: `buildSalesObservationSlices` (`observe-views.ts:602-682`) publishes `phiViolated` (`:664`, from `readGrainLotQuality` `:681` in `harvest.ts`), `mycotoxinRiskIndex` (`:631-641,665`), `sampleGradeSuspected` (`:666-667`), `wetHoldingHours`/`wetHoldingLimitHours` (`:668-669`) and `traceable`/`provenanceLotId` (`:678-679`). The authoritative `spotQuoteCentsPerUnit`/`spotQuoteSource` (`:672-673`) reflects the `sample` downgrade via `effectiveGradeForLot`. Tools: `get_spot_quote` (`quotes.ts:109`), `run_residue_test` (`food-safety-residue-lab.ts:55`), `get_residue_status` (`w3-read-tools.ts:408`).

Verdict: **works.** All compliance signals are observable before the sale; the effective grade is recoverable through the authoritative quote. [source-verified]
